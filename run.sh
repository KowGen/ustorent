#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

echo "============================================================"
echo "  UstoRent — Аренда спецтехники и услуги мастеров (КР, KGS) "
echo "============================================================"

# 1. Проверяем наличие .env (если нет — создаём из безопасного шаблона)
if [ ! -f "$ROOT_DIR/.env" ]; then
  cp "$ROOT_DIR/.env.example" "$ROOT_DIR/.env"
  echo "[OK] Создан файл настроек .env из шаблона .env.example"
fi

if [ ! -f "$ROOT_DIR/apps/web/.env.local" ]; then
  cp "$ROOT_DIR/.env" "$ROOT_DIR/apps/web/.env.local"
fi

# 2. Находим pnpm (или запускаем через npx)
if command -v pnpm >/dev/null 2>&1; then
  PNPM_CMD="pnpm"
else
  PNPM_CMD="npx --yes pnpm@10"
fi

# 3. Устанавливаем пакеты, если папка node_modules ещё не создана
if [ ! -d "$ROOT_DIR/node_modules" ]; then
  echo "[1/3] Устанавливаем зависимости проекта..."
  $PNPM_CMD install
fi

# 4. Генерируем строгие типы из OpenAPI 3.1 контракта
echo "[2/3] Синхронизируем типы из API-контракта (OpenAPI 3.1)..."
$PNPM_CMD generate:api

# 5. Запускаем веб-сайт на стандартном порту 3000
echo "[3/3] Запускаем сайт на http://localhost:3000 ..."
exec $PNPM_CMD dev
