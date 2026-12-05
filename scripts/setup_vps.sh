#!/usr/bin/env bash
# Однокомандная установка АвтоУтиль на чистый российский VPS (Ubuntu 22.04 / 24.04).
# Использование на сервере (после копирования проекта в /var/www/autoutil):
#   sudo bash /var/www/autoutil/scripts/setup_vps.sh твой-домен.ru

set -euo pipefail

DOMAIN="${1:-}"
if [[ -z "$DOMAIN" ]]; then
  echo "Использование: sudo bash scripts/setup_vps.sh <домен.ru>"
  echo "Пример:        sudo bash scripts/setup_vps.sh autoutil2027.ru"
  exit 1
fi

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Создаём 1 ГБ swap на дешёвом VPS с 1 ГБ RAM, чтобы npm/astro build никогда не падали по памяти
if ! swapon --show | grep -q '/swapfile'; then
  fallocate -l 1G /swapfile 2>/dev/null || dd if=/dev/zero of=/swapfile bs=1M count=1024
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "=== [1/6] Установка пакетов (curl, python3, Caddy, Node.js 22) ==="
apt-get update -y
apt-get install -y curl ca-certificates gnupg python3 debian-keyring debian-archive-keyring apt-transport-https ufw

if ! command -v node >/dev/null 2>&1 || [[ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi

echo "=== [2/6] Обновление домена в конфигах проекта ==="
cd "$APP_DIR"
sed -i "s|https://autoutil.example.ru|https://${DOMAIN}|g" astro.config.mjs public/robots.txt src/data/site.ts

echo "=== [3/6] Установка зависимостей, курсов ЦБ и сборка статики ==="
npm ci --no-audit --no-fund || npm install --no-audit --no-fund
python3 scripts/update_rates.py
npm run build

echo "=== [4/6] Настройка Caddy (автоматический HTTPS Let's Encrypt) ==="
cat > /etc/caddy/Caddyfile <<EOF
${DOMAIN}, www.${DOMAIN} {
    @www host www.${DOMAIN}
    redir @www https://${DOMAIN}{uri} permanent

    root * ${APP_DIR}/dist
    file_server
    encode zstd gzip

    header {
        X-Content-Type-Options "nosniff"
        Referrer-Policy "strict-origin-when-cross-origin"
    }

    @assets path /_astro/*
    header @assets Cache-Control "public, max-age=31536000, immutable"
}
EOF

systemctl enable caddy
systemctl reload caddy || systemctl restart caddy

echo "=== [5/6] Настройка ежедневного крона (09:15 МСК: курсы ЦБ + пересборка + IndexNow) ==="
chmod +x "${APP_DIR}/scripts/daily_autopilot.sh"
CRON_LINE="15 9 * * * ${APP_DIR}/scripts/daily_autopilot.sh >> /var/log/autoutil-cron.log 2>&1"
(crontab -l 2>/dev/null | grep -v "daily_autopilot.sh" ; echo "$CRON_LINE") | crontab -

echo "=== [6/6] Базовый фаервол UFW (SSH + HTTP/HTTPS) ==="
ufw allow OpenSSH || true
ufw allow 80/tcp || true
ufw allow 443/tcp || true

echo ""
echo "================================================================"
echo "ГОТОВО! Сайт развёрнут: https://${DOMAIN}"
echo "Дальше (5 минут руками):"
echo "  1. Заполни ФИО/ИНН самозанятого, ID Метрики и ссылки Пампаду в src/data/site.ts"
echo "  2. Создай .env для IndexNow и Telegram-отчёта (см. README.md)"
echo "  3. Добавь https://${DOMAIN} в Яндекс Вебмастер и отправь sitemap-index.xml"
echo "================================================================"
