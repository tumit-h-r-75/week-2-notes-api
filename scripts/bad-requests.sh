#!/usr/bin/env bash
# Day 4: six bad requests to the products API (I used curl instead of Postman).
# Start the app first: npm run start:dev. Reads API_KEY from .env.
BASE=${BASE:-http://localhost:3200}
KEY=$(grep '^API_KEY=' .env | cut -d= -f2)
# print the command with the key hidden, then run it
req() {
  local shown="${*:2}"
  printf '\n### %s\n$ curl %s\n' "$1" "${shown//$KEY/\$API_KEY}"
  curl -s -w '\n-> HTTP %{http_code}\n' "${@:2}"
}
post() { req "$1" -X POST "$BASE/products" -H 'content-type: application/json' -H "x-api-key: $KEY" -d "$2"; }

post "1. missing fields" '{}'
post "2. blank name (trimmed to empty)" '{"name":"   ","price":10}'
post "3. negative price" '{"name":"Pen","price":-5}'
post "4. price sent as a string" '{"name":"Pen","price":"12"}'
post "5. unknown field" '{"name":"Pen","price":12,"discount":50}'
req "6. id that is not a number" "$BASE/products/abc"

printf '\n--- and the good ones ---\n'
post "valid product (supplierCost is accepted but never returned)" '{"name":"  Marker ","price":45,"stock":10,"supplierCost":20}'
req "query string converted to a number" "$BASE/products?maxPrice=50"
req "missing product" "$BASE/products/999"
