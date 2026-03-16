This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Install dependencies and run the development server with Bun:

```bash
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Localization

The UI supports Russian (`ru`) and English (`en`).

- Change language using the language selector on auth pages and in the workspace sidebar menu.
- The selected locale is stored in a cookie (`neoplanner-locale`) and is used by both UI and API error responses.

## Database Provider

The app supports both `postgres` and local `sqlite` in development. Choose the provider in `.env.local`:

```bash
DATABASE_PROVIDER=postgres
DATABASE_URL=postgres://leanpm:password@localhost:19666/leanpm
SQLITE_DB_FILE=.data/neoplanner.dev.sqlite
```

For local SQLite development:

```bash
bun run db:push
bun run dev
```

Example `.env.local` values:
- `DATABASE_PROVIDER=sqlite`
- `SQLITE_DB_FILE=.data/neoplanner.dev.sqlite`

For PostgreSQL, keep `DATABASE_PROVIDER=postgres` and set `DATABASE_URL`.

## Local Standalone Build

Build a portable self-contained folder that users can run locally with just Node.js installed (no Bun/npm required):

```bash
bun run build:local
```

This produces `dist/neoplanner-local/` containing the Next.js standalone server, static assets, a pre-initialized SQLite database, launcher scripts, and a generated `.env`.

### Running the standalone build

**Windows:**
```cmd
cd dist\neoplanner-local
run.bat
```

**macOS / Linux:**
```bash
cd dist/neoplanner-local
chmod +x run.sh
./run.sh
```

Then open http://localhost:3000 in your browser.

### What's inside

| Path | Description |
|------|-------------|
| `server.js` | Next.js standalone server |
| `.next/` | Compiled server chunks and static assets |
| `public/` | Public files |
| `data/neoplanner.sqlite` | Pre-initialized SQLite database |
| `.env` | Auto-generated config with SQLite defaults |
| `run.sh` / `run.bat` / `run.ps1` | Platform launcher scripts |

### Configuration

Edit `.env` inside the dist folder to change port, auth secret, or switch to PostgreSQL.

S3-compatible storage is optional for the local version. File attachments will not work without it.
