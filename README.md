# Quanta

Quanta lets people get paid and settle up together without the world seeing who got what.

- **Revenue splits.** A creator or small team shares a collection link. When funds are in the collector balance, they review the shares and sign one multi-recipient AnomaPay transfer that pays every member together.
- **Group settle-up.** An organizer opens a group for a trip, a dinner, or a shared flat. Members join with a Pay Address, expenses are recorded, debts are reduced to the fewest payments, and each person gets a personal settle-up link.

Keys stay in the browser. Group and invoice details travel in the URL fragment, encrypted with the AnomaPay SDK. Quanta does not keep a plaintext server copy.

## Setup

Requirements: Node.js 22 or newer.

```bash
npm install
npm run dev
```

Build a static site for Vercel or any static host:

```bash
npm run build
npm run preview
```

The production output is `dist/`. `vercel.json` rewrites client routes to `index.html`.

## AnomaPay

Quanta talks to the public AnomaPay services from the browser. No API key is required.

- Backend: `https://pay.v2.prod.heliax.app`
- Indexer: `https://galileo.v2.prod.heliax.app`
- Default chain: BNB Smart Chain (56)
- Default token: USDT, with decimals read from `/configuration/all`

The app uses `@anomaorg/anoma-app-sdk` 2.0.1 for keys, Pay Addresses, encryption, resource handling, and signed transfers. Vite excludes `@anomaorg/arm-bindings` from dependency pre-bundling so the WASM binary can load.

AnomaPay has no test network. Every Live payment moves real funds. Preview is the default for unfunded accounts: it still creates real keys and addresses, estimates a fee when the backend is reachable, and builds and signs a real multi-recipient payload, then settles locally. Preview never shows a fake transaction hash or explorer link.

To fund a Live account, deposit from [anomapay.app](https://anomapay.app) to the Pay Address shown in Quanta.

If AnomaPay returns 451, a rate limit, or a network error, Quanta shows a clear message. Preview can continue with the last known network details when live configuration cannot be loaded.

## Privacy

A shielded transfer hides sender, receivers, token, and amount from the public chain. Deposits and withdrawals from a public wallet can still be seen. The AnomaPay prover sees transfer contents in order to generate a proof and cannot spend funds. The indexer receives a discovery key so it can find an account’s notes and cannot move them.

See the in-app Docs and the Who sees what view for the full boundary.
