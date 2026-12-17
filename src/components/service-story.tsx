import type { CatalogueGame, CatalogueService } from "@/lib/catalog";

export function ServiceStory({ game, service }: { game: CatalogueGame; service: CatalogueService }) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-10">
      <section>
        <h2 className="text-xl font-extrabold">How it works</h2>
        <ol className="mt-4 space-y-3 text-sm leading-6 text-muted-foreground">
          <li>1. Set the {service.name.toLowerCase()} options for {game.name} and check the starting price.</li>
          <li>2. Add it to the cart. The Boostersforyou team confirms a real figure before anyone plays.</li>
          <li>3. Choose piloted, duo, or coaching when the job allows it. Change the password after a piloted order.</li>
        </ol>
      </section>
      <section>
        <h2 className="text-xl font-extrabold">What you get</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
          <li>The agreed {service.category.toLowerCase()} goal, played by hand.</li>
          <li>Progress notes between sessions.</li>
          <li>A written price before work starts. The figure on this page is a starting guide.</li>
        </ul>
        <h3 className="mt-4 font-bold">Requirements</h3>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          The account needs to be able to queue the content. Boosting and account sharing can breach the publisher’s rules. Coaching keeps the games on your hands.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-extrabold">Why choose us</h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Boostersforyou is run by the Boostersforyou team. Players are checked before they take work, sessions can appear offline where the game allows it, and an order that has not started can be cancelled. No order counts are published here because we will not invent them.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-extrabold">Questions about this service</h2>
        <dl className="mt-4 space-y-4 text-sm">
          <div>
            <dt className="font-semibold">Is the price live?</dt>
            <dd className="mt-1 text-muted-foreground">It is a starting total from your selections. A written quote is separate.</dd>
          </div>
          <div>
            <dt className="font-semibold">Can I change the options?</dt>
            <dd className="mt-1 text-muted-foreground">Yes. Edit the line from the cart and the starting price updates.</dd>
          </div>
          <div>
            <dt className="font-semibold">Do you use bots?</dt>
            <dd className="mt-1 text-muted-foreground">No. {service.name} is played manually.</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
