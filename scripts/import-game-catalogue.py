"""Turn an Overgear research dump into data/catalogues/<site-slug>.json.

Usage:
  python3 scripts/import-game-catalogue.py /path/to/extracted/<research-slug> <site-slug> "Display name"

The dump directory must contain <research-slug>-catalog.json and images/.
Images are written to public/art/<site-slug>/*.webp. List prices are USD.
Sale percentages are ignored.
"""

import json
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]

WOW_VERSIONS = [
    {"slug": "world-of-warcraft", "label": "Retail"},
    {"slug": "wow-mists-of-pandaria", "label": "Mists"},
    {"slug": "wow-tbc-anniversary", "label": "TBC"},
    {"slug": "wow-classic-fresh", "label": "Classic Fresh"},
    {"slug": "wow-classic-era", "label": "Era"},
    {"slug": "wow-classic-hardcore", "label": "Hardcore"},
    {"slug": "season-of-discovery", "label": "Season of Discovery"},
]


def clean(text):
    text = re.sub(r"<[^>]+>", " ", text or "")
    return re.sub(r"\s+", " ", text.replace("\xa0", " ")).strip()


def price_of(choice):
    price = choice.get("price")
    if not isinstance(price, dict):
        if choice.get("default"):
            return None, "included"
        return None, "quote" if clean(choice.get("label") or "") else "included"
    usd = price.get("usd")
    if price.get("op") == "percentage":
        return usd, "percent"
    if usd is None:
        return None, "quote"
    return usd, "add"


def option_groups(service):
    groups = []
    seen = set()
    notes = []
    from_usd = (service.get("price_from") or {}).get("USD")
    for index, opt in enumerate(service.get("options") or []):
        kind_raw = opt.get("type")
        label = clean(opt.get("label") or opt.get("group") or "Option")
        if kind_raw == "text":
            note = clean(opt.get("label"))
            if note and note not in notes:
                notes.append(note)
            continue
        if kind_raw == "rangeV2":
            rng = opt.get("range") or {}
            if rng.get("sliderStart") is not None and rng.get("sliderEnd") is not None:
                notes.append(f"{label}: {rng['sliderStart']}–{rng['sliderEnd']}")
            continue
        choices = []
        for ci, choice in enumerate(opt.get("choices") or []):
            clabel = clean(choice.get("label"))
            if clabel in {"", "false"}:
                continue
            if clabel == "true":
                clabel = label
            amount, mode = price_of(choice)
            eta = choice.get("eta") or {}
            choices.append({
                "id": f"{index}-{ci}",
                "label": clabel[:80],
                "priceUsd": amount,
                "mode": mode,
                "etaHours": eta.get("value") if isinstance(eta, dict) else None,
            })
        if not choices:
            continue
        kind = "multi" if kind_raw == "checkbox" else "single"
        sig = (kind, label, tuple((c["label"], c["priceUsd"], c["mode"]) for c in choices))
        if sig in seen:
            continue
        seen.add(sig)
        if kind == "single" and from_usd is not None and any(
            c["priceUsd"] is not None and abs(c["priceUsd"] - from_usd) < 0.02 for c in choices
        ):
            for choice in choices:
                if choice["mode"] == "add":
                    choice["mode"] = "package"
        groups.append({"id": f"g{index}", "label": label[:80], "kind": kind, "choices": choices})
    return groups, notes[:4]


def bullets(service):
    facts = [clean(item) for item in service.get("facts_short") or [] if clean(item)]
    ours = service.get("what_you_get_ours") or []
    if isinstance(ours, str):
        ours = [ours]
    for point in ours:
        point = clean(point)
        if point and point not in facts:
            facts.append(point)
        if len(facts) >= 3:
            break
    return (facts or [clean(service.get("description_ours") or service["name"])])[:3]


def what_you_get(service):
    points = []
    ours = service.get("what_you_get_ours") or []
    if isinstance(ours, str):
        ours = [ours]
    for point in ours:
        point = clean(point)
        if point:
            points.append(point)
    for block in service.get("usps") or []:
        for point in block.get("points") or []:
            point = clean(point)
            if point and point not in points:
                points.append(point)
    return (points or bullets(service))[:6]


