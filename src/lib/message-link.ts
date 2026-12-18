export function sellerMessageHref(sellerId: string, listing?: { kind: string; id: string }) {
  const params = new URLSearchParams({ seller: sellerId });
  if (listing?.kind && listing.id) {
    params.set("kind", listing.kind);
    params.set("listing", listing.id);
  }
  return `/account/chats?${params.toString()}`;
}
