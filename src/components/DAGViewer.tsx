"use client";

import type { HierarchyLevel, PipelineResult } from "@/lib/types";

interface Props {
  hierarchyLevels: HierarchyLevel[];
  result: PipelineResult | null;
}

export function DAGViewer({ hierarchyLevels, result }: Props) {
  const reachable = new Set(result?.reachable_levels ?? []);
  const entry = result?.entry_point;

  const sorted = [...hierarchyLevels].sort(
    (a, b) => a.level_number - b.level_number || a.level_name.localeCompare(b.level_name)
  );

  return (
    <div className="max-h-[480px] overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs">
      <div className="mb-3 space-y-1 text-slate-600">
        <p>
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" /> Reachable
        </p>
        <p>
          <span className="inline-block h-2 w-2 rounded-full bg-slate-300" /> Not reachable
        </p>
        <p>
          <span className="inline-block h-2 w-2 rounded-full bg-amber-500" /> Zone 2 (global)
        </p>
      </div>
      {sorted.map((level) => {
        const isReachable = reachable.has(level.id);
        const isEntry = level.id === entry;
        const isZone2 = level.zone === 2;

        let color = "text-slate-400";
        if (isReachable) color = "text-emerald-700 font-medium";
        if (isZone2) color = isReachable ? "text-amber-700 font-medium" : "text-amber-500";

        return (
          <div key={level.id} className={`py-0.5 pl-${Math.min(level.level_number, 8)} ${color}`}>
            <span style={{ paddingLeft: `${level.level_number * 8}px` }}>
              {isEntry ? "← " : "  "}
              [L{level.level_number}] {level.level_name}
              {level.department ? ` (${level.department})` : ""}
              {isZone2 ? " ◆" : ""}
              {isEntry ? " ENTRY" : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}
