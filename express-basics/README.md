# Day 2: Node.js and Express by hand

This folder has its own `package.json`. Run `npm install` inside it first.

| File | What it shows |
| --- | --- |
| [server.js](server.js) | Express 5 server: 3 routes (`/`, `/products`, `/products/:id` + `POST /products`), a logging middleware (time, method, URL, status, ms), a 404 handler and an error handler |
| [demo.sh](demo.sh) | curl requests against it. Responses are in [demo-output.txt](demo-output.txt) and the server's log lines in [server-log.txt](server-log.txt) |
| [blocking.js](blocking.js) | how a busy loop blocks every other request |
| [streams.js](streams.js) | reading a 109 MB file with `readFile` vs `createReadStream` |
| [process-env.js](process-env.js) | `process.argv`, `process.env`, `cwd`, exit codes |

Output of the last three: [output.txt](output.txt).

## What I saw

**Middleware order matters.** The logger is added first so that it sees every request, including 404s
and errors. It logs inside `res.on('finish')`, because the status code isn't known until the response
has been sent. If a middleware forgets `next()`, the request just hangs. The 404 handler must come
after all routes. The error handler is recognised by having 4 arguments `(err, req, res, next)`.
Express 5 sends rejected promises from `async` handlers to it automatically (`/boom` → 500).
Broken JSON from `express.json()` also lands there, with status 400.

**Everything was checked by hand.** `Number(req.params.id)` because params are strings, plus `if` checks for
`name` and `price`, a hand-made error shape, and a different response format in every route. NestJS's
DTO + ValidationPipe, `ParseIntPipe`, and exception filters replace exactly these parts.

**One thread:**

```
/fast alone:                  6 ms
/fast while /wait is running: 3 ms      <- await sleep(2000) gives the thread back
/fast while /busy is running: 1898 ms   <- a 2 s while-loop doesn't
```

My first version ran the server and the timing client in the same process. It said
`/fast while /busy: 4 ms`, because the busy loop also froze the client, so `/fast` was only sent after
the loop had ended. Running the server in a child process fixed the measurement.
CPU-heavy work (big JSON, image resizing, hashing many passwords) should go to worker threads or a queue.

**Streams:**

```
readFile          lines: 1500000  rss:  227 MB  heap:  170 MB
createReadStream  lines: 1500000  rss:   61 MB  heap:    5 MB
```

`readFile` holds the whole file plus the decoded string in memory. A stream hands over 64 KB `Buffer`
chunks one at a time, so memory stays flat no matter how big the file is. When writing the test file,
`write()` returns `false` when the buffer is full, and the script waits for `'drain'`. That is
backpressure.

**process.env.** Every value is a string (`process.env.PORT = 3000` reads back as `"3000"`) or
`undefined`. `Boolean('false')` is `true`. So config has to be parsed and checked once at startup.
In the notes API that is `@nestjs/config` with a Zod schema.

**package.json vs package-lock.json.** `package.json` says `"express": "^5.3.0"`, which means any 5.x
from 5.3.0 up. The lock file records the exact version of every package in the tree, so `npm ci`
installs the same thing on every machine and in CI. That is why it is committed.
