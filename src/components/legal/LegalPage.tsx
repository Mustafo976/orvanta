import type { ReactNode } from "react";

/** A plain legal page: heading, note, then sections. Paragraphs that start with "- " are list items. */
export function LegalPage({ eyebrow, title, note, sections, children }: { eyebrow: string; title: string; note?: ReactNode; sections: string[][]; children?: ReactNode }) {
  return (
    <div className="bg-[#f4f8f5] min-h-screen">
      <section className="border-b border-[#dbe5df] bg-[#eef5f0]">
        <div className="container-shell py-14 md:py-20 max-w-4xl">
          <p className="eyebrow mb-5">{eyebrow}</p>
          <h1 className="font-serif text-[40px] md:text-[56px] text-[#1c2b24] mb-5">{title}</h1>
          {note && <p className="text-[#41524a] leading-8">{note}</p>}
        </div>
      </section>
      <section className="section-pad">
        <div className="container-shell max-w-4xl space-y-6 text-[15px] leading-8 text-[#41524a] [overflow-wrap:anywhere]">
          {children}
          {sections.map(([heading, ...body]) => (
            <div key={heading} className="space-panel p-7">
              <h2 className="font-serif text-[24px] text-[#1c2b24] mb-3">{heading}</h2>
              {body.map((line) => line.startsWith("- ")
                ? <p key={line} className="ps-4">• <Linked text={line.slice(2)} /></p>
                : <p key={line} className="mb-2"><Linked text={line} /></p>)}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function Linked({ text }: { text: string }) {
  return <>{text.split(/(https:\/\/[^\s]+[^\s.,;。)])/).map((part, i) => (i % 2 ? <a key={i} className="underline" href={part} target="_blank" rel="noreferrer">{part}</a> : part))}</>;
}
