import { agreementSections } from "@/lib/agreement";

export function AgreementDocument({ id = "agreement" }: { id?: string }) {
  const sections = agreementSections();
  return (
    <article id={id} className="space-y-5 text-sm leading-6 text-[#c5ced6] print:text-black">
      <header>
        <p className="font-mono text-[0.68rem] tracking-[0.16em] text-[#22d3ee] uppercase">Version v1</p>
        <h2 className="mt-2 text-2xl font-extrabold text-white print:text-black">Independent Contractor & Seller Agreement</h2>
        <p className="mt-2">This agreement is between you and Boostersforyou. Read it before you activate a seller account. Your typed name is the signature.</p>
      </header>
      {sections.map((section) => (
        <section key={section.heading}>
          <h3 className="font-extrabold text-white print:text-black">{section.heading}</h3>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="mt-2">{paragraph}</p>
          ))}
        </section>
      ))}
    </article>
  );
}
