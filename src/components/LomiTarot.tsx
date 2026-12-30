import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { lomiSound } from "@/lib/lomiSound";
import { supabase } from "@/integrations/supabase/client";
import { TAROT_SPREADS, tarotCard, type TarotReading } from "@/lib/tarot";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LomiReplyBody } from "@/components/LomiReplyBody";

// Reuse the existing public-domain deck. Selection below only reveals an already drawn reading.
export const cardImg = (id: number) => supabase.storage.from("tarot").getPublicUrl(`${id}.webp`).data.publicUrl;

function CardFace({ id, reversed, en }: { id: number; reversed: boolean; en: boolean }) {
  const card = tarotCard(id);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  return <div className="tarot-face" data-orientation={reversed ? "reversed" : "upright"}>
    {status !== "ready" && <div className="tarot-image-fallback" style={{ transform: reversed ? "rotate(180deg)" : undefined }}>
      <span className="text-xs font-semibold">{card.corner}</span>
      <span className="text-4xl" aria-hidden="true">{card.symbol}</span>
      <span className="text-xs font-medium text-center">{en ? card.name.en : card.name.vi}</span>
    </div>}
    {status !== "error" && <img src={cardImg(id)} alt={en ? card.name.en : card.name.vi} loading="lazy" decoding="async" draggable={false}
      onLoad={() => setStatus("ready")} onError={() => setStatus("error")}
      className={cn("h-full w-full object-cover select-none", status !== "ready" && "opacity-0")}
      style={{ transform: reversed ? "rotate(180deg)" : undefined }} />}
    {status === "error" && <span className="sr-only">{en ? "Image unavailable; symbolic card shown" : "Ảnh chưa tải được; hiển thị lá tượng trưng"}</span>}
  </div>;
}

/** Format the exact saved answer, never regenerate interpretations or conclusions. */
function TarotAnswer({ content, renderInline }: { content: string; renderInline: (text: string) => ReactNode }) {
  return <div className="tarot-answer"><LomiReplyBody text={content} renderInline={renderInline} /></div>;
}

