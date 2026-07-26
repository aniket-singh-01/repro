import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { CATALOG, findCode } from './catalog.js';
import { priceCart, qualifiesFor, type CartLine } from './pricing.js';

const here = dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use(express.static(join(here, '..', 'public')));

  app.get('/api/catalog', (_req, res) => {
    res.json(CATALOG);
  });

  app.post('/api/cart/price', (req, res) => {
    const lines = req.body.lines as CartLine[];
    const code = req.body.code ? findCode(req.body.code) : undefined;
    res.json(priceCart(lines ?? [], code ?? null));
  });

  app.post('/api/cart/discount', (req, res) => {
    const lines = (req.body.lines ?? []) as CartLine[];
    const code = findCode(req.body.code ?? '');

    if (!code) {
      res.status(404).json({ error: 'That code does not exist' });
      return;
    }

    if (!qualifiesFor(lines, code)) {
      res.status(400).json({
        error: 'Cart does not meet the minimum spend for this code',
        minSpendCents: code.minSpendCents,
      });
      return;
    }

    res.json({ applied: true, totals: priceCart(lines, code) });
  });

  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000);
  createApp().listen(port, () => console.log(`demo-store on :${port}`));
}
