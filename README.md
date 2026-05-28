<p align="center">
  <a href="#-portugu%C3%AAs"><img src="https://img.shields.io/badge/-PT--BR-39d353?style=for-the-badge&labelColor=0d1117" alt="PT-BR"/></a>
  &nbsp;
  <a href="#-english"><img src="https://img.shields.io/badge/-EN-58a6ff?style=for-the-badge&labelColor=0d1117" alt="EN"/></a>
</p>

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=slice&color=0:0d1117,100:39d353&height=180&section=header&text=tenant-job-orchestrator&fontSize=30&fontColor=ffffff&animation=fadeIn&fontAlignY=42&desc=template%20de%20job%20orchestrator%20multi-tenant%20%C2%B7%20Next.js%20%2B%20Python&descAlignY=68&descSize=14" width="100%" />
</p>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com/?lines=%24+matheus%40devops%3A~%24+tenant-job-orchestrator;%24+Next.js%2016%20admin%20%2B%20worker%20Python%203.12;%24+jobs+s%C3%A3o+linhas+do+Postgres%2C+n%C3%A3o+mensagem;%24+SELECT+FOR+UPDATE+SKIP+LOCKED%20%2B%20Redis+pubsub&font=Fira%20Code&size=18&pause=1200&color=39D353&center=true&vCenter=true&width=720&height=45" />
</p>

<a id="-português"></a>

## PT-BR

```bash
matheus@devops:~$ cat sobre.txt
```

Template mínimo e opinativo de **job orchestrator multi-tenant**: um Next.js admin web + um worker Python, ambos apontando pro mesmo Postgres, com Redis como queue de notificação.

O template é deliberadamente pequeno — uns 50 arquivos source — e vem com um domínio de exemplo (sistema genérico de tickets) pra você ver as peças se mexendo end-to-end. Substitui ou estende o domínio com o que a sua aplicação precisa.

```bash
matheus@devops:~$ ls stack/
```