export const TarotCards = memo(function TarotCards({ reading, lang, animate, children, onDone, content, renderInline }: {
  reading: TarotReading;
  lang: "vi" | "en";
  animate: boolean;
  children?: ReactNode;
  onDone?: () => void;
  content?: string;
  renderInline?: (text: string) => ReactNode;
}) {
  const en = lang === "en";
  const total = reading.cards.length;
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [phase, setPhase] = useState<"choose" | "reveal" | "done">(animate ? "choose" : "done");
  const [selected, setSelected] = useState<number[]>([]);
  const selectedRef = useRef<number[]>([]);
  const [shown, setShown] = useState(animate ? 0 : total);
  const [active, setActive] = useState<number | null>(null);
  const [shuffling, setShuffling] = useState(false);
  const answerRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const notified = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const pos = reading.pos ?? TAROT_SPREADS.find(s => s.id === reading.spread)?.pos ?? [];
  const spread = TAROT_SPREADS.find(s => s.id === reading.spread);
  const render = renderInline ?? ((text: string) => text);
  // Lift only the existing question line. All other saved text remains untouched.
  const questionLine = content?.match(/^(?:Câu hỏi(?: của bạn)?|(?:Your )?[Qq]uestion):[^\n]*$/m)?.[0];
  const body = questionLine ? content!.replace(questionLine, "").replace(/\n{3,}/g, "\n\n") : content;
  const question = questionLine ?? (reading.question && !content?.includes(reading.question.replace(/[?？\s]+$/u, "")) ? reading.question : undefined);

  const summaryAt = body?.search(/^(?:🌿 (?:Tóm lại|In short):|\*\*🔮 (?:Kết luận|Conclusion))/mu) ?? -1;
  const jump = (node: HTMLDivElement | null) => {
    node?.focus({ preventScroll: true });
    node?.scrollIntoView?.({block:"start", behavior:"instant"});
  };

  useEffect(() => {
    if (!animate) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(media.matches);
    media.addEventListener?.("change", change);
    return () => media.removeEventListener?.("change", change);
  }, [animate]);

  useEffect(() => {
    if (!animate && phase !== "done") {
      setShown(total);
      setPhase("done");
      return;
    }
    if (phase !== "reveal") return;
    if (reduced) { setShown(total); setPhase("done"); return; }
    // Bound the wait for long spreads and avoid overlapping ten sound effects.
    const gap = Math.min(110, Math.floor(450 / Math.max(1,total - 1)));
    const timers = reading.cards.map((_, i) => window.setTimeout(() => {
      setShown(i + 1);
      if (i === 0 || i === total - 1) lomiSound(i === total - 1 ? "happy" : "pop");
    }, i * gap));
    timers.push(window.setTimeout(() => setPhase("done"), (total - 1) * gap + 300));
    return () => timers.forEach(window.clearTimeout);
  }, [phase, animate, reduced, total, reading.cards]);

  useEffect(() => {
    if (phase === "done" && animate && !notified.current) {
      notified.current = true;
      onDoneRef.current?.();
    }
  }, [phase, animate]);

  useEffect(() => {
    if (!shuffling) return;
    const timer = window.setTimeout(() => setShuffling(false), 320);
    return () => window.clearTimeout(timer);
  }, [shuffling]);

  const finish = () => { setShuffling(false); setShown(total); setPhase("done"); };
  const pick = (index: number) => {
    if (phase !== "choose" || shuffling || selectedRef.current.includes(index) || selectedRef.current.length >= total) return;
    const next = [...selectedRef.current, index];
    selectedRef.current = next;
    setSelected(next);
    if (next.length === total) setPhase("reveal");
  };
  const current = active === null ? null : reading.cards[active];
  // Use the corresponding existing paragraph, not a freshly generated card explanation.
  const blocks = active === null ? [] : content?.split(/\n\s*\n/) ?? [];
  const meaning = active === null ? undefined : total === 1 ? body : blocks.find(block =>
    new RegExp(`^\\*\\*[^\\n]*?(?:🃏\\s*)?${active + 1}\\.\\s`).test(block) ||
    block.split("\n")[0].includes(en ? tarotCard(reading.cards[active].id).name.en : tarotCard(reading.cards[active].id).name.vi));

  return <section className="lomi-tarot-space" aria-label={en ? "Tarot reading" : "Trải bài Tarot"} data-phase={phase}>
    <header className="tarot-heading">
      <span className="tarot-eyebrow"><span aria-hidden="true">✧</span> LOMI · TAROT</span>
      <p className="text-base font-semibold tracking-wide">{spread && spread.n === total ? (en ? spread.en : spread.vi) : (en ? `${total} cards${reading.original ? " · Clarifier" : ""}` : `${total} lá${reading.original ? " · Lá bổ sung" : ""}`)}</p>
      {question && <div className="tarot-question">{questionLine ? render(questionLine) : <>{en ? "Question: " : "Câu hỏi: "}{question}</>}</div>}
    </header>
    {phase === "choose" ? <div className="tarot-ritual">
      <div className="tarot-actions">
        <Button type="button" className="min-h-11" onClick={finish}>{en ? "Read now" : "Xem ngay"}</Button>
        <Button type="button" variant="outline" className="min-h-11" onClick={() => setPhase("reveal")}>{en ? "Open the reading" : "Mở trải bài"}</Button>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{en ? "Or tap cards to reveal the same reading." : "Hoặc chạm từng lá để mở. Kết quả đã được rút sẵn."}</p>
      <div className={cn("tarot-fan", shuffling && "tarot-shuffling")} aria-label={en ? "Face-down deck" : "Bộ bài úp"}>
        {Array.from({ length: Math.max(12, total) }, (_, i) => <button key={i} type="button"
          className="tarot-fan-card tarot-back" aria-label={en ? `Choose card ${i + 1}` : `Chọn lá úp ${i + 1}`}
          aria-pressed={selected.includes(i)} disabled={selected.includes(i) || shuffling} onClick={() => pick(i)}
          style={{ "--fan-i": i } as React.CSSProperties}>
          <span aria-hidden="true">✦</span>
          {selected.includes(i) && <span className="tarot-selection-number">{selected.indexOf(i) + 1}</span>}
        </button>)}
      </div>
      <p role="status" className="text-sm font-medium">{en ? `Selected ${selected.length} / ${total} cards` : `Đã chọn ${selected.length} / ${total} lá`}</p>
      <div role="progressbar" aria-label={en ? "Selection progress" : "Tiến độ chọn bài"} aria-valuemin={0} aria-valuemax={total} aria-valuenow={selected.length} className="tarot-progress"><span style={{ width: `${selected.length / total * 100}%` }} /></div>
      {!reduced && <Button type="button" variant="ghost" className="min-h-11 mt-1" disabled={shuffling} onClick={() => setShuffling(true)}>{shuffling ? (en ? "Shuffling…" : "Đang xáo…") : (en ? "Shuffle display" : "Xáo bài úp")}</Button>}
    </div> : <>
      {phase === "done" && body && <div className="tarot-actions">
        <Button type="button" variant="outline" onClick={() => jump(answerRef.current)}>{en ? "Reading" : "Lời giải"}</Button>
        {summaryAt > 0 && <Button type="button" variant="outline" onClick={() => jump(summaryRef.current)}>{en ? "Summary" : "Tóm tắt"}</Button>}
      </div>}
      {phase === "reveal" && <Button type="button" variant="outline" className="min-h-11 w-full" onClick={finish}>{en ? "Skip animation" : "Bỏ qua hiệu ứng"}</Button>}
      <div className={cn("tarot-card-grid", total > 3 && "tarot-card-grid-many")}>
        {reading.cards.map((draw, i) => {
          const card = tarotCard(draw.id);
          const up = i < shown;
          return <div key={i} className="tarot-card-slot">
            <button type="button" className="tarot-card-button" disabled={!up} onClick={() => setActive(i)}
              aria-label={en ? `View card ${i + 1}: ${card.name.en}` : `Xem lá ${i + 1}: ${card.name.vi}`}>
              <div className="tarot-flipper" data-revealed={up}>
                <div className="tarot-back tarot-card-back"><span aria-hidden="true">✦</span></div>
                <div className="tarot-card-front"><CardFace id={draw.id} reversed={draw.rev} en={en} /></div>
              </div>
            </button>
            <div className="tarot-card-caption">
              {pos[i] && <p className="font-medium">{reading.kind === "choice" ? `${i === 0 ? "A" : "B"}. ` : `${i + 1}. `}{en ? pos[i].en : pos[i].vi}</p>}
              {up && <><p className="text-foreground">{en ? card.name.en : card.name.vi}</p><p className="text-[10px]">{draw.rev ? (en ? "Reversed" : "Ngược") : (en ? "Upright" : "Xuôi")}</p></>}
            </div>
          </div>;
        })}
      </div>
      {phase === "done" ? <>
        <p className="text-xs text-muted-foreground text-center mb-3">{total > 3 ? (en ? "Swipe for more · " : "Vuốt ngang · ") : ""}{en ? "Tap a card for details" : "Chạm lá để xem chi tiết"}</p>
        {body !== undefined ? <div ref={answerRef} tabIndex={-1} className="scroll-mt-3">
          <TarotAnswer content={summaryAt > 0 ? body.slice(0,summaryAt).trimEnd() : body} renderInline={render} />
          {summaryAt > 0 && <div ref={summaryRef} tabIndex={-1} className="tarot-summary scroll-mt-3">
            <TarotAnswer content={body.slice(summaryAt)} renderInline={render} />
          </div>}
        </div> : children}
      </> : <p role="status" className="text-center text-xs text-muted-foreground py-3">{en ? `Revealing ${shown} / ${total} cards…` : `Đang mở ${shown} / ${total} lá…`}</p>}
    </>}
    <Dialog open={active !== null} onOpenChange={open => { if (!open) setActive(null); }}>
      <DialogContent className="tarot-detail max-w-lg max-h-[85dvh] overflow-y-auto">
        {current && <><DialogHeader><DialogTitle>{en ? tarotCard(current.id).name.en : tarotCard(current.id).name.vi}</DialogTitle>
          <DialogDescription>{active! + 1}. {pos[active!] ? (en ? pos[active!].en : pos[active!].vi) : ""} · {current.rev ? (en ? "Reversed" : "Ngược") : (en ? "Upright" : "Xuôi")}</DialogDescription></DialogHeader>
          <div className="tarot-large-card"><CardFace key={current.id} id={current.id} reversed={current.rev} en={en} /></div>
          {meaning && <TarotAnswer content={meaning} renderInline={render} />}
          <Button type="button" variant="outline" className="min-h-10" onClick={() => setActive(null)}>{en ? "Back to reading" : "Về trải bài"}</Button>
        </>}
      </DialogContent>
    </Dialog>
  </section>;
});