def raid_pattern(schedules, slug):
    info = (schedules or {}).get(slug)
    if not info:
        return None
    pattern = []
    seen = set()
    calendars = info.get("calendars_loaded") or []
    # Some dumps nest events per calendar; others use regions like the retail sample.
    regions = info.get("regions") or {}
    for region, region_info in regions.items():
        for event in region_info.get("events") or []:
            stamp = event.get("start_utc") or ""
            if len(stamp) < 16:
                continue
            hour, minute = int(stamp[11:13]), int(stamp[14:16])
            key = (region, hour, minute)
            if key in seen:
                continue
            seen.add(key)
            pattern.append({"label": region, "hour": hour, "minute": minute})
    for calendar in calendars:
        for event in calendar.get("events") or []:
            stamp = event.get("start_utc") or ""
            if len(stamp) < 16:
                continue
            hour, minute = int(stamp[11:13]), int(stamp[14:16])
            label = calendar.get("region") or "Raid"
            key = (label, hour, minute)
            if key in seen:
                continue
            seen.add(key)
            pattern.append({"label": label, "hour": hour, "minute": minute})
    return {"days": 7, "spots": 8, "pattern": pattern, "eventsCaptured": len(pattern)}


def convert_images(src_dir, dest_dir):
    dest_dir.mkdir(parents=True, exist_ok=True)
    written = {}
    for path in sorted(src_dir.glob("*")):
        if path.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
            continue
        image = Image.open(path).convert("RGB")
        width, height = image.size
        if width > 1200:
            image = image.resize((1200, max(1, round(height * 1200 / width))), Image.Resampling.LANCZOS)
        target = dest_dir / f"{path.stem}.webp"
        image.save(target, "WEBP", quality=76, method=4)
        written[path.name] = target.name
    return written


