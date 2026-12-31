# PlugMe website

Public website and customer pages, built with Next.js. Data comes from the API in the `backend` repository.

## Start

The normal way starts everything together. Run this in the `backend` repository, cloned beside this one:

```sh
docker compose up
```

The website opens at http://localhost:3000.

To run only the website, use Node.js 24.15 or later:

```sh
cp .env.example .env
npm ci
npm run dev
```

## Check

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

Tests use Vitest with their own settings from `vitest.config.mts`. They need no database.

GitHub runs all four on every pull request and push to `development` and `production`. Code that has already passed is not checked again. The workflow is `.github/workflows/tests.yml`.

## Configuration

`lib/config.ts` reads the site name and addresses. A missing `NEXT_PUBLIC_*` value stops the app with a clear error. Those values are fixed when the site is built, so rebuild after changing them.

| Variable | Use | Production value |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_NAME` | Name shown on the site | `PlugMe` |
| `NEXT_PUBLIC_SITE_URL` | Address of this website | `https://plugmegh.com` |
| `NEXT_PUBLIC_API_URL` | Address of the backend | A subdomain of `plugmegh.com`, not chosen yet |
| `API_INTERNAL_URL` | Optional. Address the website's server uses to reach the backend, when it differs from the public one | Not chosen yet |

`API_INTERNAL_URL` is read when the server runs and never reaches the browser. Docker Compose sets it.

## Versions

Checked against the official documentation and the npm registry on 31 December 2026.

| Package | Version |
| --- | --- |
| Node.js | 24 (Next.js needs 20.9+, Vitest and jsdom need 24.15+) |
| Next.js | 16.5.3 |
| React | 19.3.1 |
| TypeScript | 5.9.3 |
| Tailwind CSS | 4.3.3 |
| Vitest | 5.1.2 |
