# Kadr — documentation

Kadr is a mobile-first PWA for architectural process. App: `getkadr.com`. Profile links: `kadr.co/@username`.

Tagline: "Kadr: architecture process, shared."

This folder holds the written record of the product. Start with the PRD, then use the index below.

## Product

| Doc | What it holds |
|---|---|
| [docs/PRD.md](docs/PRD.md) | Full product requirements, phases, rules, risks |
| [docs/screens.md](docs/screens.md) | One block per screen: route, states, actions, acceptance |
| [docs/copy.md](docs/copy.md) | Fixed UI strings |
| [docs/metrics.md](docs/metrics.md) | Metric definitions and analytics events |

## Technical

| Doc | What it holds |
|---|---|
| [docs/architecture.md](docs/architecture.md) | Stack, data flow, upload and share paths |
| [docs/data-model.md](docs/data-model.md) | Tables, columns, keys, relationships |
| [docs/rls-matrix.md](docs/rls-matrix.md) | Who can read and write each table, with test cases |
| [docs/media-pipeline.md](docs/media-pipeline.md) | Compression, upload, quota, cleanup, purge |
| [docs/environments.md](docs/environments.md) | Environment variable names and where they live |
| [docs/testing-plan.md](docs/testing-plan.md) | Device, network and gate checks |
| [docs/runbook.md](docs/runbook.md) | Deploy, roll back, restore, kill switch, takedown |

## Legal

| Doc | What it holds |
|---|---|
| [docs/legal/terms.md](docs/legal/terms.md) | Terms of Service draft |
| [docs/legal/privacy.md](docs/legal/privacy.md) | Privacy policy draft |
| [docs/legal/takedown.md](docs/legal/takedown.md) | Takedown policy |
| [docs/legal/privacy-record.md](docs/legal/privacy-record.md) | Internal record of processing (NDPA 2023) |

All legal files are **drafts**. Nigerian counsel must review them before launch.

## Operations

| Doc | What it holds |
|---|---|
| [docs/ops/incident-log.md](docs/ops/incident-log.md) | Running record of faults and fixes |
| [docs/ops/backup-restore.md](docs/ops/backup-restore.md) | Backup schedule and tested restore |
| [docs/ops/wave-gates.md](docs/ops/wave-gates.md) | Numbers to check before the next wave |
| [docs/ops/cost-sheet.md](docs/ops/cost-sheet.md) | Cost model, recomputed at each wave |

## Design system

| File | What it holds |
|---|---|
| [design-system/design-system.md](design-system/design-system.md) | Colour, type, shape, component rules |
| [design-system/tokens.json](design-system/tokens.json) | Tokens in JSON |
| [design-system/tokens.css](design-system/tokens.css) | CSS variables and utility classes |
| [design-system/tailwind.theme.ts](design-system/tailwind.theme.ts) | Tailwind theme block |

## Source note

The product decisions come from Kadr PRD v3.1. The visual tokens come from five reference images supplied by the owner. Colours taken from the images are marked with a confidence level. Background and glow values are estimates until a pixel sampler confirms them.