![TypeScript](https://img.shields.io/badge/-TypeScript-0d1117?style=for-the-badge&logo=typescript&logoColor=39d353) ![Next.js](https://img.shields.io/badge/-Next.js-0d1117?style=for-the-badge&logo=next.js&logoColor=39d353) ![Python](https://img.shields.io/badge/-Python-0d1117?style=for-the-badge&logo=python&logoColor=39d353) ![PostgreSQL](https://img.shields.io/badge/-PostgreSQL-0d1117?style=for-the-badge&logo=postgresql&logoColor=39d353) ![Redis](https://img.shields.io/badge/-Redis-0d1117?style=for-the-badge&logo=redis&logoColor=39d353) ![Drizzle](https://img.shields.io/badge/-Drizzle-0d1117?style=for-the-badge&logo=drizzle&logoColor=39d353) ![Docker](https://img.shields.io/badge/-Docker-0d1117?style=for-the-badge&logo=docker&logoColor=39d353)

```bash
matheus@devops:~$ ls apps/
```

```
tenant-job-orchestrator/
├── apps/
│   ├── web/                  Next.js 16 + Drizzle + Auth.js v5
│   │   ├── src/
│   │   │   ├── app/          UI admin multi-tenant (tenants, tickets, jobs)
│   │   │   ├── lib/          DB, schema, redis, queue helpers
│   │   │   └── auth.*        Login com credenciais + sessão role-scoped
│   │   └── scripts/          seed-user, enqueue-job
│   └── worker/                Python 3.12 — consumer long-running da queue
│       └── src/worker/
│           ├── main.py        Poll loop, dispatch por kind
│           ├── queue.py       Claim, ack, fail (atômico com row-level lock)
│           └── handlers/      Um handler por kind (echo, process_ticket)
└── infra/
    ├── docker-compose.dev.yml  PostgreSQL + Redis pra dev local
    └── db/
        ├── migrations/          4 arquivos SQL, aplicados em ordem
        └── seeds/               Um tenant demo + um admin user
```

```bash
matheus@devops:~$ cat arquitetura.txt
```

```
┌─────────────────────────┐         ┌─────────────────────────┐
│  Next.js web (apps/web) │         │   Python worker         │
│                         │         │   (apps/worker)         │
│  - Credenciais Auth.js  │         │                         │
│  - Páginas tenant-scope │         │  - Polla jobs WHERE     │
│  - Server actions       │         │    status = 'queued'    │
│    enqueuam jobs        │         │  - SELECT … FOR         │
│                         │         │    UPDATE SKIP LOCKED   │
│                         │         │  - Dispatcha por kind   │
└───────┼─────────────────┘         │  - Atualiza status      │
        │                            └────────┬────────────────┘
        │ INSERT INTO jobs                    │ UPDATE jobs
        │                                     │
        ▼                                     ▼
┌──────────────────────────────────────────────┐
│             PostgreSQL                       │
│   tenants, users, user_tenants               │
│   tickets        (domínio de exemplo)        │
│   jobs           (queued / running / done / fail) │
└──────────────────────────────────────────────┘
                            │
                            │ (opcional) pubsub pra wakeup
                            ▼
┌──────────────────────────────────────────────┐
│                Redis                         │
│   Pub channel: jobs:new (acorda o worker)    │
└──────────────────────────────────────────────┘
```

Postgres é source of truth. Redis é *só* canal de pubsub pra wakeup — se Redis cai, o worker volta pra polling. Significa que você nunca perde job num restart do Redis e não precisa de configuração de Redis persistente.

```bash
matheus@devops:~$ cat por-que-existe.txt
```

Construí variantes desse stack três vezes antes de padronizar. Os padrões que sempre voltam:

- **Um Postgres, dois apps.** Um admin web e um worker, compartilhando tabelas — sem microservice, sem message broker como source of truth.
- **Multi-tenant from row zero.** Toda linha que pertence a um tenant carrega `tenant_id`. RLS é opcional; o escopo é feito na camada de query (veja `src/lib/scope.ts`).
- **Jobs são linhas, não mensagem.** Uma tabela `jobs` com `status` + `result` + `error`. Inserir uma linha enfileira; atualizar status é o lifecycle inteiro. `SELECT ... FOR UPDATE SKIP LOCKED` te dá workers paralelos seguros com zero infra.
- **Handlers são funções puras.** O diretório `handlers/` do worker tem um arquivo por kind de job. Adicionar kind novo = adiciona arquivo + registra. Sem DAG, sem framework abstrato de "task graph".

```bash
matheus@devops:~$ ./quick-start.sh
```

Pré-requisitos: Node 22+, Python 3.12+, Docker (pro Postgres + Redis), pnpm.

```bash
# 1. Sobe Postgres + Redis
cd infra
docker compose -f docker-compose.dev.yml up -d
cd ..

# 2. Aplica migrations + semeia dado demo
bash infra/db/apply-migrations.sh

# 3. Web
cd apps/web
cp ../../.env.example .env.local
# preenche NEXTAUTH_SECRET (openssl rand -base64 32)
pnpm install
pnpm dev   # http://localhost:3000

# 4. Worker (terminal separado)
cd apps/worker
python -m venv .venv && source .venv/bin/activate
pip install -e .
cp ../../.env.example .env
python -m worker.main
```

Loga em `http://localhost:3000/login` com a credencial semeada (impressa pelo `apply-migrations.sh`). Cria um ticket pela UI — um job `process_ticket` é enfileirado — o worker pega — o ticket vai pra `resolved`.

```bash
matheus@devops:~$ cat extending.txt
```

Pra adicionar um kind novo de job:

1. Adiciona um handler em `apps/worker/src/worker/handlers/<kind>.py` com uma função única `handle(payload: dict) -> dict | None`.
2. Registra em `apps/worker/src/worker/handlers/__init__.py`.
3. Enqueue de qualquer lugar com `INSERT INTO jobs (tenant_id, kind, payload) VALUES (?, '<kind>', '{...}')`.

Pra adicionar um domínio novo (substituindo o sistema de tickets de exemplo):

1. Adiciona uma migration em `infra/db/migrations/` pras suas tabelas.
2. Adiciona definições de tabela Drizzle em `apps/web/src/lib/schema.ts`.
3. Adiciona páginas em `apps/web/src/app/(app)/<seu-dominio>/`.
4. Adiciona handlers se seu domínio tem trabalho async.

```bash
matheus@devops:~$ cat o-que-NAO-e.txt
```

- **Não é sistema de SaaS billing/metering.** Só multi-tenancy e queue.
- **Não é workflow engine.** Sem DAG, sem retry-com-backoff out of the box (adiciona se precisa).
- **Não é boilerplate production-ready.** É template — vai querer adicionar logging estruturado, rate limit, policies RLS, observability, seu provider de auth, etc.
- **Não é opinativo sobre seu domínio.** A tabela `tickets` é exemplo. Deleta.

```bash
matheus@devops:~$ cat LICENSE
```

MIT. Veja [LICENSE](LICENSE).

```bash
matheus@devops:~$ contact
```

[![LinkedIn](https://img.shields.io/badge/-LinkedIn-0d1117?style=for-the-badge&logo=linkedin&logoColor=39d353)](https://www.linkedin.com/in/matheus-henrique-prates-586328234/)
[![Email](https://img.shields.io/badge/-Email-0d1117?style=for-the-badge&logo=gmail&logoColor=39d353)](mailto:mathues12398henrique@gmail.com)

```bash
matheus@devops:~$ _
```

---

<a id="-english"></a>

## EN

```bash
matheus@devops:~$ cat about.txt
```

A minimal, opinionated template for a **multi-tenant job orchestrator**: a Next.js admin web app + a Python worker, both pointing at the same PostgreSQL database, with Redis as the wakeup pubsub channel.

The template is deliberately small — about 50 source files — and ships with one example domain (a generic ticketing system) so you can see the moving parts working end-to-end.

```bash
matheus@devops:~$ ls stack/
```

![TypeScript](https://img.shields.io/badge/-TypeScript-0d1117?style=for-the-badge&logo=typescript&logoColor=39d353) ![Next.js](https://img.shields.io/badge/-Next.js-0d1117?style=for-the-badge&logo=next.js&logoColor=39d353) ![Python](https://img.shields.io/badge/-Python-0d1117?style=for-the-badge&logo=python&logoColor=39d353) ![PostgreSQL](https://img.shields.io/badge/-PostgreSQL-0d1117?style=for-the-badge&logo=postgresql&logoColor=39d353) ![Redis](https://img.shields.io/badge/-Redis-0d1117?style=for-the-badge&logo=redis&logoColor=39d353) ![Drizzle](https://img.shields.io/badge/-Drizzle-0d1117?style=for-the-badge&logo=drizzle&logoColor=39d353) ![Docker](https://img.shields.io/badge/-Docker-0d1117?style=for-the-badge&logo=docker&logoColor=39d353)

```bash
matheus@devops:~$ cat architecture.txt
```

PostgreSQL is the source of truth. Redis is *only* used as a wakeup pubsub channel — if Redis is down, the worker falls back to polling. This means you never lose a job to a Redis restart and you don't need persistent Redis configuration.

Patterns that keep coming back:

- **One Postgres, two apps.** A web admin and a worker, sharing tables — no microservices, no message broker as source of truth.
- **Multi-tenant from row zero.** Every row carries `tenant_id`. RLS is optional; scoping is done in the query layer.
- **Jobs are rows, not messages.** A `jobs` table with `status` + `result` + `error`. `SELECT ... FOR UPDATE SKIP LOCKED` gives you safe parallel workers with zero infrastructure.
- **Handlers are plain functions.** One file per job kind. Add a file + register it. No DAGs, no abstract "task graph" frameworks.

```bash
matheus@devops:~$ ./quick-start.sh
```

Prereqs: Node 22+, Python 3.12+, Docker (for Postgres + Redis), pnpm.

```bash
# 1. Spin up Postgres + Redis
cd infra && docker compose -f docker-compose.dev.yml up -d && cd ..

# 2. Apply migrations + seed demo data
bash infra/db/apply-migrations.sh

# 3. Web
cd apps/web
cp ../../.env.example .env.local
pnpm install && pnpm dev   # http://localhost:3000

# 4. Worker (separate terminal)
cd apps/worker
python -m venv .venv && source .venv/bin/activate
pip install -e .
cp ../../.env.example .env
python -m worker.main
```

```bash
matheus@devops:~$ cat extending.txt
```

**Add a new job kind:** handler at `apps/worker/src/worker/handlers/<kind>.py`, register in `__init__.py`, enqueue via `INSERT INTO jobs`.

**Add a new domain (replace tickets):** migration in `infra/db/migrations/`, Drizzle defs in `apps/web/src/lib/schema.ts`, pages in `apps/web/src/app/(app)/<domain>/`, handlers for async work.

```bash
matheus@devops:~$ cat what-this-is-NOT.txt
```

- **Not a SaaS billing/metering system.** Just multi-tenancy and a job queue.
- **Not a workflow engine.** No DAGs, no retries-with-backoff out of the box.
- **Not a production-ready boilerplate.** Add structured logging, rate limit, RLS, observability, your own auth provider.
- **Not opinionated about your domain.** The `tickets` table is an example. Delete it.

```bash
matheus@devops:~$ cat LICENSE
```

MIT. See [LICENSE](LICENSE).

```bash
matheus@devops:~$ contact
```

[![LinkedIn](https://img.shields.io/badge/-LinkedIn-0d1117?style=for-the-badge&logo=linkedin&logoColor=39d353)](https://www.linkedin.com/in/matheus-henrique-prates-586328234/) [![Email](https://img.shields.io/badge/-Email-0d1117?style=for-the-badge&logo=gmail&logoColor=39d353)](mailto:mathues12398henrique@gmail.com)

```bash
matheus@devops:~$ _
```

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:39d353,100:0d1117&height=120&section=footer" width="100%" />
</p>
