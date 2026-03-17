# Noviplan

Noviplan is a minimalist project management system: workspaces, projects, Kanban board, backlog, sprints, task estimates, time tracking, and tags.

The application includes an **MCP (Model Context Protocol) server** so that IDE clients (e.g. Cursor, Claude Code) can connect to your account and access workspaces, projects, tasks, and sprints via tools. Enable MCP in the sidebar (“Enable MCP”), generate a token, and configure your IDE with the server URL and Bearer token. The MCP API is served at `/api/mcp` and uses token-based authentication (no browser session required).

## License

Noviplan is free software; you can redistribute it and/or modify it under the terms of the **GNU Lesser General Public License** as published by the Free Software Foundation; either version 2.1 of the License, or (at your option) any later version.

Noviplan is distributed in the hope that it will be useful, but **WITHOUT ANY WARRANTY**; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the [GNU Lesser General Public License](https://www.gnu.org/licenses/lgpl-2.1.html) for more details.

You should have received a copy of the GNU Lesser General Public License along with this program; if not, write to the Free Software Foundation, Inc., 51 Franklin Street, Fifth Floor, Boston, MA 02110-1301 USA.

The full license text is in the file [LICENSE](LICENSE) in this distribution.

## Getting the source

The source code is available in this repository. Clone it with Git:

```bash
git clone <repository-url>
cd noviplan
```

## Requirements

- [Node.js](https://nodejs.org/) (LTS recommended)
- [Bun](https://bun.sh/) (for development; or use npm/pnpm)
- PostgreSQL or SQLite (for the database)

## Building and running

**Быстрый просмотр без отдельной БД:** оставьте в `.env.local` значение `DATABASE_PROVIDER=sqlite` — тогда **не нужно устанавливать или запускать PostgreSQL**. Используется файл SQLite (по умолчанию `.data/noviplan.dev.sqlite`). Один раз выполните `bun run db:push` (или `npx drizzle-kit push`), затем `bun run dev` — и можно заходить в проект.

Install dependencies:

```bash
bun install
```

Configure the environment. Copy `.env.example` to `.env.local` and set at least:

- `DATABASE_URL` (PostgreSQL) or `DATABASE_PROVIDER=sqlite` and `SQLITE_DB_FILE`
- `AUTH_SECRET` for session encryption

Push the database schema:

```bash
bun run db:push
```

Start the development server:

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Configuration

| Variable | Description |
|----------|-------------|
| `DATABASE_PROVIDER` | `postgres` or `sqlite` |
| `DATABASE_URL` | PostgreSQL connection string (when using postgres) |
| `SQLITE_DB_FILE` | Path to SQLite file (e.g. `.data/noviplan.dev.sqlite`) when using sqlite |
| `AUTH_SECRET` | Secret for NextAuth.js (generate a random string) |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Optional Google OAuth |
| `S3_*` | Optional S3-compatible storage for file attachments |

## MCP server

Noviplan exposes an **MCP (Model Context Protocol)** server so that compatible IDE clients can use your workspaces, projects, tasks, and sprints as tools (list, create, update, move tasks, etc.).

1. Log in to Noviplan in the browser.
2. In the sidebar, open the user menu and choose **Enable MCP**.
3. Generate an MCP token and copy the client configuration (URL + Bearer token).
4. Add the server to your IDE’s MCP settings (e.g. Cursor or Claude Code) using the provided URL and token.

The server endpoint is `https://<your-noviplan-host>/api/mcp`. Authentication is by Bearer token only; the token is tied to your user account. You can rotate or revoke the token from the same MCP settings in the sidebar.

## Localization

The UI supports Russian (`ru`) and English (`en`). Change the language from the auth pages or the workspace sidebar. The chosen locale is stored in the `noviplan-locale` cookie and is used by the UI and API.

## Standalone build

To build a self-contained directory that runs with only Node.js (no Bun/npm needed):

```bash
bun run build:local
```

This creates `dist/noviplan-local/` with the Next.js standalone server, static assets, a pre-initialized SQLite database, and launcher scripts.

**Windows:** `cd dist\noviplan-local` then `run.bat`  
**macOS/Linux:** `cd dist/noviplan-local`, `chmod +x run.sh`, then `./run.sh`

Then open http://localhost:3000. You can edit `.env` in that folder to change the port or switch to PostgreSQL. S3 is optional; attachments will not work without it.

## Documentation

For build scripts, environment variables, and project layout, see the source tree and `package.json` scripts.

## Reporting bugs

Please report bugs and suggest improvements through the project’s issue tracker or the usual channel for this distribution.
