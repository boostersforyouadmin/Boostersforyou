"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";

import { games } from "@/lib/games";
import { realArt } from "@/lib/real-art";

export function ServiceCarousel() {
  const scroller = useRef<HTMLDivElement>(null);

  function move(direction: number) {
    const node = scroller.current;
    if (!node) return;
    node.scrollBy({ left: direction * Math.max(node.clientWidth * 0.72, 240), behavior: "smooth" });
  }

  return (
    <section id="games" className="scroll-mt-28 py-8">
      <div className="mx-auto flex w-full max-w-6xl items-end justify-between gap-4 px-5">
        <h2 className="font-heading text-lg tracking-[0.22em] text-primary sm:text-xl">
          TOP SERVICES
        </h2>
        <div className="flex items-center gap-3">
          <p className="text-[0.68rem] tracking-[0.18em] text-primary/80 uppercase">
            Swipe to explore
          </p>
          <div className="hidden gap-2 md:flex">
            <button
              type="button"
              aria-label="Previous games"
              onClick={() => move(-1)}
              className="grid size-9 place-items-center rounded-full border border-primary text-primary hover:bg-primary hover:text-[#2a1c06]"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next games"
              onClick={() => move(1)}
              className="grid size-9 place-items-center rounded-full border border-primary text-primary hover:bg-primary hover:text-[#2a1c06]"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </div>
      <div className="relative mt-4">
        <div
          ref={scroller}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-6 [scrollbar-width:none] sm:gap-4 [&::-webkit-scrollbar]:hidden"
        >
          {games.map((game) => (
            <Link
              key={game.slug}
              href={`/games/${game.slug}`}
              className="group relative w-[42%] shrink-0 snap-start sm:w-[30%] lg:w-[22%] xl:w-[18%]"
            >
              <span className="block border border-primary p-1 transition group-hover:border-[#f3e0a4]">
                <span className="relative block aspect-[3/4] overflow-hidden border border-primary/70">
                  <Image
                    src={realArt(game.slug).hero?.path ?? `/art/${game.slug}.jpg`}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 42vw, 18vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-[linear-gradient(to_top,#0b0d14_0%,rgba(15,17,21,0.82)_55%,transparent_100%)] px-2 pt-16 pb-7 text-center">
                    <span className="font-heading text-sm tracking-[0.08em] text-[#f8fafc] uppercase [text-shadow:0_2px_10px_rgba(0,0,0,0.95)] sm:text-base">
                      {game.name}
                    </span>
                  </span>
                </span>
              </span>
              <span className="absolute bottom-1 left-1/2 grid size-6 -translate-x-1/2 place-items-center rounded-full border border-primary bg-[#12060a] text-primary">
                <ChevronDown className="size-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </div>
      <p className="mx-auto mt-2 max-w-6xl px-5 text-center text-xs leading-5 text-muted-foreground">
        These portraits are original abstract artwork. Replace the files in{" "}
        <span className="font-mono">public/art</span> with licensed key art when
        you have the rights.
      </p>
    </section>
  );
}
