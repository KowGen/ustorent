#!/usr/bin/env bash
set -euo pipefail

export PATH="$HOME/.local/bin:$PATH"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

echo "============================================================"
echo "  UstoRent — Публичный онлайн-доступ для сотрудников (HTTPS)"
echo "============================================================"

# Останавливаем старые зависшие процессы туннеля, чтобы не было конфликта
pkill -x cloudflared >/dev/null 2>&1 || true

# 1. Поднимаем сайт на порту 3000, если он ещё не запущен
if ! curl -sf http://localhost:3000/ >/dev/null 2>&1; then
  echo "[1/2] Сайт на порту 3000 ещё не запущен — запускаем..."
  if [ -d "$ROOT_DIR/apps/web/.next" ]; then
    nohup pnpm --filter @ustorent/web start >/tmp/ustorent-web.log 2>&1 &
  else
    nohup ./run.sh >/tmp/ustorent-web.log 2>&1 &
  fi

  for _ in $(seq 1 60); do
    if curl -sf http://localhost:3000/ >/dev/null 2>&1; then
      break
    fi
    sleep 1
  done

  if ! curl -sf http://localhost:3000/ >/dev/null 2>&1; then
    echo "[ОШИБКА] Сайт не успел запуститься на порту 3000. Лог: /tmp/ustorent-web.log"
    exit 1
  fi
fi

echo "[2/2] Открываем защищённый HTTPS-туннель Cloudflare..."
echo ""
echo "  ВАЖНО: Бесплатный туннель после каждого перезапуска выдаёт"
echo "  НОВУЮ ссылку *.trycloudflare.com — отправьте её сотрудникам заново!"
echo "  (Старая ссылка после перезагрузки ноутбука больше не работает.)"
echo ""

exec cloudflared tunnel --no-autoupdate --url http://localhost:3000
