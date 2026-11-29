import type { Metadata } from "next";

import { PlaceholderNote } from "@/components/placeholder-note";

export const metadata: Metadata = {
  title: "Privacy placeholder",
  description: "Placeholder privacy notice for Boostersforyou. Not a finished policy.",
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-5 py-16">
      <p className="font-mono text-[0.68rem] tracking-[0.18em] text-primary uppercase">Legal</p>
      <h1 className="mt-3 font-heading text-4xl font-medium tracking-tight">Privacy</h1>
      <div className="mt-6">
        <PlaceholderNote>
          Placeholder notice for the layout. Replace it with a policy that
          matches how enquiries, logins, and payments are actually handled,
          including applicable privacy and consumer laws.
        </PlaceholderNote>
      </div>
      <div className="mt-8 space-y-6 text-sm leading-7 text-muted-foreground">
        <p>
          The quote form on this site runs in your browser. It does not send
          your name, email, or notes to a server, and it does not ask for a
          game password.
        </p>
        <p>
          When a real service exists, say what is collected, why, how long it
          is kept, who can see a login during a piloted order, and how to ask
          for a copy or a deletion. Do not leave this placeholder up.
        </p>
        <p>
          The Boostersforyou team is responsible for this desk.
          No public inbox is connected on this demo. Contact stays on this site.
        </p>
      </div>
    </article>
  );
}
