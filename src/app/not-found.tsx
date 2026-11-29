import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-start px-5 py-24">
      <p className="font-mono text-[0.68rem] tracking-[0.18em] text-primary uppercase">404</p>
      <h1 className="mt-3 font-heading text-4xl font-medium tracking-tight">
        That page is not on the desk.
      </h1>
      <p className="mt-4 text-base leading-7 text-muted-foreground">
        The link does not match a game or a page we publish. Nothing was
        charged, because checkout is not connected.
      </p>
      <Button nativeButton={false} render={<Link href="/" />} className="mt-8 h-11 px-4">
        Back to the homepage
      </Button>
    </div>
  );
}
