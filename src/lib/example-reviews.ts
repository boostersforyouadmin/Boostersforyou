export type ExampleReview = {
  id: string;
  name: string;
  quote: string;
  stars: number;
  /** Shown beside the name so these stay obviously not real customers. */
  tag: string;
};

/** Replace these entries when real, permitted reviews are ready. */
export const exampleReviews: ExampleReview[] = [
  {
    id: "alex-p",
    name: "Alex P.",
    quote: "Quick to reply and kept me updated. Exactly what I wanted from a boost.",
    stars: 5,
    tag: "Example review",
  },
  {
    id: "jordan-m",
    name: "Jordan M.",
    quote: "Clear pricing, and the order was done when they said it would be.",
    stars: 5,
    tag: "Example review",
  },
  {
    id: "sam-k",
    name: "Sam K.",
    quote: "Easy to pick a game and add a service. I'd use it again for another rank climb.",
    stars: 5,
    tag: "Example review",
  },
];
