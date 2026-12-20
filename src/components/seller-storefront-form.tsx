"use client";

import { useEffect, useState } from "react";

type Storefront = {
  bio: string | null;
  languages: string[];
  bannerUrl: string | null;
  avatarUrl: string | null;
  showcaseUrl: string | null;
  featuredListingIds: string[];
};

type ListingOption = { id: string; title: string };

async function compressImage(file: File) {
  if (file.size <= 2 * 1024 * 1024 && file.type !== "image/png") return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return file;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.[^.]+$/, ".webp"), { type: "image/webp" });
}

export function SellerStorefrontForm({ listings }: { listings: ListingOption[] }) {
  const [storefront, setStorefront] = useState<Storefront | null>(null);
  const [bio, setBio] = useState("");
  const [languages, setLanguages] = useState("");
  const [featured, setFeatured] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void fetch("/api/seller-profile?me=1")
      .then((response) => response.json())
      .then((body) => {
        const next = body.storefront as Storefront | undefined;
        if (!next) return;
        setStorefront(next);
        setBio(next.bio ?? "");
        setLanguages(next.languages.join(", "));
        setFeatured(next.featuredListingIds);
      })
      .catch(() => setError("Could not load your storefront."));
  }, []);

  async function upload(kind: "banner" | "avatar" | "showcase", file: File | undefined) {
    if (!file) return;
    setError("");
    const ready = await compressImage(file);
    if (ready.size > 2 * 1024 * 1024) {
      setError("Each photo must be under 2 MB.");
      return;
    }
    const form = new FormData();
    form.set("file", ready);
    form.set("kind", kind);
    const response = await fetch("/api/seller-profile", { method: "POST", body: form });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error ?? "Could not upload that photo.");
      return;
    }
    setStorefront(body.storefront);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/seller-profile", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "save",
        bio,
        languages: languages.split(",").map((item) => item.trim()).filter(Boolean),
        featuredListingIds: featured,
      }),
    });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error ?? "Could not save your storefront.");
      return;
    }
    setStorefront(body.storefront);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  }

  return (
    <form onSubmit={(event) => void save(event)} className="mt-6 space-y-4 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
      <h2 className="text-xl font-extrabold text-[#f8fafc]">Storefront / Profile</h2>
      <p className="text-sm text-[#c5ced6]">Upload a banner, avatar, and showcase image, then save your bio, languages, and featured listings.</p>
      <div className="grid gap-3 md:grid-cols-3">
        <PhotoField label="Banner image" url={storefront?.bannerUrl} onFile={(file) => void upload("banner", file)} />
        <PhotoField label="Avatar" url={storefront?.avatarUrl} onFile={(file) => void upload("avatar", file)} />
        <PhotoField label="Showcase image" url={storefront?.showcaseUrl} onFile={(file) => void upload("showcase", file)} />
      </div>
      <label className="block text-sm text-[#c5ced6]">
        About bio
        <textarea value={bio} onChange={(event) => setBio(event.target.value)} maxLength={800} rows={4} className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 py-2 text-sm text-[#f8fafc]" />
      </label>
      <label className="block text-sm text-[#c5ced6]">
        Languages
        <input value={languages} onChange={(event) => setLanguages(event.target.value)} placeholder="English, Spanish" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-[#f8fafc]" />
      </label>
      <fieldset>
        <legend className="text-sm text-[#c5ced6]">Featured listings</legend>
        <div className="mt-2 grid gap-2">
          {listings.length === 0 ? <p className="text-sm text-[#94a3b8]">Post a listing to feature it here.</p> : null}
          {listings.map((listing) => {
            const on = featured.includes(listing.id);
            return (
              <label key={listing.id} className="flex items-center gap-2 text-sm text-[#f8fafc]">
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => setFeatured((current) => (on ? current.filter((id) => id !== listing.id) : [...current, listing.id].slice(0, 8)))}
                />
                {listing.title}
              </label>
            );
          })}
        </div>
      </fieldset>
      {error ? <p className="text-sm text-[#fb7185]">{error}</p> : null}
      <button type="submit" className="h-11 rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">
        {saved ? "Saved ✓" : "Save storefront"}
      </button>
    </form>
  );
}

function PhotoField({ label, url, onFile }: { label: string; url?: string | null; onFile: (file: File | undefined) => void }) {
  return (
    <label className="block rounded-xl bg-[rgba(255,255,255,0.06)] p-3 text-sm text-[#c5ced6]">
      {label}
      {url ? <img src={url} alt="" className="mt-2 h-24 w-full rounded-lg object-cover" /> : <span className="mt-2 block h-24 rounded-lg bg-[#0b0d14]" />}
      <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full text-xs" onChange={(event) => onFile(event.target.files?.[0])} />
    </label>
  );
}
