import { describe, expect, it } from "vitest";
import {
  fixtureHierarchyLevels,
  fixtureKnowledgeNodes,
  fixtureOrgConfig,
  fixtureUsers,
} from "@/test/fixtures/seedData";
import { runPipeline } from "./runPipeline";

describe("runPipeline end-to-end", () => {
  const base = {
    hierarchyLevels: fixtureHierarchyLevels,
    knowledgeNodes: fixtureKnowledgeNodes,
    orgConfig: fixtureOrgConfig,
  };

  it("Priya gets ortho + global candidates, no cardiology", () => {
    const priya = fixtureUsers.find((u) => u.id === "U-PRIYA")!;
    const result = runPipeline({ ...base, user: priya });
    expect(result.entry_point).toBe("HL-10-ORTHO-W");
    expect(result.candidate_set.length).toBeGreaterThan(0);
    expect(result.candidate_set.some((n) => n.id === "N-G01")).toBe(true);
    expect(result.candidate_set.every((n) => !n.id.startsWith("N-C"))).toBe(true);
    expect(result.candidate_set.every((n) => !n.id.startsWith("N-M"))).toBe(true);
    expect(result.candidate_set.find((n) => n.id === "N-O11")).toBeUndefined();
    expect(result.candidate_set.find((n) => n.id === "N-D01")).toBeUndefined();
  });

  it("Vikram sees more nodes than Priya", () => {
    const priya = fixtureUsers.find((u) => u.id === "U-PRIYA")!;
    const vikram = fixtureUsers.find((u) => u.id === "U-VIKRAM")!;
    const priyaResult = runPipeline({ ...base, user: priya });
    const vikramResult = runPipeline({ ...base, user: vikram });
    expect(vikramResult.candidate_set.length).toBeGreaterThan(
      priyaResult.candidate_set.length
    );
    expect(vikramResult.candidate_set.find((n) => n.id === "N-O04")).toBeDefined();
    expect(priyaResult.candidate_set.find((n) => n.id === "N-O04")).toBeUndefined();
  });

  it("Suresh sees the most nodes", () => {
    const priya = fixtureUsers.find((u) => u.id === "U-PRIYA")!;
    const suresh = fixtureUsers.find((u) => u.id === "U-SURESH")!;
    const priyaResult = runPipeline({ ...base, user: priya });
    const sureshResult = runPipeline({ ...base, user: suresh });
    expect(sureshResult.candidate_set.length).toBeGreaterThan(
      priyaResult.candidate_set.length
    );
    expect(sureshResult.funnel.after_zone2).toBe(50);
  });

  it("different users produce different candidate sets", () => {
    const ids = ["U-PRIYA", "U-VIKRAM", "U-SURESH"] as const;
    const sets = ids.map((id) => {
      const user = fixtureUsers.find((u) => u.id === id)!;
      return new Set(runPipeline({ ...base, user }).candidate_set.map((n) => n.id));
    });
    expect(sets[0]).not.toEqual(sets[1]);
    expect(sets[1]).not.toEqual(sets[2]);
  });

  it("skip zone 2 removes global drug safety nodes for Priya", () => {
    const priya = fixtureUsers.find((u) => u.id === "U-PRIYA")!;
    const withZone2 = runPipeline({ ...base, user: priya });
    const withoutZone2 = runPipeline({
      ...base,
      user: priya,
      skipZone2: true,
    });
    expect(withoutZone2.candidate_set.find((n) => n.id === "N-G01")).toBeUndefined();
    expect(withZone2.candidate_set.find((n) => n.id === "N-G01")).toBeDefined();
    expect(withoutZone2.funnel.after_zone2).toBeLessThan(
      withZone2.funnel.after_zone2
    );
  });

  it("Pharmacist Ravi runs without code changes", () => {
    const ravi = fixtureUsers.find((u) => u.id === "U-RAVI")!;
    const result = runPipeline({ ...base, user: ravi });
    expect(result.candidate_set.length).toBeGreaterThan(0);
    expect(result.entry_point).toBe("HL-GLOBAL");
  });

  it("candidate nodes include required metadata", () => {
    const priya = fixtureUsers.find((u) => u.id === "U-PRIYA")!;
    const result = runPipeline({ ...base, user: priya });
    const node = result.candidate_set[0];
    expect(node).toHaveProperty("id");
    expect(node).toHaveProperty("title");
    expect(node).toHaveProperty("type");
    expect(node).toHaveProperty("content");
    expect(node).toHaveProperty("importance");
    expect(node).toHaveProperty("zone");
    expect(node).toHaveProperty("hierarchy_level");
    expect(node).toHaveProperty("distance_from_entry");
    expect(node).toHaveProperty("compression_hint");
  });

  it("pipeline completes under 500ms on fixtures", () => {
    const priya = fixtureUsers.find((u) => u.id === "U-PRIYA")!;
    const result = runPipeline({ ...base, user: priya });
    expect(result.pipeline_timing.total_ms).toBeLessThan(500);
  });
});
