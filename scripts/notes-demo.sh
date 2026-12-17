#!/usr/bin/env bash
# Walk through the notes API with curl. Start the app first: npm run start:dev
# Reads API_KEY from .env.
BASE=${BASE:-http://localhost:3200}
KEY=$(grep '^API_KEY=' .env | cut -d= -f2)
req() { printf '\n### %s\n' "$1"; curl -s -w '\n-> HTTP %{http_code}\n' "${@:2}"; }
json=(-H 'content-type: application/json')

req "create" -X POST "$BASE/notes" "${json[@]}" -H "x-api-key: $KEY" -d '{"title":"Week 2 review","body":"lifecycle, DTOs, revert vs reset","tags":["NestJS","git"],"pinned":true}'
req "create another" -X POST "$BASE/notes" "${json[@]}" -H "x-api-key: $KEY" -d '{"title":"Shopping","body":"rice, tea","tags":["home"]}'
ID=$(curl -s "$BASE/notes?tag=home" | sed -E 's/.*"id":"([^"]+)".*/\1/')
req "list, filtered by tag (case does not matter)" "$BASE/notes?tag=NESTJS"
req "search text, paginated" "$BASE/notes?q=rice&limit=1"
req "update" -X PATCH "$BASE/notes/$ID" "${json[@]}" -H "x-api-key: $KEY" -d '{"body":"rice, tea, eggs"}'
req "delete" -X DELETE "$BASE/notes/$ID" -H "x-api-key: $KEY"
req "gone" "$BASE/notes/$ID"
req "no API key" -X POST "$BASE/notes" "${json[@]}" -d '{"title":"x"}'
req "bad query value" "$BASE/notes?pinned=yes"
req "health" "$BASE/health"
