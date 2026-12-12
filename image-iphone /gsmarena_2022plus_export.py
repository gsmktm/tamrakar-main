#!/usr/bin/env python3
"""
GSMArena 2022+ Excel Export Helper

Use this with your own Apify account/token, or with an existing Apify dataset ID.
It reads scraper output, keeps devices with parsed year >= --min-year, and writes
an Excel file with Normalized, Raw_Data, and Run_Info sheets.

Install:
    pip install apify-client pandas openpyxl python-dotenv

Examples:
    export APIFY_TOKEN='YOUR_TOKEN_HERE'
    python gsmarena_2022plus_export.py --run-actor --limit 2802 --min-year 2022

    python gsmarena_2022plus_export.py --dataset-id YOUR_DATASET_ID --min-year 2022

    python gsmarena_2022plus_export.py --run-actor --run-input-json '{"maxItems": 2802}'
"""

from __future__ import annotations

import argparse
import json
import os
import re
from datetime import datetime, timezone
from typing import Any, Dict, Iterable, List, Optional

import pandas as pd
from apify_client import ApifyClient

DEFAULT_ACTOR_ID = "fetchcraftlabs/gsmarena-phones-scraper"
DEFAULT_START_URL = "https://www.gsmarena.com/results.php3?nYearMin=2022"

NORMALIZED_COLUMNS = [
    "brand", "model_name", "model_slug", "model_id", "status", "announced", "released", "release_year",
    "body_dimensions", "weight", "build", "sim",
    "display_type", "display_size", "display_resolution", "display_protection",
    "os", "chipset", "cpu", "gpu",
    "card_slot", "internal_storage", "ram", "main_camera", "selfie_camera",
    "loudspeaker", "audio_jack", "wlan", "bluetooth", "positioning", "nfc", "radio", "usb",
    "sensors", "battery_type", "charging", "colors", "models", "sar", "sar_eu", "price",
    "tests_display", "tests_camera", "tests_loudspeaker", "tests_battery_life",
    "image_url", "image_gallery_url", "source_url", "scraped_at", "raw_specs_json",
]

ALIASES = {
    "brand": ["brand", "maker", "manufacturer"],
    "model_name": ["model_name", "model", "name", "title", "device_name", "devicename"],
    "model_slug": ["model_slug", "slug", "id", "device_id", "deviceid"],
    "model_id": ["model_id", "phone_id", "phoneid", "gsmarena_id"],
    "status": ["status", "launch_status", "launch.status"],
    "announced": ["announced", "launch_announced", "launch.announced"],
    "released": ["released", "release_date", "launch_released", "launch.released"],
    "body_dimensions": ["body_dimensions", "dimensions", "body.dimensions"],
    "weight": ["weight", "body_weight", "body.weight"],
    "build": ["build", "body_build", "body.build"],
    "sim": ["sim", "body_sim", "body.sim"],
    "display_type": ["display_type", "display.type", "displaytype"],
    "display_size": ["display_size", "display.size", "screensize", "screen_size"],
    "display_resolution": ["display_resolution", "display.resolution", "resolution"],
    "display_protection": ["display_protection", "display.protection", "protection"],
    "os": ["os", "platform_os", "platform.os"],
    "chipset": ["chipset", "platform_chipset", "platform.chipset", "processor"],
    "cpu": ["cpu", "platform_cpu", "platform.cpu"],
    "gpu": ["gpu", "platform_gpu", "platform.gpu"],
    "card_slot": ["card_slot", "memory_card_slot", "memory.card_slot"],
    "internal_storage": ["internal_storage", "internal", "memory_internal", "memory.internal", "storage"],
    "ram": ["ram", "memory_ram"],
    "main_camera": ["main_camera", "maincamera", "camera_main", "main_camera_single", "camera.main"],
    "selfie_camera": ["selfie_camera", "selfiecamera", "camera_selfie", "selfie", "camera.selfie"],
    "loudspeaker": ["loudspeaker", "sound_loudspeaker", "sound.loudspeaker"],
    "audio_jack": ["audio_jack", "35mm_jack", "jack", "sound.3_5mm_jack"],
    "wlan": ["wlan", "comms_wlan", "comms.wlan"],
    "bluetooth": ["bluetooth", "comms_bluetooth", "comms.bluetooth"],
    "positioning": ["positioning", "gps", "comms_positioning", "comms.gps"],
    "nfc": ["nfc", "comms_nfc", "comms.nfc"],
    "radio": ["radio", "comms_radio", "comms.radio"],
    "usb": ["usb", "comms_usb", "comms.usb"],
    "sensors": ["sensors", "features_sensors", "features.sensors"],
    "battery_type": ["battery_type", "battery", "battery.type"],
    "charging": ["charging", "battery_charging", "battery.charging"],
    "colors": ["colors", "misc_colors", "misc.colors"],
    "models": ["models", "misc_models", "misc.models"],
    "sar": ["sar", "misc_sar", "misc.sar"],
    "sar_eu": ["sar_eu", "misc_sar_eu", "misc.sar_eu"],
    "price": ["price", "misc_price", "misc.price"],
    "tests_display": ["tests_display", "tests.display"],
    "tests_camera": ["tests_camera", "tests.camera"],
    "tests_loudspeaker": ["tests_loudspeaker", "tests.loudspeaker"],
    "tests_battery_life": ["tests_battery_life", "tests.battery_life", "battery_life"],
    "image_url": ["image_url", "image", "img", "thumbnail", "photo", "picture"],
    "image_gallery_url": ["image_gallery_url", "gallery", "gallery_url"],
    "source_url": ["source_url", "url", "page_url", "pageurl", "link"],
}


