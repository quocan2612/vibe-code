#!/usr/bin/env bash
# Gắn tên miền vào trang và tạo bản ghi DNS (tên miền phải đang dùng DNS của Cloudflare).
# Dùng: DOMAIN=thanhtrung.com ./scripts/add-domain.sh
# Cần: CLOUDFLARE_API_TOKEN (quyền Pages Edit + DNS Edit), CLOUDFLARE_ACCOUNT_ID
set -euo pipefail
: "${DOMAIN:?Hãy đặt DOMAIN, ví dụ DOMAIN=thanhtrung.com}"
: "${CLOUDFLARE_API_TOKEN:?thiếu CLOUDFLARE_API_TOKEN}"
: "${CLOUDFLARE_ACCOUNT_ID:?thiếu CLOUDFLARE_ACCOUNT_ID}"
PROJECT="${PROJECT_NAME:-thanh-trung}"
API="https://api.cloudflare.com/client/v4"
H=(-H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H "Content-Type: application/json")

echo "1) Gắn $DOMAIN vào dự án $PROJECT"
curl -sS "${H[@]}" -X POST "$API/accounts/$CLOUDFLARE_ACCOUNT_ID/pages/projects/$PROJECT/domains" \
  --data "{\"name\":\"$DOMAIN\"}" | python3 -m json.tool | head -20

echo "2) Tạo bản ghi CNAME trong DNS"
ZONE=$(curl -sS "${H[@]}" "$API/zones?name=$DOMAIN" | python3 -c 'import sys,json;print(json.load(sys.stdin)["result"][0]["id"])')
curl -sS "${H[@]}" -X POST "$API/zones/$ZONE/dns_records" \
  --data "{\"type\":\"CNAME\",\"name\":\"@\",\"content\":\"$PROJECT.pages.dev\",\"proxied\":true}" | python3 -m json.tool | head -20
echo "Xong. HTTPS thường sẵn sàng sau vài phút."
