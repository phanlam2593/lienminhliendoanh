import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// Chan SSRF: khong cho fetch toi dia chi noi bo / dac biet. 05/12: them dai link-local (169.254 — dia chi metadata may chu),
// 100.64/10, 0/8, multicast, IPv6 noi bo, IPv4 viet dang so nguyen / hex / IPv6-mapped; redirect duoc kiem tra lai tung buoc.
function isBlockedHost(hostname: string): boolean {
  let h = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!h || h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return true;
  if (!h.includes(".") && !h.includes(":")) return true; // ten may noi bo / IPv4 viet thanh mot so ("2130706433")
  if (/^0x[0-9a-f]+$/.test(h) || /^\d+$/.test(h)) return true;
  const mapped = h.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) h = mapped[1];
  const v4 = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 198 && (b === 18 || b === 19)) return true;
    return false;
  }
  if (/^[0-9.]+$/.test(h)) return true; // dang so la ("127.1", "0177.0.0.1")
  if (h.includes(":")) {
    if (h === "::" || h === "::1") return true;
    if (/^(fc|fd|fe8|fe9|fea|feb|ff)/.test(h)) return true;
  }
  return false;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function extractMeta(html: string, pageUrl: string) {
  const get = (re: RegExp) => {
    const m = html.match(re);
    return m ? decodeEntities(m[1].trim()) : undefined;
  };
  const og = (name: string) =>
    get(new RegExp(`<meta[^>]+property=["']og:${name}["'][^>]*content=["']([^"']*)["']`, "i")) ??
    get(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*property=["']og:${name}["']`, "i"));
  const twitter = (name: string) =>
    get(new RegExp(`<meta[^>]+name=["']twitter:${name}["'][^>]*content=["']([^"']*)["']`, "i")) ??
    get(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*name=["']twitter:${name}["']`, "i"));

  const title = og("title") ?? get(/<title[^>]*>([^<]*)<\/title>/i) ?? twitter("title");
  const description =
    og("description") ??
    twitter("description") ??
    get(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i);
  let image = og("image") ?? twitter("image");
  const siteName = og("site_name");

  if (image) {
    try {
      image = new URL(image, pageUrl).toString();
    } catch {
      image = undefined;
    }
  }
  return { title, description, image, siteName };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    // 05/12: chi nguoi dung da dang nhap moi goi duoc (truoc: ai co khoa cong khai cung goi duoc)
    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: authHeader } } });
    const { data: who } = await userClient.auth.getUser();
    if (!who?.user) return json({ error: "Can dang nhap" }, 401);
    const body = await req.json().catch(() => ({}));
    const rawUrl = (body?.url ?? "").toString().trim();
    if (!rawUrl) return json({ error: "Thieu url" }, 400);

    let target: URL;
    try {
      target = new URL(rawUrl);
    } catch {
      return json({ error: "URL khong hop le" }, 400);
    }
    if (target.protocol !== "http:" && target.protocol !== "https:") {
      return json({ error: "Chi ho tro http/https" }, 400);
    }
    if (isBlockedHost(target.hostname)) {
      return json({ error: "Khong duoc phep" }, 400);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    let res!: Response;
    try {
      // tu theo redirect (toi da 3 lan), moi buoc kiem tra lai dia chi — redirect: "follow" de bi dan toi dia chi noi bo
      let hop = 0;
      for (;;) {
        res = await fetch(target.toString(), {
          signal: controller.signal,
          redirect: "manual",
          headers: {
            "User-Agent":
              "Mozilla/5.0 (compatible; LomiLinkPreview/1.0; +https://ilomi.live) facebookexternalhit/1.1",
            Accept: "text/html,application/xhtml+xml",
          },
        });
        const loc = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
        if (!loc) break;
        if (++hop > 3) return json({ error: "Qua nhieu chuyen huong" }, 200);
        let next: URL;
        try {
          next = new URL(loc, target);
        } catch {
          return json({ error: "Chuyen huong khong hop le" }, 200);
        }
        if ((next.protocol !== "http:" && next.protocol !== "https:") || isBlockedHost(next.hostname)) return json({ error: "Khong duoc phep" }, 400);
        target = next;
      }
    } finally {
      clearTimeout(timeout);
    }

    if (!res.ok) return json({ error: `Fetch loi ${res.status}` }, 200);
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html")) return json({ error: "Khong phai trang HTML" }, 200);

    const reader = res.body?.getReader();
    let html = "";
    if (reader) {
      const decoder = new TextDecoder();
      let received = 0;
      while (received < 300_000) {
        const { done, value } = await reader.read();
        if (done) break;
        html += decoder.decode(value, { stream: true });
        received += value?.length ?? 0;
      }
      try {
        await reader.cancel();
      } catch {
        /* ignore */
      }
    } else {
      html = await res.text();
    }

    const meta = extractMeta(html, target.toString());
    return json({ ...meta, url: target.toString() });
  } catch (e) {
    return json({ error: (e as Error)?.message ?? "Loi khong ro" }, 200);
  }
});
