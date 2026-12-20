"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Horizontal scroller with edge fades when more items sit off-screen. */
export function ScrollFade({ children, className = "" }: { children: ReactNode; className?: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    function measure() {
      const node = scroller.current;
      if (!node) return;
      setEdges({
        left: node.scrollLeft > 8,
        right: node.scrollLeft + node.clientWidth < node.scrollWidth - 8,
      });
    }
    measure();
    const frame = window.requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    element.addEventListener("scroll", measure, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      element.removeEventListener("scroll", measure);
    };
  }, []);

  return (
    <div className="relative min-w-0">
      <div ref={scroller} className={`overflow-x-auto ${className}`}>
        {children}
      </div>
      {edges.left ? <span className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[#0b0d14] to-transparent" aria-hidden="true" /> : null}
      {edges.right ? <span className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#0b0d14] to-transparent" aria-hidden="true" /> : null}
    </div>
  );
}
