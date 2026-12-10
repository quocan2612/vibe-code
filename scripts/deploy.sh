#!/usr/bin/env bash
# Đưa thư mục public lên Cloudflare Pages từ máy của bạn.
# Cần: Node.js và đã đặt CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID (xem README).
set -euo pipefail
PROJECT="${PROJECT_NAME:-thanh-trung}"
cd "$(dirname "$0")/.."
npx --yes wrangler pages project create "$PROJECT" --production-branch main 2>/dev/null || true
npx --yes wrangler pages deploy public --project-name "$PROJECT" --branch main
echo "Xong. Link tạm: https://$PROJECT.pages.dev"
