import { EBAY_FEEDBACK_URL, ebayFeedbackStats, ebayReviews } from "@/lib/ebay-reviews";

export function EbayReviewList({ featuredOnly = false }: { featuredOnly?: boolean }) {
  const reviews = featuredOnly ? ebayReviews.filter((review) => review.featured) : ebayReviews;

  return (
    <div>
      <p className="text-sm text-[#c5ced6]">
        Verified eBay feedback from the boostersforyou eBay store.{" "}
        <a href={EBAY_FEEDBACK_URL} className="font-bold text-[#c4b5fd]" rel="noreferrer">
          View on eBay
        </a>
      </p>
      <ul className="mt-4 flex flex-wrap gap-2">
        <li className="rounded-full border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 py-1 text-sm font-semibold text-white">{ebayFeedbackStats.positive} positive feedback</li>
        <li className="rounded-full border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 py-1 text-sm font-semibold text-white">{ebayFeedbackStats.verifiedBuyerReviews}+ verified buyer reviews on eBay</li>
        <li className="rounded-full border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 py-1 text-sm font-semibold text-white">{ebayFeedbackStats.itemsSold} items sold</li>
      </ul>
      <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {reviews.map((review) => (
          <li key={review.id} className="flex h-full flex-col rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-5 text-left">
            <p className="text-sm font-bold text-white">{review.handle}</p>
            <p className="mt-1 text-sm font-semibold text-[#c4b5fd]">{review.title}</p>
            <p className="mt-3 text-sm leading-6 text-[#f8fafc]">&ldquo;{review.comment}&rdquo;</p>
            <p className="mt-4">
              <span className="rounded-full bg-[rgba(139,92,246,0.28)] px-2 py-0.5 text-xs font-bold text-[#c4b5fd]">Verified eBay purchase</span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
