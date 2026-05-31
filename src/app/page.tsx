"use client";

import { useCallback, useEffect, useState } from "react";
import { CandidateTable } from "@/components/CandidateTable";
import { ComparisonView } from "@/components/ComparisonView";
import { DAGViewer } from "@/components/DAGViewer";
import { FilterFunnel } from "@/components/FilterFunnel";
import { PipelineTimingDisplay } from "@/components/PipelineTiming";
import { UserSelector } from "@/components/UserSelector";
import type { HierarchyLevel, PipelineResult, User } from "@/lib/types";
import { fixtureHierarchyLevels } from "@/test/fixtures/seedData";

const COMPARE_USERS = ["U-PRIYA", "U-VIKRAM", "U-SURESH"];

export default function HomePage() {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedId, setSelectedId] = useState("U-PRIYA");
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [compareResults, setCompareResults] = useState<
    Array<{ label: string; result: PipelineResult }>
  >([]);
  const [hierarchyLevels] = useState<HierarchyLevel[]>(fixtureHierarchyLevels);
  const [loading, setLoading] = useState(false);
  const [skipZone2, setSkipZone2] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<string>("");

  useEffect(() => {
    fetch("/api/users")
      .then((r) => r.json())
      .then((data) => {
        if (data.users?.length) {
          setUsers(data.users);
          setDataSource(data.source ?? "");
        }
      })
      .catch((e) => setError(String(e)));
  }, []);

  const runPipeline = useCallback(
    async (userId: string, zone2: boolean) => {
      const res = await fetch("/api/pipeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, skipZone2: !zone2 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Pipeline failed");
      return data as PipelineResult;
    },
    []
  );

  const handleRun = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await runPipeline(selectedId, !skipZone2);
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const handleCompare = async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await Promise.all(
        COMPARE_USERS.map(async (id) => {
          const data = await runPipeline(id, true);
          const user = users.find((u) => u.id === id);
          return {
            label: user?.name ?? id,
            result: data,
          };
        })
      );
      setCompareResults(results);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const selectedUser = users.find((u) => u.id === selectedId);

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white px-6 py-4 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">
          BRAHMO Rules Engine — BFS + 5-Check Filter Pipeline
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Deterministic knowledge filtering · Zero LLM
          {dataSource && (
            <span className="ml-2 rounded bg-slate-200 px-2 py-0.5 text-xs">
              data: {dataSource}
            </span>
          )}
        </p>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 p-6">
        <section className="flex flex-wrap items-end gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          {users.length > 0 && (
            <UserSelector
              users={users}
              selectedId={selectedId}
              onChange={setSelectedId}
            />
          )}
          {selectedUser && (
            <div className="text-sm text-slate-600">
              <span className="font-medium">{selectedUser.role}</span>
              {" · "}Ceiling L{selectedUser.ceiling_level}
              {" · "}
              {selectedUser.department}
            </div>
          )}
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={skipZone2}
              onChange={(e) => setSkipZone2(e.target.checked)}
              className="rounded"
            />
            Skip Zone 2 injection (demo)
          </label>
          <button
            onClick={handleRun}
            disabled={loading || !selectedId}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? "Running…" : "Run Pipeline"}
          </button>
          <button
            onClick={handleCompare}
            disabled={loading}
            className="rounded-lg border border-indigo-600 px-4 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50 disabled:opacity-50"
          >
            Compare Priya / Vikram / Suresh
          </button>
        </section>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {result && (
          <>
            <div className="text-sm text-slate-600">
              Entry point:{" "}
              <span className="font-medium text-slate-900">
                {result.entry_point_name} ({result.entry_point})
              </span>
            </div>

            <div className="grid gap-4 lg:grid-cols-4">
              {[
                { label: "Total", value: result.funnel.total_nodes },
                { label: "BFS", value: result.funnel.after_bfs },
                { label: "+ Zone 2", value: result.funnel.after_zone2 },
                { label: "Final", value: result.funnel.after_check5 },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm"
                >
                  <div className="text-2xl font-bold text-indigo-600">{s.value}</div>
                  <div className="text-xs text-slate-500">{s.label}</div>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="mb-4 font-semibold text-slate-800">Filter funnel</h2>
                <FilterFunnel funnel={result.funnel} />
              </section>
              <PipelineTimingDisplay timing={result.pipeline_timing} />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="mb-4 font-semibold text-slate-800">DAG visualization</h2>
                <DAGViewer hierarchyLevels={hierarchyLevels} result={result} />
              </section>
              <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <CandidateTable candidates={result.candidate_set} />
              </section>
            </div>
          </>
        )}

        {compareResults.length > 0 && (
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-4 font-semibold text-slate-800">Comparison view</h2>
            <ComparisonView results={compareResults} />
          </section>
        )}
      </main>
    </div>
  );
}
