import { AUTO_RELEASE_HOURS, BUYER_FEES, PAYOUT, feePercent, keepPercent } from "@/lib/marketplace-config";

export const nav = [
  { href: "/#games", label: "Games" },
  { href: "/#how", label: "How it works" },
  { href: "/#why", label: "Why us" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
  { href: "/#order", label: "Order" },
];

export const steps = [
  {
    number: "01",
    title: "Name the game and the goal",
    body: "Pick a title, the service, where you are now, and where you want to land. NA, EU, OCE, and other regions are fine when we can queue there properly.",
  },
  {
    number: "02",
    title: "Get a written quote",
    body: "The Boostersforyou team confirms the price, the rough window, and whether the job is piloted, duo, or coaching. The figures on this site are samples. The quote is the price.",
  },
  {
    number: "03",
    title: "Choose how the games are played",
    body: "Piloted means a player logs in while you stay offline. Duo means you queue together and keep the account. Coaching means you play and they talk.",
  },
  {
    number: "04",
    title: "Follow it, then change the password",
    body: "You get plain progress notes between games. When a piloted order ends, change the password. Logins are never collected by the form on this page.",
  },
];

export const reasons = [
  {
    title: "Account handling",
    body: "Piloted orders use a region-matched connection. Where the game allows it, the player appears offline and does not touch friends, email, or settings you did not ask for. Change the password when they are done.",
  },
  {
    title: "VPN and offline mode",
    body: "A VPN and offline mode make a session less obvious to a friends list. They are part of the job when the game supports them. They do not make boosting allowed, and we will not pretend they do.",
  },
  {
    title: "Vetted players",
    body: "Nobody takes an order from a cold sign-up. Players are checked on the game they claim, agree to manual play only, and can be swapped if the fit is wrong.",
  },
  {
    title: "Money-back promise",
    body: "If we have not started, you can cancel for a full refund. If we start and cannot finish the agreed goal, the unfinished portion comes back. Checkout is not live here yet, so this page takes no payment.",
  },
];

export const faqs = [
  {
    id: "allowed",
    question: "Is boosting allowed by the game?",
    answer:
      "Usually, no. Most publishers ban boosting and account sharing. A piloted order can lead to a suspension, a rank reset, or a ban, even with a VPN and offline mode. Coaching, where you play your own games, carries less of that risk. We say this again before you pay.",
  },
  {
    id: "modes",
    question: "What is the difference between piloted, duo, and coaching?",
    answer:
      "Piloted: someone logs into your account while you stay out of the game. Duo: you queue together and only share your in-game name. Coaching: a session where you play and a stronger player talks you through it. Choose duo or coaching if you do not want to hand over a login.",
  },
  {
    id: "security",
    question: "How do you handle the account?",
    answer:
      "A login is asked for only after you accept a written quote, and only for a piloted order. It is for the player on that job, for the time the job runs. This website does not store passwords. The form below cannot send them, because it never leaves your browser.",
  },
  {
    id: "cheats",
    question: "Do you use cheats, scripts, or bots?",
    answer:
      "No. Orders are played by hand. If a goal cannot be reached that way, we decline it.",
  },
  {
    id: "timing",
    question: "How long does an order take?",
    answer:
      "It depends on the game, the gap between your rank and the goal, and the queue. The quote includes a rough window. We do not print a timer we cannot keep.",
  },
  {
    id: "refunds",
    question: "What does the money-back promise cover?",
    answer:
      "Cancel before we start and the service subtotal is refunded, along with the payment-method fee. The order handling fee is not refunded once the order is verified. If we start and cannot finish the goal you paid for, the unfinished portion of the subtotal is refunded.",
  },
  {
    id: "prices",
    question: "Are the prices on this page real?",
    answer:
      `A seller’s listing price is the subtotal. Checkout adds a ${Math.round(BUYER_FEES.handling.rate * 100)}% handling fee (minimum $${BUYER_FEES.handling.minimumUsd.toFixed(2)}) and a payment fee: card ${Math.round(BUYER_FEES.payments.card.rate * 10000) / 100}%, Amex ${Math.round(BUYER_FEES.payments.amex.rate * 10000) / 100}% + $${BUYER_FEES.payments.amex.fixedUsd.toFixed(2)}, Apple Pay and Google Pay ${Math.round(BUYER_FEES.payments.apple_pay.rate * 10000) / 100}% + $${BUYER_FEES.payments.apple_pay.fixedUsd.toFixed(2)}. The seller keeps ${keepPercent(PAYOUT.seller.keep)}% (site fee ${feePercent(PAYOUT.seller.keep)}%), or ${keepPercent(PAYOUT.seller.topKeep)}% after ${PAYOUT.seller.topMinSales} completed sales in a category and a ${keepPercent(PAYOUT.seller.topMinPositive)}%+ rating. Tips go entirely to the seller. Boosting, currency, and coaching stay held until you confirm delivery, or for ${AUTO_RELEASE_HOURS} hours after it is marked delivered. Account sales stay pending for 7 days after you confirm delivery.`,
  },
  {
    id: "servers",
    question: "Which servers do you cover?",
    answer:
      "NA, EU, OCE, Asia, and other regions are available when a player can queue there with a sensible connection. Put the server on the form. Times are shown in your time zone.",
  },
  {
    id: "pause",
    question: "Can I pause, or ask for a different player?",
    answer:
      "Yes. You can pause between games, and you can ask for a different player if the fit is wrong. The order continues from the rank already reached.",
  },
  {
    id: "who",
    question: "Who runs Boostersforyou?",
    answer:
      "The Boostersforyou team. Quote requests from the contact form are saved for the desk to answer.",
  },
];

export const servers = ["OCE", "NA", "EU", "Asia", "Other"];

export const modes = [
  { id: "piloted", label: "Piloted — they play on the account" },
  { id: "duo", label: "Duo — you queue together" },
  { id: "coaching", label: "Coaching — you play, they talk" },
];
