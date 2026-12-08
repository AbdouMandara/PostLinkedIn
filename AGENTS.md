# front_plus_back

Two independent apps in one repo. Run every command from inside the relevant directory — there is no root tooling, no root `package.json`, and no shared CI.

## Back-end (`Back-end/`) — Django 6.1 + Django REST Framework

- Python 3.12. A venv already exists at `Back-end/venv`. Activate it before any Django command:
  `source venv/bin/activate`
- Install/repair deps: `pip install -r requirements.txt`
- Env: `Back-end/.env` defines `SECRET_KEY` (gitignored). `core/settings.py` loads it via `python-dotenv` — never commit `.env`.
- Settings module: `core.settings`. Database: sqlite (`db.sqlite3`, gitignored).
- URLs: admin at `/admin/`; API mounted at `/api/posts/` → `posts/urls.py`. The `posts` app is registered but **empty** (stub `models.py`, `views.py`, `urls.py`, `tests.py`) — no endpoints exist yet.
- Commands:
  - `python manage.py runserver` — dev server (port 8000)
  - `python manage.py test` — Django test runner
  - `python manage.py makemigrations posts` / `python manage.py migrate`
  - `python manage.py createsuperuser` / `python manage.py shell`
- `DEBUG = True`, `ALLOWED_HOSTS = []` — dev-only settings.

## Front-end (`Front-end/`) — React 19 + TypeScript + Vite

- `node_modules` is already installed; do not commit it (`node_modules` is gitignored).
- `npm run dev` — Vite dev server with HMR
- `npm run build` — `tsc -b && vite build` (typecheck, then build)
- `npm run lint` — ESLint (flat config in `eslint.config.js`)
- `npm run preview` — preview the production build
- React Compiler is enabled via `@vitejs/plugin-react` + `@rolldown/plugin-babel` (`reactCompilerPreset()`); per `Front-end/README.md` it noticeably slows dev/build.
- Tailwind CSS via `@tailwindcss/vite`. TS configs: `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`.
- No `test` script — no frontend tests are configured.

## Repo conventions

- Single `main` branch. No CI workflows, no pre-commit config, no `opencode.json`, no existing `AGENTS.md` before this one.
- Update this file when commands, layout, or tooling change; delete anything that stops being true.