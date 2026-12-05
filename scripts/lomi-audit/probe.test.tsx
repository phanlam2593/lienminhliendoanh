import { it } from "vitest";
import { chat } from "../lomiChatHarness";
it("probe", async () => {
  for (const q of (process.env.QQ ?? "").split("||")) {
    localStorage.clear();
    const r = await chat(q.split(">>"), { seed: 7 });
    const m: any = r[r.length - 1];
    console.log(`PP ${q.slice(0, 70)}\nPP   [${m.origin ?? ""}] {${Object.keys(m).filter((k) => !["role","content","raw","ts","id","origin"].includes(k) && m[k] != null && m[k] !== false).join(",")}} ${String(m.content).slice(0, 220).replace(/\n/g, " ")}`);
  }
}, 600000);
