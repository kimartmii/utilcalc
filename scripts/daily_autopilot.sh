#!/usr/bin/env bash
# Ежедневный автопилот на российском VPS (Ubuntu/Debian).
# Добавь в crontab (`crontab -e`):
# 15 9 * * * /var/www/autoutil/scripts/daily_autopilot.sh >> /var/log/autoutil-cron.log 2>&1

set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

# Опционально подгружаем .env (INDEXNOW_HOST, INDEXNOW_KEY, TG_BOT_TOKEN, TG_CHAT_ID)
if [[ -f ".env" ]]; then
  set -a
  source ".env"
  set +a
fi

echo "=== [$(date '+%Y-%m-%d %H:%M:%S')] Старт обновления АвтоУтиль ==="

python3 scripts/update_rates.py
npm run build

if [[ -n "${INDEXNOW_HOST:-}" && -n "${INDEXNOW_KEY:-}" ]]; then
  python3 scripts/submit_indexnow.py || true
fi

# Раз в неделю (по понедельникам) шлём короткую сводку в Telegram, если задан бот
if [[ "$(date '+%u')" == "1" && -n "${TG_BOT_TOKEN:-}" && -n "${TG_CHAT_ID:-}" ]]; then
  PAGES_COUNT=$(find dist -name 'index.html' | wc -l | tr -d ' ')
  CBR_DATE=$(python3 -c "import json; print(json.load(open('src/data/rates.json'))['cbrDate'])")
  MSG="АвтоУтиль обновлён%0AКурсы ЦБ РФ: ${CBR_DATE}%0AСтраниц в сборке: ${PAGES_COUNT}"
  curl -sS -X POST "https://api.telegram.org/bot${TG_BOT_TOKEN}/sendMessage" \
    -d "chat_id=${TG_CHAT_ID}" \
    -d "text=${MSG}" > /dev/null || true
fi

echo "=== Готово ==="
