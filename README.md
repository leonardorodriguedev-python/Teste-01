# Instagram Sales Agent

Local-first modular monolith for auditable Instagram prospecting. SQLite is the source of truth; the browser performs only the initial contact and the official Meta API owns a thread after an inbound reply.

## Development

Copy `.env.example` to `.env`, populate `config/business.json`, then run `pnpm install`, `pnpm db:migrate` and `pnpm dev`. The last command starts the dashboard and durable worker together.

Business facts are loaded exclusively from the gitignored `config/business.json`. See `SETUP.md` for the operator guide.
