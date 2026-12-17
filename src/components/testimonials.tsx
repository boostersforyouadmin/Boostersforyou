import { EbayReviewList } from "@/components/ebay-reviews";
import { SectionHeading } from "@/components/section-heading";

export function Testimonials() {
  return (
    <section id="reviews" className="scroll-mt-20 py-16">
      <div className="mx-auto w-full max-w-6xl px-5">
        <SectionHeading eyebrow="Verified eBay feedback" title="What our clients say">
          These are real buyer comments from the boostersforyou eBay store.
        </SectionHeading>
        <div className="mt-8">
          <EbayReviewList />
        </div>
      </div>
    </section>
  );
}
