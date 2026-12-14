# VibeCoding WIKI

VibeCoding WIKI is an npm workspace for the public project portfolio and the
isolated demonstrations attached to it.

## Workspace Layout

```text
apps/portfolio/             Public portfolio host
demos/<project>/front/      Isolated user-facing demonstration
demos/<project>/admin/      Isolated admin demonstration
packages/mock-runtime/      Shared mock transport and state boundary
tools/build-workspace.mjs   Single deployment artifact collector
```

The initial portfolio manifest marks all seven confirmed projects as
unavailable until their separate migration changes publish demo outputs.

## Local Development

```sh
npm ci
npm run dev:portfolio
npm run dev:demo -- <project> <front|admin>
```

## Build And Preview

```sh
npm run build:portfolio
npm run build:demo -- <project> <front|admin>
npm run build:all
npm run preview
```

`npm run build:all` creates a fresh `dist`, copies the portfolio host to the
deployment root, and copies each available demo to its manifest-declared path.
The preview server returns the portfolio entry document for client routes and
keeps missing static assets as 404 responses.

## Verification

```sh
npm test
openspec validate portfolio-foundation --strict
```

Deployment and rollback steps are in
[`docs/release-and-rollback.md`](docs/release-and-rollback.md).
