"use client";

import type { PipelineTiming as Timing } from "@/lib/types";

export function PipelineTimingDisplay({ timing }: { timing: Timing }) {
  const rows = [
    ["Permission compile", timing.permission_compile_ms],
    ["Entry point", timing.entry_point_ms],
    ["BFS traversal", timing.bfs_ms],
    ["Fetch nodes", timing.fetch_nodes_ms],
    ["Zone 2 inject", timing.zone2_inject_ms],
    ["Check 1 — Isolation", timing.check1_isolation_ms],
    ["Check 2 — Compliance", timing.check2_compliance_ms],
    ["Check 3 — Permission", timing.check3_permission_ms],
    ["Check 4 — Temporal", timing.check4_temporal_ms],
    ["Check 5 — Derivability", timing.check5_derivability_ms],
    ["Assemble", timing.assemble_ms],
  ];

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="font-semibold text-slate-800">Pipeline timing</h3>
        <span className="text-lg font-bold text-indigo-600">{timing.total_ms}ms</span>
      </div>
      <p className="mb-3 text-xs text-slate-500">Zero LLM calls · Deterministic</p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-3">
        {rows.map(([label, ms]) => (
          <div key={label} className="flex justify-between text-slate-600">
            <span>{label}</span>
            <span className="font-mono text-slate-800">{ms}ms</span>
          </div>
        ))}
      </div>
    </div>
  );
}
