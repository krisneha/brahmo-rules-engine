"use client";

interface FunnelData {
  total_nodes: number;
  after_bfs: number;
  after_zone2: number;
  after_check1: number;
  after_check2: number;
  after_check3: number;
  after_check4: number;
  after_check5: number;
}

const STAGES: Array<{ key: keyof FunnelData; label: string }> = [
  { key: "after_zone2", label: "After BFS + Zone 2" },
  { key: "after_check1", label: "After Isolation" },
  { key: "after_check2", label: "After Compliance" },
  { key: "after_check3", label: "After Permission" },
  { key: "after_check4", label: "After Temporal" },
  { key: "after_check5", label: "After Derivability" },
];

export function FilterFunnel({ funnel }: { funnel: FunnelData }) {
  const max = funnel.after_zone2 || 1;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm text-slate-600">
        <span>Total graph: {funnel.total_nodes} nodes</span>
        <span>BFS reach: {funnel.after_bfs}</span>
      </div>
      {STAGES.map(({ key, label }) => {
        const count = funnel[key];
        const width = Math.max(8, (count / max) * 100);
        return (
          <div key={key}>
            <div className="mb-1 flex justify-between text-xs text-slate-600">
              <span>{label}</span>
              <span className="font-semibold text-slate-800">{count}</span>
            </div>
            <div className="h-6 overflow-hidden rounded bg-slate-100">
              <div
                className="h-full rounded bg-indigo-500 transition-all duration-500"
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
