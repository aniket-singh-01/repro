# Northline Supply (demo store)

A small storefront used to demonstrate Repro end to end. It is a normal Express +
TypeScript app with a passing Vitest suite — the agent has to work the way it would
on any real repo.

```bash
yarn install
yarn test     # 6 passing
yarn start    # http://localhost:3000
```

## The planted bug

There is one defect, and it is the kind that survives code review: a boundary
error in the discount qualification check. A cart worth *exactly* the advertised
minimum spend is refused.

Reproduce it by hand: add the heavyweight tee ($32.00) and the enamel mug ($18.00)
for a subtotal of exactly $50.00, then apply `SAVE10`, which advertises a $50.00
minimum. The request fails with a 400 and the storefront swallows it, so the
shopper sees nothing happen at all.

The existing suite passes, and none of it touches the boundary — which is the
point. The agent should have to write the test that catches it.
