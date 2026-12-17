// Day 2: one thread. A heavy synchronous loop blocks every other request.
//   node blocking.js
//
// The server runs in a child process. My first version ran the server and the
// timing client in the same process. The busy loop then froze the client too,
// so /fast looked quick (4 ms) because it was only sent after the loop ended.
import express from 'express';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

if (process.argv[2] === 'serve') {
  const app = express();

  app.get('/fast', (req, res) => res.json({ ok: true }));

  // waiting (timer, DB, network) gives the thread back to the event loop
  app.get('/wait', async (req, res) => {
    await sleep(2000);
    res.json({ waited: 2000 });
  });

  // a busy loop never gives the thread back
  app.get('/busy', (req, res) => {
    const end = Date.now() + 2000;
    let n = 0;
    while (Date.now() < end) n++;
    res.json({ loops: n });
  });

  const server = app.listen(0, '127.0.0.1', () => {
    console.log(server.address().port); // tell the parent which port
  });
} else {
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), 'serve']);
  const [data] = await once(child.stdout, 'data');
  const base = `http://127.0.0.1:${String(data).trim()}`;

  async function timeFast() {
    const start = performance.now();
    await fetch(`${base}/fast`);
    return Math.round(performance.now() - start);
  }

  await timeFast(); // warm-up: first request opens the connection
  console.log('/fast alone:                 ', await timeFast(), 'ms');

  const waiting = fetch(`${base}/wait`);
  await sleep(100); // let /wait start first
  console.log('/fast while /wait is running:', await timeFast(), 'ms');
  await waiting;

  const busy = fetch(`${base}/busy`);
  await sleep(100);
  console.log('/fast while /busy is running:', await timeFast(), 'ms');
  await busy;

  child.kill();
}
