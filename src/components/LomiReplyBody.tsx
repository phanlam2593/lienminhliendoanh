import { Fragment, type ReactNode } from "react";

type Props = {
  text: string;
  renderInline: (text: string) => ReactNode;
  safety?: boolean;
  en?: boolean;
};

/** Format only existing headings, paragraphs and lists. Never generate medical sections. */
export function LomiReplyBody({ text, renderInline, safety, en }: Props) {
  const blocks = text.split(/\n\s*\n/);
  return (
    <div className="lomi-reply-body">
      {safety && <p className="mb-3 font-semibold text-foreground">{en ? "Safety information" : "Thông tin an toàn"}</p>}
      {blocks.map((block, index) => {
        const lines = block.split("\n");
        const parts: ReactNode[] = [];
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          const list = line.match(/^\s*(?:[•*-]\s+|(\d+)[.)]\s+)(.*)$/);
          if (list) {
            const ordered = !!list[1];
            const items: ReactNode[] = [];
            const start = ordered ? Number(list[1]) : undefined;
            while (i < lines.length) {
              const next = lines[i].match(/^\s*(?:[•*-]\s+|(\d+)[.)]\s+)(.*)$/);
              if (!next || !!next[1] !== ordered) break;
              items.push(<li key={i}>{renderInline(next[2])}</li>);
              i++;
            }
            i--;
            parts.push(ordered ? <ol key={i} start={start}>{items}</ol> : <ul key={i}>{items}</ul>);
          } else if (/^#{1,4}\s+/.test(line) || /^\*\*[^*]+\*\*[:：]?$/.test(line.trim())) {
            parts.push(<p key={i} className="font-semibold leading-relaxed">{renderInline(line.replace(/^#{1,4}\s+/, ""))}</p>);
          } else {
            const previousHeading = i > 0 && (/^#{1,4}\s+/.test(lines[i - 1]) || /^\*\*[^*]+\*\*[:：]?$/.test(lines[i - 1].trim()));
            parts.push(<Fragment key={i}>{i > 0 && !previousHeading && <br />}{renderInline(line)}</Fragment>);
          }
        }
        return <div key={index}>{parts}</div>;
      })}
    </div>
  );
}