def build(source_dir: Path, site_slug: str, display_name: str):
    research = source_dir.name
    catalog_path = source_dir / f"{research}-catalog.json"
    data = json.load(open(catalog_path))
    game = data["game"]
    image_map = data.get("image_map") or {}
    written = convert_images(source_dir / "images", ROOT / "public" / "art" / site_slug)
    schedules = game.get("raid_schedules") or {}
    if not isinstance(schedules, dict):
        schedules = {}

    services = {}
    slug_counts = {}
    issues = []
    for service in game["services"]:
        slug = service["slug"]
        slug_counts[slug] = slug_counts.get(slug, 0) + 1
        if slug_counts[slug] > 1:
            renamed = f"{slug}-{slug_counts[slug]}"
            issues.append(f"Duplicate slug {slug} kept as {renamed}.")
            slug = renamed
        image_info = service.get("image") or {}
        filename = str(image_info.get("path") or "").split("/")[-1]
        mapped = image_map.get(filename)
        webp_name = written.get(mapped) if mapped else None
        if webp_name:
            image = f"/art/{site_slug}/{webp_name}"
        else:
            issues.append(f"{slug}: no image for {filename or 'missing path'}.")
            image = f"/art/{site_slug}/{next(iter(written.values()))}" if written else "/art/world-of-warcraft/raids.webp"
        groups, notes = option_groups(service)
        price = (service.get("price_from") or {}).get("USD")
        priced_choice = any(
            choice.get("priceUsd") not in (None, 0) for group in groups for choice in group["choices"]
        )
        # A zero with no priced option is an empty scrape, not a free service.
        # Real per-unit prices such as $0.50 stay as listed.
        if price == 0 and not priced_choice:
            issues.append(f"{slug}: list price is $0 with no priced options, so the card asks for a quote.")
            price = None
        badge = service.get("badge")
        if badge and re.search(r"black friday|sale|%", badge, re.I):
            badge = None
        eta = service.get("eta_hours")
        schedule = raid_pattern(schedules, service["slug"]) if service.get("has_raid_schedule") or service["slug"] in schedules else None
        if schedule and schedule.get("eventsCaptured") == 0:
            issues.append(f"{service['slug']}: raid schedule has no events, so no schedule is shown.")
            schedule = None
        services[slug] = {
            "slug": slug,
            "name": clean(service["name"]),
            "badge": badge,
            "popular": any(p.rstrip("/").endswith("/popular") or p.rstrip("/").endswith("/overgear-packages") for p in service.get("listed_in") or []),
            "liveSchedule": bool(schedule),
            "todo": False,
            "image": image,
            "bullets": bullets(service),
            "summary": clean(service.get("description_ours") or service["name"]),
            "pills": [item for item in [service.get("section"), badge, "Live schedule" if schedule else None] if item],
            "whatYouGet": what_you_get(service),
            "howItWorks": [
                "Choose the options and a time if this service has a schedule.",
                "Add it to the cart. The total uses the list price, not a sale price.",
                "The run happens at the slot you booked, or at a custom time if you message us.",
            ],
            "requirements": ["A character that can use this service", "The selected options confirmed before the run"],
            "estimate": f"About {eta:g} hours" if isinstance(eta, (int, float)) else "Confirmed before the run",
            "regions": ["US", "EU", "Oceania"],
            "methods": [
                {"id": "piloted", "label": "Piloted", "detail": "A player runs the character."},
                {"id": "self-play", "label": "Self-play", "detail": "You play along."},
            ],
            "variants": [],
            "lootOptions": [],
            "addons": [],
            "optionGroups": groups,
            "notes": notes,
            "priceFromUsd": price,
            "schedule": schedule,
            "faq": [{"q": "Is a sale price applied?", "a": "No. The price shown is the list price."}],
            "listedIn": [p.replace(f"/games/{game['slug']}", "").strip("/") or "home" for p in service.get("listed_in") or []],
        }
        for group in groups:
            if "loot" in group["label"].lower() and not services[slug]["lootOptions"]:
                services[slug]["lootOptions"] = [
                    {
                        "id": choice["id"],
                        "label": choice["label"],
                        "detail": "List price option.",
                        "priceUsd": 0 if choice["mode"] == "included" else choice["priceUsd"],
                        "included": choice["mode"] == "included",
                        "quote": choice["mode"] == "quote",
                    }
                    for choice in group["choices"]
                ]
            if group["kind"] == "multi":
                for choice in group["choices"]:
                    if choice["priceUsd"]:
                        services[slug]["addons"].append({"id": choice["id"], "label": choice["label"], "priceUsd": choice["priceUsd"]})

    categories = []
    count_notes = []
    cat_paths = []
    for cat in game.get("categories") or []:
        path = cat["url"].replace("https://overgear.com", "")
        key = path.replace(f"/games/{game['slug']}", "").strip("/") or "home"
        cat_paths.append((key, cat))
    if cat_paths:
        used = set()
        for key, cat in cat_paths:
            members = [svc for sid, svc in services.items() if key in svc["listedIn"]]
            expected = cat.get("count")
            if expected is not None and expected != len(members):
                count_notes.append(f"{clean(cat['title'])}: source count {expected}, imported {len(members)}.")
            if not members:
                count_notes.append(f"{clean(cat['title'])}: no services, skipped.")
                continue
            for svc in members:
                used.add(svc["slug"])
            base = re.sub(r"[^a-z0-9]+", "-", key.lower()).strip("-") or "services"
            taken = {item["slug"] for item in categories}
            slug = base
            suffix = 2
            while slug in taken:
                slug = f"{base}-{suffix}"
                suffix += 1
            categories.append({
                "slug": slug,
                "name": clean(cat["title"]),
                "blurb": f"{len(members)} services",
                "image": members[0]["image"],
                "services": [{k: v for k, v in svc.items() if k != "listedIn"} for svc in members],
            })
        leftovers = [svc for sid, svc in services.items() if sid not in used]
        if leftovers:
            count_notes.append(f"{len(leftovers)} services were not in any category and were placed in More.")
            more_slug = "more"
            taken = {item["slug"] for item in categories}
            suffix = 2
            while more_slug in taken:
                more_slug = f"more-{suffix}"
                suffix += 1
            categories.append({
                "slug": more_slug,
                "name": "More",
                "blurb": f"{len(leftovers)} services",
                "image": leftovers[0]["image"],
                "services": [{k: v for k, v in svc.items() if k != "listedIn"} for svc in leftovers],
            })
    else:
        buckets = {}
        for svc in services.values():
            section = next((pill for pill in svc["pills"] if pill not in {svc.get("badge"), "Live schedule"}), None) or "Services"
            buckets.setdefault(section, []).append(svc)
        count_notes.append("No category list in the file. Categories were taken from each service's section.")
        for name, members in buckets.items():
            slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "services"
            categories.append({
                "slug": slug,
                "name": name,
                "blurb": f"{len(members)} services",
                "image": members[0]["image"],
                "services": [{k: v for k, v in svc.items() if k != "listedIn"} for svc in members],
            })

    versions = WOW_VERSIONS if site_slug in {item["slug"] for item in WOW_VERSIONS} else [{"slug": site_slug, "label": display_name}]
    catalogue = {
        "slug": site_slug,
        "name": display_name,
        "intro": f"{display_name}. Prices shown are list prices.",
        "trust": "Hand-played · You choose the slot · List price, with no sale applied",
        "versions": versions,
        "info": [
            {"title": "List price", "body": "Where a sale was running, only the list price is shown."},
            {"title": "Schedule", "body": "Services with a published run pattern show those times over the next 7 days, in your time zone."},
        ],
        "faq": [{"q": "Do sale prices apply?", "a": "No. Discounts are not applied. You see the list price."}],
        "categories": categories,
    }
    dest = ROOT / "data" / "catalogues" / f"{site_slug}.json"
    dest.write_text(json.dumps(catalogue, ensure_ascii=False))
    print(json.dumps({
        "site": site_slug,
        "services": len(services),
        "categories": len(categories),
        "cards": sum(len(c["services"]) for c in categories),
        "images": len(list((ROOT / "public" / "art" / site_slug).glob("*.webp"))),
        "scheduled": sum(1 for svc in services.values() if svc.get("schedule")),
        "issues": count_notes + issues,
    }, indent=2))


