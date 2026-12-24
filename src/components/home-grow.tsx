import Image from "next/image";
import Link from "next/link";

export function HomeGrow() {
  return (
    <section className="site-shell py-6" aria-labelledby="home-grow-heading">
      <div className="relative overflow-hidden rounded-[22px] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.03))] px-3.5 py-[18px] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] md:rounded-[26px] md:p-[26px]">
        <span className="pointer-events-none absolute -top-40 -right-[120px] h-80 w-[520px] bg-[radial-gradient(closest-side,rgba(139,92,246,0.28),transparent)]" />
        <div className="relative">
          <p className="mb-2 text-[11px] font-extrabold tracking-[0.16em] text-[#c4b5fd] uppercase">For sellers and coaches</p>
          <h2 id="home-grow-heading" className="text-[22px] leading-[1.15] font-extrabold tracking-[-0.02em] text-[#f8fafc] md:text-[26px]">
            Grow with Boostersforyou
          </h2>
          <p className="mt-1.5 text-[13px] leading-normal text-[#c5ced6] md:text-sm">Two ways to earn. Sign up and start selling or coaching today.</p>
        </div>
        <div className="relative mt-4 grid gap-3 md:mt-5 md:grid-cols-2 md:gap-4">
          <article className="relative flex min-h-[210px] items-center overflow-hidden rounded-[22px] border border-white/12 md:min-h-[230px]">
            <Image src="/art/aion-2.jpg" alt="" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
            <span className="absolute inset-0 bg-[linear-gradient(90deg,rgba(11,13,20,0.96)_0%,rgba(11,13,20,0.86)_45%,rgba(11,13,20,0.35)_100%)]" />
            <div className="relative max-w-[78%] px-[18px] py-5 md:max-w-[64%] md:px-7 md:py-[26px]">
              <h3 className="text-[19px] leading-[1.2] font-extrabold tracking-[-0.01em] text-[#f8fafc] md:text-[22px]">
                Sell Boosting, Accounts{" "}
                <span className="bg-[linear-gradient(135deg,#a5b4fc,#c4b5fd)] bg-clip-text text-transparent">& Currency</span>
              </h3>
              <p className="mt-2.5 text-[13px] leading-[1.55] text-[#cbd5e1] md:text-[13.5px]">
                Sign up as a seller, list your offers across 70 games, and get paid through Buyer Protection. Seller fees start at 8% and sellers keep 100% of tips.
              </p>
              <Link
                href="/become-a-seller"
                className="mt-[18px] inline-flex h-[42px] items-center justify-center rounded-full border border-[rgba(196,181,253,0.5)] bg-white/[0.07] px-5 text-sm font-extrabold whitespace-nowrap text-[#ede9fe] backdrop-blur-[10px]"
              >
                Sign up to sell
              </Link>
            </div>
          </article>
          <article className="relative flex min-h-[210px] items-center overflow-hidden rounded-[22px] border border-white/12 md:min-h-[230px]">
            <Image src="/art/real/where-winds-meet-hero.jpg" alt="" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
            <span className="absolute inset-0 bg-[linear-gradient(90deg,rgba(20,14,40,0.96)_0%,rgba(30,20,60,0.84)_45%,rgba(11,13,20,0.3)_100%)]" />
            <div className="relative max-w-[78%] px-[18px] py-5 md:max-w-[64%] md:px-7 md:py-[26px]">
              <h3 className="text-[19px] leading-[1.2] font-extrabold tracking-[-0.01em] text-[#f8fafc] md:text-[22px]">
                Turn Game Time{" "}
                <span className="bg-[linear-gradient(135deg,#a5b4fc,#c4b5fd)] bg-clip-text text-transparent">Into Earnings</span>
              </h3>
              <p className="mt-2.5 text-[13px] leading-[1.55] text-[#cbd5e1] md:text-[13.5px]">
                Coach other players or take on boosting orders. Boostersforyou holds payment until delivery, and every chat stays in the built-in inbox.
              </p>
              <Link
                href="/become-a-seller"
                className="mt-[18px] inline-flex h-[42px] items-center justify-center rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-5 text-sm font-extrabold whitespace-nowrap text-white shadow-[0_8px_24px_-8px_rgba(139,92,246,0.75),inset_0_1px_0_rgba(255,255,255,0.25)]"
              >
                Start Earning Today →
              </Link>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
