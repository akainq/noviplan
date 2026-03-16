import { mkdirSync, cpSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const STANDALONE = path.join(ROOT, '.next', 'standalone');
const STATIC = path.join(ROOT, '.next', 'static');
const PUBLIC = path.join(ROOT, 'public');
const DIST_BASE = path.join(ROOT, 'dist', 'neoplanner-local');

function die(msg: string): never {
  console.error(`[pack] ERROR: ${msg}`);
  process.exit(1);
}

function copyDir(src: string, dest: string) {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true, dereference: true, force: true });
}

if (!existsSync(STANDALONE)) {
  die('.next/standalone not found. Run `bun run build` first.');
}

if (existsSync(DIST_BASE)) {
  rmSync(DIST_BASE, { recursive: true, force: true });
}

console.log('[pack] Copying standalone server...');
copyDir(STANDALONE, DIST_BASE);

console.log('[pack] Copying static assets...');
copyDir(STATIC, path.join(DIST_BASE, '.next', 'static'));

if (existsSync(PUBLIC)) {
  console.log('[pack] Copying public files...');
  copyDir(PUBLIC, path.join(DIST_BASE, 'public'));
}

console.log('[pack] Creating data directory...');
mkdirSync(path.join(DIST_BASE, 'data'), { recursive: true });

console.log('[pack] Applying SQLite schema...');
const sqliteFile = path.join(DIST_BASE, 'data', 'neoplanner.sqlite');
try {
  execSync(
    `npx drizzle-kit push --dialect=sqlite --schema=./src/db/schema/sqlite/index.ts --url="${sqliteFile}"`,
    { cwd: ROOT, stdio: 'inherit', env: { ...process.env, DATABASE_PROVIDER: 'sqlite' } },
  );
} catch {
  console.warn('[pack] WARNING: Could not pre-apply SQLite schema. User will need to run db:push manually.');
}

console.log('[pack] Writing .env...');
const envContent = `\
DATABASE_PROVIDER=sqlite
SQLITE_DB_FILE=./data/neoplanner.sqlite
AUTH_SECRET=${randomSecret()}
AUTH_URL=http://localhost:3000
PORT=3000
HOSTNAME=0.0.0.0
`;
writeFileSync(path.join(DIST_BASE, '.env'), envContent);

console.log('[pack] Writing launcher scripts...');
writeLaunchers(DIST_BASE);

console.log(`[pack] Done! Output: dist/neoplanner-local/`);
console.log('[pack] To run: cd dist/neoplanner-local && ./run.sh  (or run.bat on Windows)');

function randomSecret(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString('base64url');
}

function writeLaunchers(dir: string) {
  const shContent = `\
#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  echo "ERROR: .env file not found. Copy .env.example and configure it."
  exit 1
fi

export $(grep -v '^#' .env | xargs)

echo "Starting NeoPlanner on http://\${HOSTNAME:-0.0.0.0}:\${PORT:-3000} ..."
exec node server.js
`;

  const batContent = `\
@echo off
cd /d "%~dp0"

if not exist ".env" (
  echo ERROR: .env file not found. Copy .env.example and configure it.
  exit /b 1
)

for /f "usebackq tokens=* eol=#" %%a in (".env") do set "%%a"

echo Starting NeoPlanner on http://%HOSTNAME%:%PORT% ...
node server.js
`;

  const ps1Content = `\
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Test-Path ".env")) {
  Write-Error ".env file not found. Copy .env.example and configure it."
  exit 1
}

Get-Content ".env" | ForEach-Object {
  if ($_ -and -not $_.StartsWith("#")) {
    $parts = $_.Split("=", 2)
    if ($parts.Length -eq 2) {
      [System.Environment]::SetEnvironmentVariable($parts[0].Trim(), $parts[1].Trim(), "Process")
    }
  }
}

Write-Host "Starting NeoPlanner on http://\${env:HOSTNAME}:\${env:PORT} ..."
node server.js
`;

  writeFileSync(path.join(dir, 'run.sh'), shContent, { mode: 0o755 });
  writeFileSync(path.join(dir, 'run.bat'), batContent);
  writeFileSync(path.join(dir, 'run.ps1'), ps1Content);
}
