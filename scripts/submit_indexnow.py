#!/usr/bin/env python3
"""
Отправка всех URL из собранного dist/sitemap-0.xml в Яндекс через протокол IndexNow.

Как включить после покупки домена:
1. Придумай случайный ключ (32 латинских символа/цифры), например: a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4
2. Создай файл public/<КЛЮЧ>.txt с этим же ключом внутри.
3. Передай переменные окружения:
   INDEXNOW_HOST=autoutil2027.ru
   INDEXNOW_KEY=a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4
4. Запусти: python scripts/submit_indexnow.py
   Проверка без отправки: python scripts/submit_indexnow.py --dry-run
"""

from __future__ import annotations

import json
import os
import sys
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITEMAP = ROOT / "dist" / "sitemap-0.xml"
ENDPOINT = "https://yandex.com/indexnow"


def load_urls() -> list[str]:
    if not SITEMAP.exists():
        raise FileNotFoundError(f"Сначала собери сайт (npm run build): не найден {SITEMAP}")
    tree = ET.parse(SITEMAP)
    root = tree.getroot()
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    return [loc.text.strip() for loc in root.findall(".//sm:loc", ns) if loc.text]


def main() -> int:
    dry_run = "--dry-run" in sys.argv
    urls = load_urls()
    print(f"[INFO] Найдено URL в sitemap: {len(urls)}")

    host = os.environ.get("INDEXNOW_HOST", "").strip()
    key = os.environ.get("INDEXNOW_KEY", "").strip()

    if dry_run or not host or not key:
        print("[DRY-RUN] Отправка пропущена (укажи INDEXNOW_HOST и INDEXNOW_KEY после покупки домена).")
        for sample in urls[:5]:
            print(f"  - {sample}")
        if len(urls) > 5:
            print(f"  ... и ещё {len(urls) - 5} страниц")
        return 0

    payload = {
        "host": host,
        "key": key,
        "keyLocation": f"https://{host}/{key}.txt",
        "urlList": urls,
    }
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        ENDPOINT,
        data=data,
        headers={"Content-Type": "application/json; charset=utf-8"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        print(f"[OK] Яндекс IndexNow ответил HTTP {resp.status} для {len(urls)} URL.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
