#!/usr/bin/env bash
# Requests against server.js. Start it first: PORT=3201 node server.js
BASE=${BASE:-http://localhost:3201}
req() { printf '\n$ curl %s\n' "$*"; curl -s -w '\n-> HTTP %{http_code}\n' "$@"; }

req "$BASE/"
req "$BASE/products?maxPrice=50"
req "$BASE/products/2"
req "$BASE/products/abc"
req "$BASE/products/99"
req -X POST "$BASE/products" -H 'content-type: application/json' -d '{"name":"Marker","price":45}'
req -X POST "$BASE/products" -H 'content-type: application/json' -d '{"name":"","price":-5}'
req -X POST "$BASE/products" -H 'content-type: application/json' -d '{"name": "broken json"'
req "$BASE/boom"
req -X DELETE "$BASE/products/1"
