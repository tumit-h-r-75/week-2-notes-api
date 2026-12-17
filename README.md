# Week 2: Git, Node.js and a NestJS notes API

Week 2 of my 12-week backend plan. Day 1 is a git lab, Day 2 is Express by hand, and Days 3–5 are
NestJS. The week's build is a **notes API**: CRUD, DTO validation, config from `.env` that is
checked at startup, Swagger at `/docs`, `/health`, and one error shape for everything. It was built
on feature branches and merged through 4 pull requests.

## Run it

Requires Node 20 or newer.

```bash
npm install
cp .env.example .env          # then put a random 16+ character API_KEY in it
npm run start:dev             # http://localhost:3200   docs: /docs   health: /health
npm test                      # 16 unit tests
npm run test:e2e              # 19 e2e tests (supertest against the real app)
npm run lint && npm run build
bash scripts/notes-demo.sh    # curl walk-through, output in docs/notes-demo.txt
```

## API

| Method | Path | Key needed | Notes |
| --- | --- | --- | --- |
| GET | /notes | no | `?tag=` `?q=` (title/body search) `?pinned=true\|false` `?limit=` (1–100, default 20) `?offset=` |
| GET | /notes/:id | no | id must be a UUID |
| POST | /notes | yes | `title` required (max 120, trimmed), `body`, `tags` (max 10, lowercased, de-duplicated), `pinned` |
| PATCH | /notes/:id | yes | any of the create fields |
| DELETE | /notes/:id | yes | 204 |
| GET/POST/PATCH/DELETE | /products... | writes only | the Day 3–4 practice module |
| GET | /health | no | terminus: heap and RSS checks, 503 if one fails |
| GET | /docs | no | Swagger UI (raw: /docs-json, saved in [docs/openapi.json](docs/openapi.json)) |

"Key needed" means the request needs an `x-api-key` header that matches `API_KEY` in `.env`.

Every error looks like this:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": ["pinned must be a boolean value"],
  "path": "/notes?pinned=yes",
  "timestamp": "2026-12-17T10:12:43.788Z",
  "requestId": "523e8b78-7a4f-46bc-b1d3-b27585d3843b"
}
```

## How it is put together

```
src/
  main.ts               logger from config (JSON or pretty, LOG_LEVEL), Swagger, listen on PORT
  app.setup.ts          global pipe, interceptors and filter (shared with the e2e tests)
  app.module.ts         ConfigModule (validated with Zod) + feature modules + request-id middleware
  config/env.ts         the env schema: NODE_ENV, PORT, API_KEY, LOG_LEVEL, LOG_FORMAT
  common/               request-id middleware, API key guard, timing interceptor,
                        validation pipe, error filter
  notes/                controller -> service -> repository (in-memory Map), DTOs, entity
  products/             Day 3–4 practice: CLI-generated module, DTO rules, @Exclude
  health/               @nestjs/terminus
```

- **Controller → service → repository.** The controller only maps HTTP to service calls. The service
  has the rules (filtering, sorting, 404s). The repository is the only class that knows notes are in
  a `Map`, so week 3 can put a database behind it.
- **Validation.** Global `ValidationPipe` with `whitelist`, `forbidNonWhitelisted` and `transform`.
  The six bad requests from the Day 4 practice are in [docs/bad-requests.txt](docs/bad-requests.txt)
  and in the e2e tests.
- **Config.** `.env` is checked against a Zod schema when the app starts. A bad value stops it with a
  list of every problem ([docs/config-check.txt](docs/config-check.txt)).
- **Logs.** `LOG_FORMAT=json` gives one JSON object per line with level, context, `requestId`, method,
  path, status and duration. 4xx responses log as `warn` and 5xx as `error`.
- **Lifecycle.** With `LOG_LEVEL=debug` each step logs a line. [docs/lifecycle.md](docs/lifecycle.md)
  compares my drawing with a real run.

## Daily practice

| Day | Folder / PR | What is in it |
| --- | --- | --- |
| 1 | [git-practice/](git-practice/) | a script that builds a repo and goes through a conflict, merge vs rebase, `bisect run` finding the bug in commit 6 of 10, `reset --hard` + reflog recovery, stash, revert, cherry-pick. Output: [lab-output.txt](git-practice/lab-output.txt) |
| 1 | week-1 repo PRs [#1](https://github.com/tumit-h-r-75/week-1-ts-cli/pull/1), [#2](https://github.com/tumit-h-r-75/week-1-ts-cli/pull/2), [#3](https://github.com/tumit-h-r-75/week-1-ts-cli/pull/3) | three small PRs on last week's CLI, each with a reason and how it was checked |
| 2 | [express-basics/](express-basics/) | Express 5 with 3 routes, logging middleware, 404 and error handler; a busy loop blocking `/fast` for 1.9 s; `readFile` 227 MB vs stream 61 MB on a 109 MB file |
| 3 | PR #1 | products module/controller/service from the Nest CLI, injected service, controller test with a fake service |
| 4 | PR #1, #3 | DTO rules, `@Exclude`, config validation, `.env.example`, Swagger |
| 5 | PR #3, #4 | `/health`, JSON logs, error filter, request ids |
| build | PR #2 (+ #3, #4) | notes CRUD |

## End of week questions (my answers)

**Why is the service injected instead of created with `new`?** The controller just declares that it
needs a `NotesService`. Nest creates one instance and passes it in. So the controller doesn't
build the service's own dependencies (`NotesService` needs a `NotesRepository`), and everything
shares one instance. In a test I can pass a fake: [products.controller.spec.ts](src/products/products.controller.spec.ts)
gives the controller a fake service and checks only the controller. With `new` inside the
controller that swap isn't possible.

**In what order do middleware, guard, interceptor, pipe and filter run?** Middleware → guard →
interceptor (before) → pipe (once per argument) → handler → interceptor (after). If any of them
throws, the exception filter writes the response. My debug run showed a 401 skips straight from the
guard to the filter, and a 400 from the pipe never reaches the handler ([docs/lifecycle.md](docs/lifecycle.md)).

**What does `whitelist: true` do?** It removes body/query fields that have no validation decorator
in the DTO before they reach the handler. So a client can't sneak in something like
`"isAdmin": true`. With `forbidNonWhitelisted: true` it rejects the request instead
(`property discount should not exist`), which I prefer because the client finds out.

**How do I safely undo a commit that is already pushed to the team?** `git revert <sha>`, then push.
It adds a new commit that undoes the change, so nobody's history is rewritten. `reset` +
`push --force` would break everyone who already pulled. It's in the lab, step 5b.

## Not done / notes

- **CI**: I wrote a GitHub Actions workflow (lint, build, unit, e2e), but pushing it was refused:
  the token I push with doesn't have the `workflow` scope. It needs `gh auth refresh -s workflow`
  and then the file can be added.
- **Learn Git Branching** is a browser exercise, so it is not tracked in this repo.
- I used curl scripts instead of Postman for the bad requests, so the output could be saved in the repo.
- Data is in memory and is lost on restart. Week 3 adds PostgreSQL.
