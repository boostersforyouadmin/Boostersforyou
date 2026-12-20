import type { Metadata } from "next";

import { AgreementDocument } from "@/components/agreement-document";

export const metadata: Metadata = {
  title: "Contractor agreement",
  description: "Independent contractor and seller agreement for Boostersforyou staff.",
};

export default function AgreementPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 pb-28 print:max-w-none print:py-0">
      <div className="print:hidden">
        <a href="/become-a-seller" className="text-sm font-bold text-[#c4b5fd]">Back to Become a Seller</a>
        <p className="mt-4 text-sm text-[#c5ced6]">Use your browser print dialog to keep a copy.</p>
      </div>
      <div className="mt-6 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-5 print:border-0 print:bg-white print:p-0 print:text-black">
        <AgreementDocument />
      </div>
    </article>
  );
}