def refresh_images(source_dir: Path, site_slug: str):
    """Replace service and category images from a newer dump. Services stay as they are."""
    research = source_dir.name
    data = json.load(open(source_dir / f"{research}-catalog.json"))
    image_map = data.get("image_map") or {}
    written = convert_images(source_dir / "images", ROOT / "public" / "art" / site_slug)
    slug_counts = {}
    mapping = {}
    missing = []
    for service in data["game"]["services"]:
        slug = service["slug"]
        slug_counts[slug] = slug_counts.get(slug, 0) + 1
        if slug_counts[slug] > 1:
            slug = f"{slug}-{slug_counts[slug]}"
        filename = str((service.get("image") or {}).get("path") or "").split("/")[-1]
        mapped = image_map.get(filename)
        webp_name = written.get(mapped) if mapped else None
        if webp_name:
            mapping[slug] = f"/art/{site_slug}/{webp_name}"
        else:
            missing.append(slug)
    dest = ROOT / "data" / "catalogues" / f"{site_slug}.json"
    catalogue = json.load(open(dest))
    updated = 0
    unmatched = []
    for category in catalogue["categories"]:
        for service in category["services"]:
            image = mapping.get(service["slug"])
            if image:
                service["image"] = image
                updated += 1
            else:
                unmatched.append(service["slug"])
        if category["services"]:
            category["image"] = category["services"][0]["image"]
    dest.write_text(json.dumps(catalogue, ensure_ascii=False))
    print(json.dumps({
        "site": site_slug,
        "images": len(written),
        "mapped": len(mapping),
        "serviceImagesUpdated": updated,
        "dumpMissing": missing,
        "catalogueUnmatched": unmatched,
    }, indent=2))


if __name__ == "__main__":
    if sys.argv[1] == "--images":
        refresh_images(Path(sys.argv[2]), sys.argv[3])
    else:
        build(Path(sys.argv[1]), sys.argv[2], sys.argv[3])
