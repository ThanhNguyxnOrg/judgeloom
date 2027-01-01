<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/logo.svg" />
    <img src="docs/assets/logo.png" alt="JudgeLoom" width="300" />
  </picture>

  # JudgeLoom

  **Full-stack online judge platform: Django control plane, sandboxed Go judge worker, and Next.js web client.**

  [![CI](https://img.shields.io/github/actions/workflow/status/ThanhNguyxnOrg/judgeloom/ci.yml?branch=master&style=for-the-badge&logo=githubactions&logoColor=white&label=CI)](https://github.com/ThanhNguyxnOrg/judgeloom/actions/workflows/ci.yml)
  [![Python](https://img.shields.io/badge/python-3.12%2B-blue.svg?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
  [![Django](https://img.shields.io/badge/django-6.1-092E20.svg?style=for-the-badge&logo=django&logoColor=white)](https://www.djangoproject.com/)
  [![Next.js](https://img.shields.io/badge/next.js-15-000000.svg?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
  [![Go](https://img.shields.io/badge/go-1.27-00ADD8.svg?style=for-the-badge&logo=go&logoColor=white)](https://go.dev/)
  [![PostgreSQL](https://img.shields.io/badge/postgres-16-336791.svg?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
  [![Redis](https://img.shields.io/badge/redis-7-DC382D.svg?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
  [![License](https://img.shields.io/badge/license-AGPL--3.0-brightgreen.svg?style=for-the-badge)](LICENSE)
</div>

<br />

> [!NOTE]
> **JudgeLoom** is a full-stack online judge platform combining a Django Ninja control plane,
> a pull-based Go worker backed by `go-judge` (8 runtimes: `PY3`, `C`, `CPP17`, `CPP20`,
> `JAVA`, `GO`, `JS`, `RUST`), and a Next.js App Router web client under `frontend/`.
> Start with the **[Quickstart](docs/getting-started/quickstart.md)** or browse the
> **[documentation hub](docs/README.md)**.

---

## Live demo screenshots

| Home & judge pipeline | Problem workspace |
| :---: | :---: |
| ![JudgeLoom home and interactive judge pipeline](docs/assets/screenshots/home.png) | ![Problem statement and multi-language code editor](docs/assets/screenshots/problem-workspace.png) |
| **Live contest scoreboard** | **Elo-MMR rating history** |
| ![Live contest problems and scoreboard](docs/assets/screenshots/contest-scoreboard.png) | ![Elo-MMR rating progression chart](docs/assets/screenshots/ratings.png) |

---

## Key features

- **Isolated execution.** Django never runs participant code. Pull-based Go workers lease jobs and run submissions inside `go-judge` with CPU, memory, process, output, and filesystem limits.
- **Eight canonical runtimes.** `PY3`, `C`, `CPP17`, `CPP20`, `JAVA`, `GO`, `JS`, and `RUST` stay aligned across `seed_languages`, `worker/internal/language/profiles.go`, and `docker/Dockerfile.gojudge`.
- **Immutable SHA-256 packages.** Test archives are hashed per file, cached on workers, and safe for deterministic rejudges.
- **Testlib ecosystem.** Inline checkers, validators, interactive checkers, and the `judgeloom-package` authoring CLI with embedded Testlib support.
- **Contest engine.** ICPC, IOI, AtCoder, and ECOO scoring formats, freeze windows, live and virtual participations, and Elo-MMR ratings.
- **Full-stack web client.** Next.js 15 App Router UI with Markdown statements, multi-language code editor, custom stdin runs, live WebSocket verdict streaming, Recharts rating graphs, light/dark themes, and judge administration.
- **Operational hardening.** JWT and session auth, hashed judge tokens, Redis auth, explicit production secret validation, and clean Compose healthchecks.

---

## Architecture

```mermaid
flowchart LR
  U[Browser / API clients] -->|HTTPS / WS| FE[Next.js frontend]
  FE -->|REST + WebSocket| API[Django control plane]
  API --> DB[(PostgreSQL)]
  API --> R[(Redis)]
  API --> C[Celery / Channels]
  W[Go judge worker] -->|pull jobs / report| API
  W -->|auth token| G[go-judge sandbox]
  G --> S[8 runtimes: PY3, C, CPP17, CPP20, JAVA, GO, JS, RUST]
```

Read the full [architecture overview](docs/architecture/overview.md) and [security model](docs/architecture/security.md).

---

## Supported judge runtimes

| Key | Compiler / Runtime | Source file |
| :--- | :--- | :--- |
| `PY3` | `python3` | `main.py` |
| `C` | `gcc -O2 -std=c11 -o main main.c -lm` | `main.c` |
| `CPP17` | `g++ -O2 -std=c++17 -o main main.cpp` | `main.cpp` |
| `CPP20` | `g++ -O2 -std=c++20 -o main main.cpp` | `main.cpp` |
| `JAVA` | `javac` / `java` (OpenJDK 21) | `Main.java` |
| `GO` | `go build -o main main.go` | `main.go` |
| `JS` | `node` | `main.js` |
| `RUST` | `rustc -O -o main main.rs` | `main.rs` |

---

## Quick start

### Docker Compose (full stack)

```bash
git clone https://github.com/ThanhNguyxnOrg/judgeloom.git
cd judgeloom
cp .env.example .env
# Set DJANGO_SECRET_KEY, POSTGRES_PASSWORD, REDIS_PASSWORD,
# GO_JUDGE_AUTH_TOKEN, JUDGELOOM_JUDGE_TOKEN, JUDGELOOM_JUDGE_NAME

docker compose up -d --build
docker compose exec web python manage.py migrate
docker compose exec web python manage.py seed_users
docker compose exec web python manage.py seed_languages
docker compose exec web python manage.py seed_problems
docker compose exec web python manage.py seed_demo   # optional realistic demo data

curl -fsS http://127.0.0.1:8000/api/health/ready
```

- Web UI: <http://127.0.0.1:3000>
- Swagger API: <http://127.0.0.1:8000/api/docs>
- Health: <http://127.0.0.1:8000/api/health/ready>

### Local development (backend + frontend)

```bash
# Backend
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements/base.txt -r requirements/testing.txt
export DJANGO_SECRET_KEY="dev-local-only-secret-key"
python manage.py migrate
python manage.py seed_users
python manage.py seed_languages
python manage.py seed_problems
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000

# Frontend (new terminal)
cd frontend
npm ci
npm run dev
```

---

## Project structure

```text
judgeloom/
├── apps/                 # Domain apps: accounts, problems, contests, submissions, judge, ...
├── config/               # Django settings, URLs, ASGI/WSGI, Celery
├── core/                 # Events, permissions, middleware, cache, shared models
├── worker/               # Go judge worker + judgeloom-package CLI
├── frontend/             # Next.js 15 App Router web client
├── tests/                # Pytest suite
├── docs/                 # Documentation hub, runbooks, and brand assets
├── docker/               # Dockerfiles for web, judge worker, and go-judge
├── docker-compose.yml    # Development full stack
└── docker-compose.prod.yml
```

---

## Quality gates

```bash
pytest -q
ruff check .

cd worker
go vet ./...
go test ./...

cd ../frontend
npm run typecheck
npm run build
npm audit
```

Real sandbox integration (requires Docker + `go-judge`):

```bash
bash worker/scripts/test-sandbox.sh
```

See [Testing](docs/development/testing.md) for the full verification matrix.

---

## Documentation map

| Start | Understand | Operate | Reference |
| :--- | :--- | :--- | :--- |
| [Quickstart](docs/getting-started/quickstart.md) | [Architecture](docs/architecture/overview.md) | [Deployment](docs/operations/deployment.md) | [API](docs/reference/api.md) |
| [Configuration](docs/getting-started/configuration.md) | [Security](docs/architecture/security.md) | [Troubleshooting](docs/operations/troubleshooting.md) | [Package format](docs/reference/package-format.md) |
| [First submission](docs/getting-started/first-submission.md) | [Protocol v1](docs/judge/protocol-v1.md) | [Testing](docs/development/testing.md) | [Glossary](docs/reference/glossary.md) |
| [Package authoring](docs/judge/package-authoring.md) | [Worker runbook](docs/judge/worker.md) | [Contributing](CONTRIBUTING.md) | [Docs hub](docs/README.md) |

---

## Security & license

- Report vulnerabilities privately via [`SECURITY.md`](SECURITY.md).
- Read the [security model](docs/architecture/security.md) before exposing the service publicly.
- `go-judge` is privileged infrastructure: keep it isolated on a dedicated judge host and off public networks.
- Licensed under **AGPL-3.0-or-later**. See [`LICENSE`](LICENSE).
