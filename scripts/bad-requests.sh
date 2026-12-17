#!/usr/bin/env bash
# Day 4: six bad requests to the products API (I used curl instead of Postman).
# Start the app first: npm run start:dev
BASE=${BASE:-http://localhost:3200}
req() { printf '\n### %s\n$ curl %s\n' "$1" "${*:2}"; curl -s -w '\n-> HTTP %{http_code}\n' "${@:2}"; }
post() { req "$1" -X POST "$BASE/products" -H 'content-type: application/json' -d "$2"; }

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
