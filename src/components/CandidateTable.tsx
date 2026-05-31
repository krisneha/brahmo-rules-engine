"use client";

import type { CandidateNode } from "@/lib/types";

const TYPE_COLORS: Record<string, string> = {
  CONSTRAINT: "bg-red-100 text-red-800",
  DECISION: "bg-amber-100 text-amber-800",
  ANTI_PATTERN: "bg-orange-100 text-orange-800",
  FACT: "bg-blue-100 text-blue-800",
};

export function CandidateTable({ candidates }: { candidates: CandidateNode[] }) {
  const grouped = candidates.reduce(
    (acc, node) => {
      if (!acc[node.type]) acc[node.type] = [];
      acc[node.type].push(node);
      return acc;
    },
    {} as Record<string, CandidateNode[]>
  );

  return (
    <div className="max-h-[520px] space-y-4 overflow-y-auto">
      <p className="text-sm font-semibold text-slate-700">
        Candidate set ({candidates.length} nodes)
      </p>
      {Object.entries(grouped).map(([type, nodes]) => (
        <div key={type}>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-medium">
            <span className={`rounded px-2 py-0.5 text-xs ${TYPE_COLORS[type] ?? ""}`}>
              {type}
            </span>
            <span className="text-slate-500">({nodes.length})</span>
          </h3>
          <ul className="space-y-2">
            {nodes.map((n) => (
              <li
                key={n.id}
                className="rounded-lg border border-slate-200 bg-white p-3 text-sm"
              >
                <div className="font-medium text-slate-900">{n.title}</div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">{n.content}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                  <span>importance: {n.importance.toFixed(2)}</span>
                  <span>distance: {n.distance_from_entry}</span>
                  <span>zone: {n.zone}</span>
                  <span>L{n.hierarchy_level}</span>
                  <span>{n.compression_hint}</span>
                  {n.zone === 2 && (
                    <span className="rounded bg-amber-100 px-1 text-amber-800">GLOBAL</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
