// Day 2: read a big file all at once vs in chunks, and compare memory.
//   node streams.js
// Each way runs in its own child process, so one doesn't affect the other's numbers.
import { createReadStream, createWriteStream } from 'node:fs';
import { readFile, stat, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const mode = process.argv[2];
const file = process.argv[3];

if (mode === 'whole') {
  const text = await readFile(file, 'utf8'); // the whole file sits in memory
  const lines = text.split('\n').length - 1;
  report('readFile', lines);
} else if (mode === 'stream') {
  let lines = 0;
  // 64 KB Buffers arrive one at a time; each can be freed after it is counted
  for await (const chunk of createReadStream(file)) {
    for (const byte of chunk) if (byte === 10) lines++;
  }
  report('createReadStream', lines);
} else {
  // parent: write a ~150 MB log file, then run both readers
  const path = join(tmpdir(), `big-log-${process.pid}.txt`);
  const out = createWriteStream(path);
  for (let i = 0; i < 1_500_000; i++) {
    const line = `${new Date(1_765_000_000_000 + i * 1000).toISOString()} INFO order ${i} paid by customer ${i % 997} amount ${(i % 5000) + 100}\n`;
    // write() returns false when the internal buffer is full: wait for 'drain' (backpressure)
    if (!out.write(line)) await once(out, 'drain');
  }
  out.end();
  await once(out, 'finish');
  console.log(`test file: ${((await stat(path)).size / 1024 / 1024).toFixed(0)} MB`);

  const self = fileURLToPath(import.meta.url);
  for (const m of ['whole', 'stream']) {
    spawnSync(process.execPath, [self, m, path], { stdio: 'inherit' });
  }
  await unlink(path); // remove the temp file this script made
}

function report(label, lines) {
  const { rss, heapUsed, arrayBuffers } = process.memoryUsage();
  const mb = (n) => `${(n / 1024 / 1024).toFixed(0)} MB`.padStart(7);
  console.log(`${label.padEnd(17)} lines: ${lines}  rss: ${mb(rss)}  heap: ${mb(heapUsed)}  buffers: ${mb(arrayBuffers)}`);
}
