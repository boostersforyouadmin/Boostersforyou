"use client";

import { Button } from "@/components/ui/button";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-start px-5 py-24">
      <p className="font-mono text-[0.68rem] tracking-[0.18em] text-destructive uppercase">
        Something broke
      </p>
      <h1 className="mt-3 font-heading text-4xl font-medium tracking-tight">
        This page did not finish rendering.
      </h1>
      <p className="mt-4 text-base leading-7 text-muted-foreground">
        Try it again. If you were filling the quote form, it had not been sent
        — this demo never sends it.
      </p>
      <Button type="button" className="mt-8 h-11 px-4" onClick={() => reset()}>
        Try again
      </Button>
    </div>
  );
}
