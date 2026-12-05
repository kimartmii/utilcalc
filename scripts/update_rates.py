#!/usr/bin/env python3
"""
Ежедневное обновление официальных курсов ЦБ РФ (EUR, USD, CNY, JPY, KRW)
для статической пересборки калькулятора АвтоУтиль.

Источники (в порядке приоритета):
1. Официальный XML ЦБ РФ: https://www.cbr.ru/scripts/XML_daily.asp
2. Публичное JSON-зеркало ЦБ РФ: https://www.cbr-xml-daily.ru/daily_json.js

Запуск вручную: python scripts/update_rates.py
По крону на VPS: 15 9 * * * cd /var/www/autoutil && python3 scripts/update_rates.py && npm run build
"""

from __future__ import annotations

import json
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime
from pathlib import Path

CBR_XML_URL = "https://www.cbr.ru/scripts/XML_daily.asp"
CBR_JSON_MIRROR = "https://www.cbr-xml-daily.ru/daily_json.js"
NEEDED = ("EUR", "USD", "CNY", "JPY", "KRW")
OUT_PATH = Path(__file__).resolve().parent.parent / "src" / "data" / "rates.json"
HEADERS = {"User-Agent": "AutoUtilCalcBot/1.0"}


def fetch_from_cbr_xml() -> dict:
    req = urllib.request.Request(CBR_XML_URL, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=12) as resp:
        raw = resp.read()

    root = ET.fromstring(raw)
    cbr_date = root.attrib.get("Date", datetime.now().strftime("%d.%m.%Y"))
    rates: dict[str, float] = {"RUB": 1.0}
    for valute in root.findall("Valute"):
        code = (valute.findtext("CharCode") or "").strip().upper()
        if code not in NEEDED:
            continue
        nominal = float((valute.findtext("Nominal") or "1").replace(",", "."))
        value = float((valute.findtext("Value") or "0").replace(",", "."))
        if nominal > 0 and value > 0:
            rates[code] = round(value / nominal, 6)

    missing = [c for c in NEEDED if c not in rates]
    if missing:
        raise RuntimeError(f"В XML ЦБ отсутствуют валюты: {', '.join(missing)}")

    return {
        "source": "ЦБ РФ (cbr.ru)",
        "cbrDate": cbr_date,
        "updatedAt": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "rates": rates,
    }


def fetch_from_cbr_mirror() -> dict:
    req = urllib.request.Request(CBR_JSON_MIRROR, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=12) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    raw_date = data.get("Date", "")[:10]
    try:
        cbr_date = datetime.strptime(raw_date, "%Y-%m-%d").strftime("%d.%m.%Y")
    except ValueError:
        cbr_date = datetime.now().strftime("%d.%m.%Y")

    valutes = data.get("Valute", {})
    rates: dict[str, float] = {"RUB": 1.0}
    for code in NEEDED:
        item = valutes.get(code)
        if not item:
            continue
        nominal = float(item.get("Nominal", 1))
        value = float(item.get("Value", 0))
        if nominal > 0 and value > 0:
            rates[code] = round(value / nominal, 6)

    missing = [c for c in NEEDED if c not in rates]
    if missing:
        raise RuntimeError(f"В JSON ЦБ отсутствуют валюты: {', '.join(missing)}")

    return {
        "source": "ЦБ РФ (cbr-xml-daily.ru)",
        "cbrDate": cbr_date,
        "updatedAt": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "rates": rates,
    }


def main() -> int:
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    errors: list[str] = []
    for label, fetcher in (("cbr.ru", fetch_from_cbr_xml), ("cbr-xml-daily.ru", fetch_from_cbr_mirror)):
        try:
            payload = fetcher()
            OUT_PATH.write_text(
                json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )
            print(
                f"[OK] Курсы ЦБ обновлены через {label} ({payload['cbrDate']}): "
                + ", ".join(f"{k}={v}" for k, v in payload["rates"].items() if k != "RUB")
            )
            return 0
        except Exception as exc:
            errors.append(f"{label}: {exc}")

    print("[WARN] Не удалось обновить курсы ЦБ:\n  " + "\n  ".join(errors), file=sys.stderr)
    if OUT_PATH.exists():
        print("[INFO] Оставлены предыдущие сохранённые курсы.", file=sys.stderr)
        return 0
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
