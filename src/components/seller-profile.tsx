"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { GameOfferCard } from "@/components/game-offer-card";
import { WatchBoosterLive, WatchLiveButton } from "@/components/watch-live";
import { useAuth } from "@/lib/auth";
import type { MarketCard, SellerProfile as SellerData } from "@/lib/buyer-market";
import { sellerMessageHref } from "@/lib/message-link";

type TabId = "overview" | "reviews" | "featured" | "store" | "watch";

const tabs: Array<[TabId, string]> = [
  ["overview", "Overview"],
  ["reviews", "Reviews"],
  ["featured", "Featured Listings"],
  ["store", "Store"],
  ["watch", "Watch Booster Live"],
];

export function SellerProfile({ id }: { id: string }) {
  const [seller, setSeller] = useState<SellerData | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/market?seller=${encodeURIComponent(id)}`)
      .then(async (response) => {
        const body = await response.json();
        if (!cancelled) setSeller(response.ok ? body.seller : null);
      })
      .catch(() => {
        if (!cancelled) setSeller(null);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (seller === undefined) return <p className="site-shell py-10 text-sm text-[#c5ced6]">Loading seller…</p>;
  if (!seller) return <p className="site-shell py-10 text-sm text-[#c5ced6]">That seller profile is not available.</p>;

  return <SellerStorefront seller={seller} />;
}

function subscribeHash(onStoreChange: () => void) {
  window.addEventListener("hashchange", onStoreChange);
  return () => window.removeEventListener("hashchange", onStoreChange);
}

function watchHashOpen() {
  return window.location.hash === "#watch";
}

function SellerStorefront({ seller }: { seller: SellerData }) {
  const router = useRouter();
  const { user, ready } = useAuth();
  const offers = useMemo(() => seller.groups.flatMap((group) => group.offers), [seller.groups]);
  const featured = seller.featuredListingIds.length
    ? offers.filter((offer) => seller.featuredListingIds.includes(offer.id))
    : offers.slice(0, 6);
  const [tab, setTab] = useState<TabId>("overview");
  const watchHash = useSyncExternalStore(subscribeHash, watchHashOpen, () => false);
  const activeTab = tab === "overview" && watchHash ? "watch" : tab;
  const [shareStatus, setShareStatus] = useState("");
  const [owner, setOwner] = useState(false);
  const isOwner = Boolean(user) && owner;
  const [following, setFollowing] = useState(false);
  const [followers, setFollowers] = useState(seller.followerCount);
  const [followBusy, setFollowBusy] = useState(false);
  const [followNote, setFollowNote] = useState("");
  const online = seller.presence === "online";
  const positive = seller.positiveRate != null ? `${Math.round(seller.positiveRate * 100)}%` : "New";
  const delivery = seller.deliveryRate != null ? `${Math.round(seller.deliveryRate * 100)}%` : "—";
  const games = seller.groups.map((group) => group.gameName);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void fetch("/api/seller-profile?me=1")
      .then((response) => response.json())
      .then((body) => {
        if (!cancelled) setOwner(body.publicId === seller.id);
      })
      .catch(() => {
        if (!cancelled) setOwner(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, seller.id]);

  useEffect(() => {
    void fetch(`/api/seller-profile?id=${encodeURIComponent(seller.id)}`)
      .then((response) => response.json())
      .then((body) => {
        setFollowing(Boolean(body.following));
        if (typeof body.followerCount === "number") setFollowers(body.followerCount);
      })
      .catch(() => undefined);
  }, [seller.id, user, ready]);

  function selectTab(next: TabId) {
    setTab(next);
    const path = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, "", next === "watch" ? `${path}#watch` : path);
    window.dispatchEvent(new Event("hashchange"));
  }

  async function copyProfileUrl(url: string) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return;
    }
    const field = document.createElement("textarea");
    field.value = url;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.left = "-9999px";
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(field);
    if (!copied) throw new Error("copy failed");
  }

  async function shareProfile() {
    const url = window.location.href.split("#")[0] ?? window.location.href;
    setShareStatus("");
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: `${seller.name} · Boostersforyou`, text: `View ${seller.name} on Boostersforyou`, url });
        setShareStatus("Shared");
        window.setTimeout(() => setShareStatus(""), 2500);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          setShareStatus("Share cancelled");
          window.setTimeout(() => setShareStatus(""), 2500);
          return;
        }
      }
    }
    try {
      await copyProfileUrl(url);
      setShareStatus("Copied ✓");
      window.setTimeout(() => setShareStatus(""), 2500);
    } catch {
      setShareStatus(`Copy this link: ${url}`);
    }
  }

  async function toggleFollow() {
    if (!ready) {
      setFollowNote("Checking sign-in…");
      return;
    }
    if (!user) {
      router.push(`/sign-in?next=${encodeURIComponent(`/sellers/${seller.id}`)}`);
      return;
    }
    setFollowBusy(true);
    setFollowNote("");
    try {
      const response = await fetch("/api/seller-profile", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "follow", sellerId: seller.id, follow: !following }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFollowNote(typeof body.error === "string" ? body.error : "Could not update follow.");
        return;
      }
      setFollowing(Boolean(body.following));
      if (typeof body.followerCount === "number") setFollowers(body.followerCount);
      setFollowNote(body.following ? "You are following this seller." : "You unfollowed this seller.");
    } catch {
      setFollowNote("Could not update follow.");
    } finally {
      setFollowBusy(false);
    }
  }

  return (
    <article className="bg-transparent text-[#f8fafc]">
      <div className="relative z-0 h-[240px] overflow-hidden sm:h-[260px]">
        {seller.bannerUrl ? (
          <Image src={seller.bannerUrl} alt="" fill sizes="100vw" className="object-cover" unoptimized />
        ) : (
          <div className="absolute inset-0 bg-[linear-gradient(135deg,#1b1938,#0b0d14_62%)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d14] via-[#0b0d14]/35 to-transparent" />
      </div>

      <div className="site-shell relative z-10 -mt-16 pb-10">
        <section className="relative z-10 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <span className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-[rgba(255,255,255,0.045)] bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-xl font-extrabold text-[#ffffff] sm:size-24">
                {seller.avatarUrl ? <Image src={seller.avatarUrl} alt="" fill sizes="96px" className="object-cover" unoptimized /> : seller.initials}
                <span className={`absolute right-1 bottom-1 size-3.5 rounded-full border-2 border-[rgba(255,255,255,0.045)] ${online ? "bg-emerald-400" : seller.presence === "away" ? "bg-amber-400" : "bg-[#8b98a5]"}`} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-[#f8fafc] sm:text-3xl">{seller.name}</h1>
                  <span className="rounded-full bg-[rgba(139,92,246,0.14)] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#c4b5fd] uppercase">Verified</span>
                  {seller.completed >= 100 ? <span className="rounded-full border border-[#c4b5fd]/40 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#c4b5fd] uppercase">Top seller</span> : <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#c5ced6] uppercase">Seller</span>}
                </div>
                <p className="mt-2 text-sm text-[#c5ced6]">{online ? "Online now" : seller.presence === "away" ? "Away" : seller.lastSeenLabel ? `Last seen ${seller.lastSeenLabel}` : "Offline"}</p>
                {isOwner ? (
                  <Link href="/seller?view=storefront" className="mt-2 inline-block text-sm font-bold text-[#c4b5fd]">
                    Customize Profile
                  </Link>
                ) : null}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <WatchLiveButton onClick={() => selectTab("watch")} />
              {isOwner ? null : (
                <Link href={sellerMessageHref(seller.id)} className="inline-flex h-11 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">
                  Message
                </Link>
              )}
              {isOwner ? null : (
                <button type="button" disabled={followBusy} onClick={() => void toggleFollow()} className={`h-11 rounded-xl px-4 text-sm font-bold disabled:opacity-60 ${following ? "border border-[#c4b5fd] text-[#c4b5fd]" : "border border-white/15 text-[#f8fafc]"}`}>
                  {following ? "Following" : "Follow"}
                </button>
              )}
              <button type="button" onClick={() => void shareProfile()} className="h-11 rounded-xl border border-white/15 px-4 text-sm font-bold text-[#f8fafc]">
                {shareStatus === "Copied ✓" ? "Copied ✓" : shareStatus === "Shared" ? "Shared" : "Share"}
              </button>
            </div>
          </div>
          {followNote || (shareStatus && shareStatus !== "Copied ✓" && shareStatus !== "Shared") ? (
            <p className={`mt-3 text-sm ${followNote.startsWith("Could not") || followNote.startsWith("You cannot") || followNote.startsWith("That seller") || followNote === "Sign in required." ? "text-[#fda4af]" : "text-[#c5ced6]"}`} role="status">
              {followNote || shareStatus}
            </p>
          ) : shareStatus === "Copied ✓" || shareStatus === "Shared" ? (
            <p className="mt-3 text-sm text-[#c5ced6]" role="status">{shareStatus === "Copied ✓" ? "Profile link copied." : "Profile shared."}</p>
          ) : null}
          <dl className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-[rgba(255,255,255,0.06)] p-3 sm:grid-cols-4">
            <Stat label="Positive rating" value={positive} />
            <Stat label="Completed orders" value={String(seller.completed)} />
            <Stat label="Delivery rate" value={delivery} />
            <Stat label="Avg. response" value={seller.responseLabel ?? "—"} />
          </dl>
        </section>

        <div className="mt-4 flex gap-1 overflow-x-auto border-b border-white/10">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" onClick={() => selectTab(id)} className={`h-11 shrink-0 border-b-2 px-3 text-sm font-semibold ${activeTab === id ? "border-[#c4b5fd] text-[#f8fafc]" : "border-transparent text-[#94a3b8]"}`}>
              {label}
            </button>
          ))}
        </div>

        {activeTab === "overview" ? (
          <div className="mt-5 grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
            <div className="relative aspect-square overflow-hidden rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)]">
              {seller.showcaseUrl ? (
                <Image src={seller.showcaseUrl} alt="" fill sizes="360px" className="object-cover" unoptimized />
              ) : (
                <div className="grid h-full place-items-center bg-[#1b1938] p-6 text-center">
                  <p className="text-sm font-bold text-[#f8fafc]">Boostersforyou storefront</p>
                </div>
              )}
            </div>
            <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-5">
              <h2 className="text-lg font-extrabold text-[#f8fafc]">About</h2>
              <p className="mt-3 text-sm leading-6 text-[#c5ced6]">{seller.bio || "This seller has not added a public bio yet."}</p>
              <h3 className="mt-4 text-sm font-bold text-[#f8fafc]">Supported games</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {games.length === 0 ? <p className="text-sm text-[#c5ced6]">No active games yet.</p> : games.map((game) => (
                  <span key={game} className="rounded-full border border-white/10 px-2.5 py-1 text-xs font-semibold text-[#c5ced6]">{game}</span>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-[#94a3b8]">
                {seller.tenure ? <span>{seller.tenure.replace("On Boostersforyou since ", "Member since ")}</span> : null}
                <span>{followers} {followers === 1 ? "follower" : "followers"}</span>
                {seller.languages.map((language) => (
                  <span key={language} className="rounded-full bg-[rgba(255,255,255,0.06)] px-2 py-0.5 font-semibold text-[#f8fafc]">{language}</span>
                ))}
              </div>
            </section>
          </div>
        ) : null}

        {activeTab === "reviews" ? (
          <section className="mt-5 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
            <h2 className="text-xl font-extrabold text-[#f8fafc]">Buyer reviews <span className="text-sm font-semibold text-[#94a3b8]">{seller.reviewCount}</span></h2>
            {seller.reviews.length === 0 ? (
              <p className="mt-4 rounded-xl bg-[rgba(255,255,255,0.06)] px-4 py-6 text-center text-sm text-[#c5ced6]">No reviews yet — verified buyer reviews appear here after completed orders.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {seller.reviews.map((review) => (
                  <li key={review.id} className="rounded-xl bg-[rgba(255,255,255,0.06)] px-3 py-3">
                    <p className="text-sm font-bold text-[#f8fafc]">★ {review.rating.toFixed(1)}</p>
                    <p className="mt-1 text-sm leading-5 text-[#c5ced6]">{review.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}

        {activeTab === "featured" ? <OfferGrid offers={featured} empty="No featured listings yet." /> : null}
        {activeTab === "store" ? <OfferGrid offers={offers} empty="No active offers yet." /> : null}
        {activeTab === "watch" ? (
          <WatchBoosterLive sellerId={seller.id} sellerName={seller.name} sellerInitials={seller.initials} presence={seller.presence} owner={isOwner} />
        ) : null}

        {activeTab === "overview" ? (
          <section className="mt-6">
            <h2 className="text-xl font-extrabold text-[#f8fafc]">Featured listings</h2>
            <OfferGrid offers={featured} empty="No featured listings yet." />
          </section>
        ) : null}
      </div>
    </article>
  );
}

function OfferGrid({ offers, empty }: { offers: MarketCard[]; empty: string }) {
  if (offers.length === 0) return <p className="mt-4 rounded-xl bg-[rgba(255,255,255,0.045)] px-4 py-6 text-sm text-[#c5ced6]">{empty}</p>;
  return (
    <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {offers.map((offer) => (
        <li key={`${offer.kind}-${offer.id}`}>
          <GameOfferCard offer={offer} />
        </li>
      ))}
    </ul>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dd className="text-base font-extrabold text-[#f8fafc]">{value}</dd>
      <dt className="text-[11px] text-[#94a3b8]">{label}</dt>
    </div>
  );
}
