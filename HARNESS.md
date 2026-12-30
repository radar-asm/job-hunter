# Job Hunter — Harness

## 1. Setup y arranque

Requisitos: **Node >= 22** y **npm**.

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar .env (credenciales SMTP para email; opcional DB path)
#    El archivo .env ya viene en el repo (credenciales Gmail + SMTP).
#    Variables usadas por el servicio de email:
#      SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS
#    DB por defecto: job-hunter.db (override con JOB_HUNTER_DB)

# 3. Perfil del navegador (persistente, ya incluido en .browser-profile/)
#    Se usa automaticamente por el wrapper; no hace falta crear nada.

# 4. Verificar sesion del browser y dependencias
npm run browser -- status
npm run browser -- doctor

# 5. Tests y typecheck
npm test
npm run typecheck
```

El wrapper del browser es `npm run browser -- <command>`. Comandos principales:

- `open <url> [--headed|--headless]` — lanzar browser (headed por defecto) e inyectar bloqueo de trackers.
- `goto <url> [--tab <name>]` — navegar (imprime el site guide si el dominio esta soportado).
- `tab-new <url> --name <name>` / `tab-list` / `tab-close <name|id>`.
- `exec <cmd> [args...] [--tab <n>]` — passthrough a agent-browser: `eval`, `press`, `click`, `fill`, `type`, `snapshot`, `find`, `keyboard`, `wait`, `screenshot`, `read`, `batch`, etc.
- `download <selector> <path> [--timeout ms] [--tab <n>]`.
- `wait-dom [--timeout <ms>]`.
- `close | close-all`, `save-state <path> | load-state <path>`, `status`, `doctor`, `guides`, `guide-for <domain>`, `contribute`.

Workflows (todos con `npm run <cmd> -- ...`):

- **Discovery de empleos**: `npm run jobs -- discover "<query>"` (`--source remotive|remoteok|all`).
- **Preflight anti-spam (acciones)**: `npm run actions -- can-contact --channel easy_apply|email|external_form --target-type job_url|recipient_email --target-key <value>`; registrar resultado: `npm run actions -- record-action <id> --status sent|submitted|failed|unknown [--evidence <value>]`.
- **Email (SMTP + tracking)**: `npm run email -- send --to <email> --company <name> --role <title> --subject <subject> --body <body> [--job-url <url>] [--company-key <domain>]`.
- **Candidate data**: `src/candidate/profile.md` y `CV.pdf` (ignorados por git).

Base de datos: SQLite local (`job-hunter.db`; override con `JOB_HUNTER_DB`). Es la fuente de verdad para `jobs` (descubrimiento) y `actions` (reservas y resultados).

## 2. Capacidades

- **Navegacion autonoma en el navegador web** (headed, con perfil persistente `.browser-profile/`): abrir/goto, snapshots, clicks, fills, eval JS, busquedas por texto/rol, screenshots, downloads, esperas de DOM. Se pueden operar LinkedIn, Gmail, Indeed, Google, Mercado Libre, etc. (site guides se listan con `npm run browser -- guides`).
- **Discovery de ofertas** desde Remotive/Remote OK, con normalizacion, deduplicacion y persistencia en SQLite.
- **Evaluacion de ajuste (job matching)**: comparacion manual/agente del perfil local (`src/candidate/profile.md`) contra ofertas; no hay score automatico.
- **Aplicaciones** por canal: LinkedIn Easy Apply (flujo de dialogos de formulario), ATS externos, y emails a reclutadores — siempre con preflight anti-spam (`can-contact`) y registro del resultado (`record-action`).
- **Envio de emails** via SMTP (Nodemailer) con el servicio en `src/email/` (credenciales en `.env`).
- **Gestion de tabs** (nuevas, listas, cierres) y respaldo/restauracion de auth state (`save-state`/`load-state`).
- **Skills de routing** (ver `AGENTS.md`): `daily`, `discovery`, `job-matching`, `apply`, `cold-outreach`, `email`, `browser-automation`, `profile`, `strategy`, `db`, `typescript`, `testing-best-practices`, `incident-capture`.

Limitaciones explicitas (no automatizar): no hay discovery automatica de LinkedIn, ni adapters ATS, ni dashboards, ni ejecucion programada (cron); el flujo diario es manual (`daily`).
