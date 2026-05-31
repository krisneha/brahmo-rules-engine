"use client";

import type { PipelineResult } from "@/lib/types";

interface Props {
  results: Array<{ label: string; result: PipelineResult }>;
}

export function ComparisonView({ results }: Props) {
  if (results.length === 0) return null;

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200">
      <table className="min-w-full text-sm">
        <thead className="bg-slate-100">
          <tr>
            <th className="px-4 py-2 text-left font-medium text-slate-600">Metric</th>
            {results.map((r) => (
              <th key={r.label} className="px-4 py-2 text-left font-medium text-slate-800">
                {r.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          <Row label="Role" values={results.map((r) => r.result.role)} />
          <Row label="Ceiling" values={results.map((r) => `L${r.result.ceiling_level}`)} />
          <Row label="Entry" values={results.map((r) => r.result.entry_point_name)} />
          <Row label="BFS reach" values={results.map((r) => r.result.funnel.after_bfs)} />
          <Row label="+ Zone 2" values={results.map((r) => r.result.funnel.after_zone2)} />
          <Row label="After 5 checks" values={results.map((r) => r.result.funnel.after_check5)} />
          <Row label="Time (ms)" values={results.map((r) => r.result.pipeline_timing.total_ms)} />
        </tbody>
      </table>
    </div>
  );
}

function Row({
  label,
  values,
}: {
  label: string;
  values: Array<string | number>;
}) {
  return (
    <tr>
      <td className="px-4 py-2 font-medium text-slate-600">{label}</td>
      {values.map((v, i) => (
        <td key={i} className="px-4 py-2 text-slate-800">
          {v}
        </td>
      ))}
    </tr>
  );
}