def flatten(obj: Any, prefix: str = "") -> Dict[str, Any]:
    """Flatten nested dict/list data into a single dictionary."""
    out: Dict[str, Any] = {}
    if isinstance(obj, dict):
        for k, v in obj.items():
            key = f"{prefix}.{k}" if prefix else str(k)
            out.update(flatten(v, key))
    elif isinstance(obj, list):
        # Keep small lists readable; flatten deep lists as JSON text.
        if all(not isinstance(x, (dict, list)) for x in obj):
            out[prefix] = ", ".join(str(x) for x in obj if x is not None)
        else:
            out[prefix] = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    else:
        out[prefix] = obj
    return out


def key_norm(key: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", key.lower()).strip("_")


def value_to_text(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, (dict, list)):
        return json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    return str(value).strip()


def find_by_alias(flat: Dict[str, Any], clean_key: str) -> str:
    norm_map = {key_norm(k): v for k, v in flat.items()}
    aliases = ALIASES.get(clean_key, [clean_key])
    for alias in aliases:
        candidates = [key_norm(alias), key_norm(alias.replace(".", "_"))]
        for candidate in candidates:
            if candidate in norm_map and value_to_text(norm_map[candidate]):
                return value_to_text(norm_map[candidate])
    # fallback: endswith match
    for alias in aliases:
        alias_n = key_norm(alias)
        for k, v in norm_map.items():
            if k.endswith(alias_n) and value_to_text(v):
                return value_to_text(v)
    return ""


def find_first_url(flat: Dict[str, Any], image: bool = False) -> str:
    url_re = re.compile(r"https?://[^\s'\"<>]+", re.I)
    image_ext = (".jpg", ".jpeg", ".png", ".webp", ".gif")
    for _, value in flat.items():
        text = value_to_text(value)
        for match in url_re.findall(text):
            clean = match.rstrip(",);]")
            if image:
                if clean.lower().split("?")[0].endswith(image_ext):
                    return clean
            elif "gsmarena" in clean.lower():
                return clean
    return ""


def parse_year(*texts: str) -> Optional[int]:
    combined = " ".join(t for t in texts if t)
    years = [int(y) for y in re.findall(r"\b(20\d{2}|19\d{2})\b", combined)]
    if not years:
        return None
    return max(years)


def normalize_item(item: Dict[str, Any], min_year: int) -> Optional[Dict[str, Any]]:
    flat = flatten(item)
    row = {col: find_by_alias(flat, col) for col in NORMALIZED_COLUMNS}

    if not row["image_url"]:
        row["image_url"] = find_first_url(flat, image=True)
    if not row["source_url"]:
        row["source_url"] = find_first_url(flat, image=False)

    # Parse year from known date/status fields first; fallback to all raw values.
    year = parse_year(row.get("release_year", ""), row.get("released", ""), row.get("announced", ""), row.get("status", ""))
    if year is None:
        year = parse_year(" ".join(value_to_text(v) for v in flat.values()))
    if year is None or year < min_year:
        return None
    row["release_year"] = year
    row["scraped_at"] = datetime.now(timezone.utc).isoformat()
    row["raw_specs_json"] = json.dumps(item, ensure_ascii=False, separators=(",", ":"))
    return row


def iter_dataset_items(client: ApifyClient, dataset_id: str, limit: Optional[int] = None) -> Iterable[Dict[str, Any]]:
    count = 0
    for item in client.dataset(dataset_id).iterate_items():
        yield item
        count += 1
        if limit and count >= limit:
            break


def main() -> None:
    parser = argparse.ArgumentParser(description="Export GSMArena 2022+ phone specs to Excel from Apify results.")
    parser.add_argument("--token", default=os.getenv("APIFY_TOKEN"), help="Apify token. Default: APIFY_TOKEN env var.")
    parser.add_argument("--actor-id", default=DEFAULT_ACTOR_ID, help="Apify Actor ID to run.")
    parser.add_argument("--run-actor", action="store_true", help="Run the actor before exporting.")
    parser.add_argument("--run-input-json", default="{}", help="Raw JSON input to pass to actor. Default: {}")
    parser.add_argument("--dataset-id", default=os.getenv("APIFY_DATASET_ID"), help="Use an existing Apify dataset ID instead of running actor.")
    parser.add_argument("--min-year", type=int, default=2022, help="Minimum release/announced year to keep.")
    parser.add_argument("--limit", type=int, default=2802, help="Max normalized rows to export after filtering. Use 0 for no limit.")
    parser.add_argument("--raw-limit", type=int, default=0, help="Optional max raw dataset items to scan. 0 = no limit.")
    parser.add_argument("--output", default="gsmarena_2022plus_full_export.xlsx", help="Output Excel filename.")
    args = parser.parse_args()

    if not args.token:
        raise SystemExit("Missing Apify token. Set APIFY_TOKEN or pass --token.")

    client = ApifyClient(args.token)
    dataset_id = args.dataset_id
    run_info: Dict[str, Any] = {
        "requested_url": DEFAULT_START_URL,
        "actor_id": args.actor_id,
        "min_year": args.min_year,
        "limit": args.limit,
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
    }

    if args.run_actor:
        try:
            run_input = json.loads(args.run_input_json)
        except json.JSONDecodeError as exc:
            raise SystemExit(f"Invalid --run-input-json: {exc}") from exc
        run = client.actor(args.actor_id).call(run_input=run_input)
        dataset_id = run["defaultDatasetId"]
        run_info["run_id"] = run.get("id")
        run_info["dataset_id"] = dataset_id
    elif not dataset_id:
        raise SystemExit("Pass --run-actor or provide --dataset-id / APIFY_DATASET_ID.")
    else:
        run_info["dataset_id"] = dataset_id

    raw_rows: List[Dict[str, Any]] = []
    normalized_rows: List[Dict[str, Any]] = []
    scan_limit = args.raw_limit or None
    export_limit = args.limit or None

    for item in iter_dataset_items(client, dataset_id, limit=scan_limit):
        raw_rows.append(item)
        normalized = normalize_item(item, min_year=args.min_year)
        if normalized:
            normalized_rows.append(normalized)
            if export_limit and len(normalized_rows) >= export_limit:
                break

    raw_df = pd.json_normalize(raw_rows, sep=".") if raw_rows else pd.DataFrame()
    norm_df = pd.DataFrame(normalized_rows, columns=NORMALIZED_COLUMNS)
    info_df = pd.DataFrame([run_info])

    with pd.ExcelWriter(args.output, engine="openpyxl") as writer:
        norm_df.to_excel(writer, index=False, sheet_name="Phone_Data")
        raw_df.to_excel(writer, index=False, sheet_name="Raw_Data")
        info_df.to_excel(writer, index=False, sheet_name="Run_Info")

    print(f"Saved: {args.output}")
    print(f"Normalized rows: {len(norm_df)}")
    print(f"Raw rows scanned: {len(raw_df)}")


if __name__ == "__main__":
    main()
