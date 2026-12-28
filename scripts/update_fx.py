#!/usr/bin/env python3
"""K-Shop Pass — daily reference exchange rates (free, no key, no account).

Reads https://open.er-api.com/v6/latest/KRW (ExchangeRate-API open access),
and writes two files with the same numbers:

  · assets/data/fx.json     — fetched by the site at load (browser)
  · assets/js/app.js        — the built-in FX_BUILTIN block between
                              /* FX-BUILTIN-START */ and /* FX-BUILTIN-END */,
                              used offline or when the fetch fails

Rates are stored as KRW per 1 unit of currency, rounded to 2 decimals.
Nothing is written unless the API answered with a valid result.

Run locally:   python3 scripts/update_fx.py
Workflow:      .github/workflows/update-fx.yml (daily + manual dispatch)
"""
import argparse
import datetime as dt
import email.utils
import json
import pathlib
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
FX_JSON = ROOT / "assets" / "data" / "fx.json"
APP_JS = ROOT / "assets" / "js" / "app.js"
API_URL = "https://open.er-api.com/v6/latest/KRW"
CURRENCIES = ["USD", "JPY", "CNY", "TWD", "HKD"]
START = "/* FX-BUILTIN-START */"
END = "/* FX-BUILTIN-END */"


def fetch(url, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": "kshop-pass-fx/1.0 (+static site rate refresh)"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        if r.status != 200:
            raise SystemExit(f"API returned HTTP {r.status}")
        return json.loads(r.read().decode("utf-8"))


def build(data, url=API_URL, today=None):
    if data.get("result") != "success" or data.get("base_code") != "KRW":
        raise SystemExit("API response is not a successful KRW table")
    raw = data.get("rates") or {}
    rates = {}
    for cur in CURRENCIES:
        v = raw.get(cur)
        if not isinstance(v, (int, float)) or v <= 0:
            raise SystemExit(f"API response has no valid rate for {cur}")
        rates[cur] = round(1.0 / v, 2)
    stamp = data.get("time_last_update_utc") or ""
    try:
        date = email.utils.parsedate_to_datetime(stamp).astimezone(dt.timezone.utc).date().isoformat()
    except (TypeError, ValueError):
        date = (today or dt.datetime.now(dt.timezone.utc).date()).isoformat()
    return {
        "base": "KRW",
        "date": date,
        "updated_utc": stamp or None,
        "source": "https://open.er-api.com/v6/latest/KRW",
        "provider": "ExchangeRate-API open access",
        "unit": "KRW per 1 unit of currency",
        "rates": rates,
    }


def js_block(fx):
    rates = ", ".join(f"{k}: {fx['rates'][k]}" for k in CURRENCIES)
    return (f"  {START}\n"
            f"  var FX_BUILTIN = {{ date: '{fx['date']}', source: '{fx['source']}', rates: {{ {rates} }} }};\n"
            f"  {END}")


def main():
    ap = argparse.ArgumentParser(description="Refresh fx.json and the app.js FX fallback")
    ap.add_argument("--api-url", default=API_URL)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    fx = build(fetch(args.api_url), args.api_url)
    fx_text = json.dumps(fx, ensure_ascii=False, indent=2) + "\n"

    app_src = APP_JS.read_text(encoding="utf-8")
    if START not in app_src or END not in app_src:
        raise SystemExit("FX_BUILTIN markers not found in assets/js/app.js")
    head, rest = app_src.split(START, 1)
    _, tail = rest.split(END, 1)
    new_app = head + js_block(fx).lstrip() + tail

    changed = []
    if not FX_JSON.exists() or FX_JSON.read_text(encoding="utf-8") != fx_text:
        changed.append("assets/data/fx.json")
    if app_src != new_app:
        changed.append("assets/js/app.js")

    print(f"date={fx['date']} rates={fx['rates']} changed={changed or 'none'}")
    if args.dry_run:
        return 0

    FX_JSON.parent.mkdir(parents=True, exist_ok=True)
    if "assets/data/fx.json" in changed:
        FX_JSON.write_text(fx_text, encoding="utf-8")
    if "assets/js/app.js" in changed:
        APP_JS.write_text(new_app, encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
