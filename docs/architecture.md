# Architecture — BRAHMO Rules Engine

## Overview

The Rules Engine (L2) answers one question: **which knowledge nodes may this user see right now?** It does not call an LLM. Every step is deterministic pass/fail filtering.

```
User profile
    → Permission Compiler (once per run)
    → Entry Point Resolver
    → BFS (hierarchy DAG, upward)
    → Fetch nodes at reachable levels
    → Zone 2 Injector
    → 5-Check Sequential Filter
    → Candidate Set Assembler
    → JSON candidate_set
```

Downstream systems (Composition Agent) consume `candidate_set`; this assessment stops there.

## Data model

- **`hierarchy_levels`** — 15-level DAG; `parent_ids[]` supports multi-parent nodes (e.g. Post-TKR → Ortho + Surgery).
- **`knowledge_nodes`** — Content attached to a hierarchy level; `zone` 1 = addressed, 2 = global, 3 = floating.
- **`users`** — `role`, `ceiling_level`, `department`, `compliance_clearance[]` drive all checks.

Traversal is on **hierarchy levels**, not node-to-node edges. Node `edges` table models relationships for future use; reachability is structural via department DAG.

## Permission compilation

Compiled once per pipeline run into `Record<level_number, { can_read, can_write }>`:

| Role | Read | Write |
|------|------|-------|
| VIEWER | `level >= ceiling` | never |
| EDITOR | `level >= ceiling` | `level >= write_ceiling` |
| HOD | all levels | `level >= ceiling` |
| ADMIN | all | all |
| QUALITY | same as EDITOR | same as EDITOR |
| AUDITOR | `level >= ceiling` | never |

Check 3 uses `canReadLevel(permissions, node.hierarchy_level)` — **O(1)** per node, no per-node DB round-trips.

Lower `level_number` = higher in org (L1 Hospital … L12 Patient). A VIEWER at L10 cannot read L5 HOD decisions because `5 >= 10` is false.

## Entry point resolution

| Role | Strategy |
|------|----------|
| ADMIN | Hospital root `HL-01` |
| HOD | Shallowest hierarchy level for `user.department` with `level_number >= ceiling` |
| VIEWER/EDITOR | Exact match: `department` + `level_number === ceiling_level` (e.g. Priya → `HL-10-ORTHO-W`) |
| pharmacy/quality (no dept level) | Fallback to `HL-GLOBAL` |

This keeps BFS scoped to the user’s branch without hardcoding user IDs.

## BFS traversal

- **Direction:** upward (child → parents via `parent_ids`).
- **Queue:** FIFO; **visited** set prevents duplicate processing on multi-parent joins and accidental cycles.
- **Output:** `reachableLevelIds` + `distanceMap` (hops from entry).

Priya from Ortho Ward reaches Ortho chain + Clinical + Hospital; not Cardiology/Medicine/Paeds.

## Zone 2 injection

After BFS node fetch, all `zone === 2` nodes are unioned into the working set. Globals (drug safety, ID rules) apply to every session but still pass through all five checks (MNPI, ceiling, derivability, etc.).

Position: **after BFS, before checks** — required by assessment.

## Five-check filter (sequential)

Each check receives only the previous check’s survivors.

1. **Isolation** — `org_id === user.org_id`
2. **Compliance** — exclude nodes whose `compliance_tags` contain MNPI/PHI/CONFIDENTIAL not in `user.compliance_clearance`
3. **Permission** — compiled O(1) read check on `hierarchy_level`
4. **Temporal** — exclude `SUPERSEDED` / `EXPIRED`; exclude if `valid_until < now`
5. **Derivability** — exclude `derivability_score >= org.config.derivability_threshold` (default 0.7)

**Why sequential:** A compliance failure must not reach permission logic; ordering matches security narrative and assessment spec.

**Silent exclusion:** Unauthorized nodes are omitted from the response — no 403, no “N hidden” counts.

## Candidate assembly

Each survivor is annotated:

- `distance_from_entry` — from BFS `distanceMap` relative to entry level
- `compression_hint` — `FULL` (0–1 hops), `COMPRESSED` (2), `CONSTRAINT_ONLY` (3+)

## Security & GAP 5

Production should push checks 1–4 into SQL `WHERE` / RLS so restricted rows never cross the network. This demo loads org-scoped rows server-side then filters in process — acceptable for 50 nodes; documented tradeoff.

Surprise users (Ravi, Sunita) work because behavior is **profile-driven**, not role `switch` hardcoding.

## Scalability

Pipeline cost scales with **reachable subgraph + zone-2 globals**, not total graph size (842 vs 15,000 nodes). At chain scale:

- Index `org_id`, `hierarchy_level_id`, `zone`, `compliance_tags` (GIN)
- Precomputed `derivability_score` (batch job, not query-time LLM)
- Permission compile once per session; BFS bounded by user depth

## Testing

Vitest covers permission compiler, BFS (multi-parent, isolation), five filters, and end-to-end `runPipeline` per user — including Zone 2 toggle and Pharmacist fallback.

## UI

Next.js client calls `/api/pipeline`; funnel bars, DAG reachability, candidate table grouped by type, and three-user comparison table support demo script scenarios 1–4.
