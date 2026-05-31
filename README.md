# BRAHMO Rules Engine

Deterministic knowledge-graph pipeline for the BRAHMO assessment: **BFS upward traversal → Zone 2 injection → 5 sequential checks → annotated candidate set**. Zero LLM usage.

**Stack:** Next.js (App Router) · TypeScript · Tailwind CSS · Supabase (PostgreSQL)

## Quick start

### 1. Install dependencies

```bash
cd brahmo-rules-engine
npm install
```

### 2. Supabase setup

1. Create a free project at [supabase.com](https://supabase.com).
2. In the SQL Editor, run **`supabase/schema.sql`** then **`supabase/seed.sql`**.
3. Verify:
   ```sql
   SELECT COUNT(*) FROM knowledge_nodes;  -- 50
   SELECT COUNT(*) FROM users;            -- 7
   ```
4. Copy `.env.example` to `.env.local` and add your project URL and anon key.

### 3. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Without Supabase credentials, the app uses in-repo **fixtures** (same seed data) so you can demo and test offline.

### 4. Run tests

```bash
npm test
```

## API

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/users` | List active users |
| `POST` | `/api/pipeline` | Run pipeline for a user |

**POST /api/pipeline** body:

```json
{
  "userId": "U-PRIYA",
  "skipZone2": false
}
```

Returns funnel counts, timing breakdown, reachable levels, and `candidate_set` with metadata.

## Pipeline modules

| Module | Role |
|--------|------|
| `permissionCompiler` | O(1) `{level → can_read, can_write}` per session |
| `entryPointResolver` | Map role + department → DAG entry |
| `bfsTraversal` | Upward FIFO BFS with visited set |
| `zone2Injector` | Add `zone = 2` global nodes after BFS |
| `fiveCheckFilter` | Isolation → Compliance → Permission → Temporal → Derivability |
| `candidateAssembler` | Annotate survivors with distance + compression hint |
| `runPipeline` | Orchestrates full flow with timing |

## Demo scenarios

1. **Nurse Priya** (`U-PRIYA`) — VIEWER, L10, Ortho Ward: small ortho + global set; no cardiology/admin/MNPI.
2. **Dr. Vikram** (`U-VIKRAM`) — HOD, L4: more nodes than Priya (e.g. budget `N-O11`).
3. **Silent exclusion** — Priya’s response has no errors and no cross-department leakage.
4. **Zone 2** — Toggle “Skip Zone 2 injection” to show missing drug-safety globals (e.g. `N-G01`).
5. **Surprise user** — **Pharmacist Ravi** (`U-RAVI`) or **Dr. Sunita** (`U-SUNITA`) work without code changes.

Use **Compare Priya / Vikram / Suresh** for side-by-side funnel metrics.

## Project structure

```
brahmo-rules-engine/
├── supabase/
│   ├── schema.sql
│   └── seed.sql
├── src/
│   ├── pipeline/          # Core rules engine
│   ├── app/api/           # REST endpoints
│   ├── components/        # UI
│   └── lib/               # Types, Supabase, data loader
├── docs/architecture.md
└── README.md
```

## Documentation

See [docs/architecture.md](docs/architecture.md) for design decisions, security model, and scalability notes.

## License

Assessment submission — Supra Hospital demo data is fictional.
