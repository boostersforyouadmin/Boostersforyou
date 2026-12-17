"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { SectionHeading } from "@/components/section-heading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { modes, servers } from "@/lib/content";
import { games, getGame } from "@/lib/catalog";

type Status = "idle" | "checking" | "saved";
type Errors = Partial<Record<string, string>>;

const fieldClass = "h-11 w-full text-base md:text-sm";

export function OrderForm({
  initialGame = "",
  heading = "Tell us the climb. We will price it in writing.",
}: {
  initialGame?: string;
  heading?: string;
}) {
  const params = useSearchParams();
  const presetGame = params.get("game") ?? "";
  const presetNotes = params.get("notes") ?? "";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [discord, setDiscord] = useState("");
  const [game, setGame] = useState(initialGame || presetGame);
  const [service, setService] = useState("");
  const [currentRank, setCurrentRank] = useState("");
  const [goal, setGoal] = useState("");
  const [server, setServer] = useState("NA");
  const [mode, setMode] = useState("");
  const [notes, setNotes] = useState(presetNotes);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");

  const selected = getGame(game);
  const serviceItems = useMemo(
    () =>
      Object.fromEntries(
        (selected?.services ?? []).map((item) => [item.slug, item.name]),
      ),
    [selected],
  );

  function updateGame(value: string | null) {
    const next = value ?? "";
    setGame(next);
    const match = getGame(next);
    if (!match?.services.some((item) => item.slug === service)) {
      setService("");
    }
  }

  function validate() {
    const next: Errors = {};
    if (name.trim().length < 2) next.name = "Enter the name we should reply to.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Enter an email address with a domain.";
    }
    if (!game) next.game = "Choose a game.";
    if (!service) next.service = "Choose a service.";
    if (!currentRank.trim()) next.currentRank = "Tell us the current rank, rating, or key level.";
    if (!goal.trim()) next.goal = "Tell us the goal.";
    if (!server) next.server = "Choose a server.";
    if (!mode) next.mode = "Choose piloted, duo, or coaching.";
    if (!consent) {
      next.consent = "Confirm this form requests a quote and does not place an order.";
    }
    return next;
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setStatus("idle");
      return;
    }
    setStatus("checking");
    const response = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, email, discord, game: selected?.name ?? game, service: serviceItems[service] ?? service, currentRank, goal, server, mode, notes }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setErrors({ form: body.error ?? "Could not send that request." });
      setStatus("idle");
      return;
    }
    setStatus("saved");
  }

  function reset() {
    setStatus("idle");
    setErrors({});
    setConsent(false);
  }

  if (status === "saved") {
    return (
      <section id="order" className="scroll-mt-20 py-20">
        <div className="mx-auto w-full max-w-3xl px-5">
          <div className="rounded-2xl bg-card p-6 ring-1 ring-primary/40 sm:p-8">
            <p className="font-mono text-[0.68rem] tracking-[0.18em] text-primary uppercase">Request received</p>
            <h2 className="mt-3 font-heading text-3xl font-medium tracking-tight">We have your quote request.</h2>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
              It is saved. The desk will reply in writing with a price before any work starts. Do not send a game password.
            </p>
            <Button type="button" className="mt-6 h-11 px-4" onClick={reset}>
              Send another request
            </Button>
          </div>
        </div>
      </section>
    );
  }

  const errorCount = Object.keys(errors).length;

  return (
    <section id="order" className="scroll-mt-20 py-20">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <SectionHeading eyebrow="Quote request" title={heading}>
            Send the details and the desk replies with a written price. Do not put a password in the notes.
          </SectionHeading>
        </div>

        <form
          onSubmit={onSubmit}
          noValidate
          className="rounded-2xl bg-card p-5 border border-border shadow-sm sm:p-6"
        >
          {errorCount > 0 ? (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-foreground"
            >
              {errorCount === 1
                ? "One field needs a fix before this can be sent."
                : `${errorCount} fields need a fix before this can be sent.`}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="name" label="Name" error={errors.name}>
              <Input
                id="name"
                name="name"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "name-error" : undefined}
                className={fieldClass}
                placeholder="What should we call you?"
              />
            </Field>
            <Field id="email" label="Email" error={errors.email}>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : undefined}
                className={fieldClass}
                placeholder="you@example.com"
              />
            </Field>
            <Field id="discord" label="Discord (optional)" error={undefined}>
              <Input
                id="discord"
                name="discord"
                value={discord}
                onChange={(event) => setDiscord(event.target.value)}
                className={fieldClass}
                placeholder="name"
              />
            </Field>
            <Choice
              id="server"
              label="Server"
              value={server}
              error={errors.server}
              onChange={(value) => setServer(value ?? "")}
              placeholder="Choose a server"
              items={Object.fromEntries(servers.map((item) => [item, item]))}
            />
            <Choice
              id="game"
              label="Game"
              value={game}
              error={errors.game}
              onChange={updateGame}
              placeholder="Choose a game"
              items={Object.fromEntries(games.map((item) => [item.slug, item.name]))}
            />
            <Choice
              id="service"
              label="Service"
              value={service}
              error={errors.service}
              onChange={(value) => setService(value ?? "")}
              placeholder={game ? "Choose a service" : "Choose a game first"}
              items={serviceItems}
              disabled={!game}
            />
            <Field id="current-rank" label="Current rank" error={errors.currentRank}>
              <Input
                id="current-rank"
                name="currentRank"
                value={currentRank}
                onChange={(event) => setCurrentRank(event.target.value)}
                aria-invalid={Boolean(errors.currentRank)}
                aria-describedby={errors.currentRank ? "current-rank-error" : undefined}
                className={fieldClass}
                placeholder="Gold 2, 8,000 Premier, +12 key…"
              />
            </Field>
            <Field id="goal" label="Goal" error={errors.goal}>
              <Input
                id="goal"
                name="goal"
                value={goal}
                onChange={(event) => setGoal(event.target.value)}
                aria-invalid={Boolean(errors.goal)}
                aria-describedby={errors.goal ? "goal-error" : undefined}
                className={fieldClass}
                placeholder="Diamond 1, 5 wins, a raid clear…"
              />
            </Field>
          </div>

          <div className="mt-4">
            <Choice
              id="mode"
              label="How should it be played?"
              value={mode}
              error={errors.mode}
              onChange={(value) => setMode(value ?? "")}
              placeholder="Piloted, duo, or coaching"
              items={Object.fromEntries(modes.map((item) => [item.id, item.label]))}
            />
          </div>

          <div className="mt-4">
            <Field id="notes" label="Notes (optional)" error={undefined}>
              <Textarea
                id="notes"
                name="notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                className="min-h-28 text-base md:text-sm"
                placeholder="Role, heroes, hours you are offline, anything that changes the quote. No passwords."
              />
            </Field>
          </div>

          <div className="mt-4">
            <label className="flex items-start gap-3 text-sm leading-6">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                className="mt-1 size-4 accent-primary"
                aria-invalid={Boolean(errors.consent)}
                aria-describedby={errors.consent ? "consent-error" : undefined}
              />
              <span>
                I understand boosting can breach a publisher’s rules, and that
                this form requests a written quote and does not place an order by itself.
              </span>
            </label>
            {errors.consent ? (
              <p id="consent-error" className="mt-2 text-sm text-destructive">
                {errors.consent}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            className="mt-6 h-12 w-full text-base sm:w-auto sm:px-6"
            disabled={status === "checking"}
          >
            {status === "checking" ? "Sending…" : "Send request"}
          </Button>
        </form>
      </div>
    </section>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Choice({
  id,
  label,
  value,
  error,
  onChange,
  placeholder,
  items,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  onChange: (value: string | null) => void;
  placeholder: string;
  items: Record<string, string>;
  disabled?: boolean;
}) {
  return (
    <Field id={id} label={label} error={error}>
      <Select
        value={value || null}
        onValueChange={onChange}
        items={items}
        disabled={disabled}
      >
        <SelectTrigger
          id={id}
          className={fieldClass}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(items).map(([itemValue, itemLabel]) => (
            <SelectItem key={itemValue} value={itemValue}>
              {itemLabel}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
