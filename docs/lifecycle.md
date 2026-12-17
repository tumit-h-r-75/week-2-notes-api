# Request lifecycle

I drew this from memory first, then added a debug log line to each part and compared it with a
real run.

```
request
  │
  ▼
1 middleware      RequestIdMiddleware    gives the request an id, logs when it finishes
  │
  ▼
2 guard           ApiKeyGuard            only on POST/PATCH/DELETE: may this caller do it?
  │                                      (throws 401 -> skips straight to the filter)
  ▼
3 interceptor     TimingInterceptor      starts a timer (then ClassSerializerInterceptor inside it)
  │  (before)
  ▼
4 pipe            AppValidationPipe      once per argument: @Body, @Param, @Query
  │                                      (throws 400 -> filter)
  ▼
5 handler         NotesController.create -> NotesService
  │
  ▼
6 interceptor     TimingInterceptor      sets X-Response-Time; ClassSerializer applies @Exclude
  │  (after)
  ▼
response

any exception from 2-6  ──►  7 filter  HttpErrorFilter  { statusCode, error, message, path, timestamp, requestId }
```

## The real run

`LOG_LEVEL=debug LOG_FORMAT=json node dist/main.js`, then three POSTs to `/notes` (and one PATCH, below). All the lines
are in [lifecycle-log.jsonl](lifecycle-log.jsonl). Shortened:

**A. valid note with the key** (201)

```
1 middleware             requestId demo-create-1
2 guard
3 interceptor (before)
4 pipe (body)
5 handler                title "Lifecycle demo"
6 interceptor (after)    handlerMs 22.6
log  request finished    POST /notes 201 42.97ms
```

**B. empty title** (400): the pipe throws, so the handler and the "after" step never run.

```
1 middleware → 2 guard → 3 interceptor (before) → 4 pipe (body) → 7 filter (400)
warn request finished    POST /notes 400
```

**C. no API key** (401): the guard throws before any interceptor or pipe.

```
1 middleware → 2 guard → 7 filter (401)
warn request finished    POST /notes 401
```

## Where things go

| Concern | Where | Why there |
| --- | --- | --- |
| request id, access log | middleware | runs first for every route, even 404s |
| "may this caller do it?" | guard | it has the route context and runs before any parsing |
| timing, response headers, reshaping the response | interceptor | it is the only part that runs both before and after the handler |
| checking and converting input | pipe | it works per argument, with the DTO type |
| business rules | service | the controller only maps HTTP to service calls |
| error format | filter | one place, so every error looks the same |

Two things the run showed:

- The pipe runs once per argument, not once per request. `PATCH /notes/:id` (request
  `demo-patch-4` in the log) shows `4 pipe (body)` and then `4 pipe (param id)`.
- The 401 from the guard still went through my filter and got the same shape. Filters catch
  exceptions from guards too, not only from the handler.
