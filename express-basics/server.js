// Day 2: an Express server written by hand, to see what NestJS does for me later.
//   PORT=3201 node server.js      then try demo.sh
import express from 'express';

const app = express();
const PORT = Number(process.env.PORT ?? 3201);

// in-memory data, good enough for practice
const products = [
  { id: 1, name: 'Notebook', price: 120 },
  { id: 2, name: 'Pen', price: 20 },
];

// --- middleware: runs before every route, in the order it is added
app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  // 'finish' fires after the response is sent, so the status code is known
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms`);
  });
  next(); // without this the request would hang here
});

app.use(express.json()); // parses JSON bodies into req.body

// --- route 1
app.get('/', (req, res) => {
  res.json({ name: 'express-basics', routes: ['GET /products', 'GET /products/:id', 'POST /products'] });
});

// --- route 2
app.get('/products', (req, res) => {
  const max = req.query.maxPrice === undefined ? Infinity : Number(req.query.maxPrice);
  res.json(products.filter((p) => p.price <= max));
});

app.get('/products/:id', (req, res) => {
  const id = Number(req.params.id); // params are always strings
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'id must be a whole number' });
  }
  const product = products.find((p) => p.id === id);
  if (!product) return res.status(404).json({ error: `product ${id} not found` });
  res.json(product);
});

// --- route 3: all the checking is by hand (in Nest a DTO + ValidationPipe does this)
app.post('/products', (req, res) => {
  const { name, price } = req.body ?? {};
  const problems = [];
  if (typeof name !== 'string' || name.trim() === '') problems.push('name is required');
  if (typeof price !== 'number' || !(price > 0)) problems.push('price must be a positive number');
  if (problems.length > 0) return res.status(400).json({ error: 'invalid product', problems });

  const product = { id: products.length + 1, name: name.trim(), price };
  products.push(product);
  res.status(201).location(`/products/${product.id}`).json(product);
});

// a route that throws, to test the error handler
app.get('/boom', async () => {
  // Express 5 passes rejected promises to the error handler by itself
  throw new Error('something broke');
});

// --- 404: no route matched (must come after all routes)
app.use((req, res) => {
  res.status(404).json({ error: `no route for ${req.method} ${req.path}` });
});

// --- error handler: 4 arguments is how Express recognises it
app.use((err, req, res, _next) => {
  // bad JSON from express.json() arrives here with status 400
  const status = err.status ?? err.statusCode ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'internal server error' : err.message });
});

app.listen(PORT, () => {
  console.log(`express-basics on http://localhost:${PORT} (NODE_ENV=${process.env.NODE_ENV ?? 'not set'})`);
});
