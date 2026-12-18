# Running Perpetuo (MVP)

Node 22 or later. All commands run from the repository root.

## Install and test

```bash
npm install
npx playwright install chromium   # once, for the browser tests
npm test                          # server tests (vitest)
npm run typecheck                 # server, scripts and tests
npm run typecheck -w @perpetuo/web
npx playwright test               # builds the web app and walks through all five screens
```

## Local development

```bash
export COOKIE_SECRET=$(openssl rand -hex 32)
npm run dev                       # API on http://localhost:3000
npm run dev -w @perpetuo/web      # front end on http://localhost:5173, proxies /api to the API
```

Create a few codes to sign in with (see below), pointing `--db` at `./data/perpetuo.db`.

## Environment

| Variable | Default | Meaning |
|---|---|---|
| `COOKIE_SECRET` | (required) | At least 32 characters. Signs the session cookie. Keep it out of the repo. |
| `PORT` | `3000` | Port to listen on. |
| `HOST` | `127.0.0.1` | Address to listen on (`0.0.0.0` in the container). |
| `DB_PATH` | `./data/perpetuo.db` | SQLite file. |
| `STATIC_DIR` | `web/dist` | Built front end. |
| `TRUST_PROXY` | (off) | Address of the reverse proxy in front of the app, e.g. `127.0.0.1` or `172.17.0.1`, so failed-code limits apply per participant and not to everyone behind the proxy. |
| `COOKIE_PATH` | `/` | Path the sign-in cookie is limited to. Set it to the path the app is served under, e.g. `/perpetuo/`. |
| `NODE_ENV` | | `production` makes the cookie `Secure`, so the site must be served over HTTPS. |

The sign-in cookie is a session cookie: it ends when the browser closes, and participants come back with their code.

## Admin scripts

All scripts take `--db <file>` (default `DB_PATH`). In the container, run them with
`docker exec -it <container> npx tsx scripts/<name>.ts ...`.

**Invitation codes.** The first `--testers` codes are marked as tester codes. The list is written to a file
outside the repository. Nothing records who receives which code.

```bash
npx tsx scripts/gen-codes.ts --count 60 --testers 3 --out ~/perpetuo-codes.csv
```

**Texts (the agent log).** Participants only see a text once it is approved or edited.

```bash
npx tsx scripts/texts.ts add --kind simpler_briefing --author-type human --author "Author Name" --file content/simpler-briefing.en.md
npx tsx scripts/texts.ts decide --id 1 --status approved --approver "Milena Amaral"
npx tsx scripts/texts.ts decide --id 2 --status edited --approver "Milena Amaral" --final-file corrected.md
npx tsx scripts/texts.ts list
```

**Export.** One wide row per participant who gave consent, plus the events and the texts.
Tester codes are included with `is_tester = 1` unless you pass `--exclude-testers`.

```bash
npx tsx scripts/export.ts --format csv --out ./export --exclude-testers
npx tsx scripts/export.ts --format json --out ./export
```

## Docker

```bash
docker build -t perpetuo .
docker run -d --name perpetuo -p 127.0.0.1:3000:3000 \
  -e COOKIE_SECRET=... -e TRUST_PROXY=172.17.0.1 \
  -v perpetuo-data:/data perpetuo
```

Put a reverse proxy with HTTPS in front of it. Back up the `perpetuo-data` volume (the SQLite file).

## Required: no IP addresses in the proxy logs

The app never stores IP addresses, but a reverse proxy does by default. Its access log has the client IP and a
timestamp for each request, and those timestamps match `consented_at` and the `events` times in the export, so a
code could be linked to an IP address. Before any participant uses the site, turn access logging off for this site,
or log without the client address. For nginx:

```nginx
server {
    server_name perpetuo.example.org;
    access_log off;
    # error_log keeps client IPs for some errors; keep it at "crit" or point it to /dev/null
    error_log /var/log/nginx/perpetuo-error.log crit;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header Host $host;
    }
}
```

Check the same for any load balancer, CDN or hosting dashboard in front of the server.

## Serving under a path

The front end uses relative URLs, so the app can also run under a path of another site, e.g.
`https://example.org/perpetuo/`. Set `COOKIE_PATH=/perpetuo/` so the cookie is only sent to Perpetuo, and add
two locations to that site's HTTPS server block. `^~` stops regex locations of the other site from taking the
assets, and both locations keep the client address out of the logs:

```nginx
location = /perpetuo {
    access_log off;
    return 301 /perpetuo/;
}
location ^~ /perpetuo/ {
    access_log off;
    error_log /var/log/nginx/perpetuo-error.log crit;
    proxy_pass http://127.0.0.1:3100/;   # the trailing slash strips /perpetuo before the request reaches the app
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

