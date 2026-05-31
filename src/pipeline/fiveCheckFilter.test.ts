import { describe, expect, it } from "vitest";
import {
  fixtureHierarchyLevels,
  fixtureKnowledgeNodes,
  fixtureOrgConfig,
  fixtureUsers,
} from "@/test/fixtures/seedData";
import type { KnowledgeNodeWithLevel } from "@/lib/types";
import { compilePermissions } from "./permissionCompiler";
import {
  checkCompliance,
  checkDerivability,
  checkIsolation,
  checkPermission,
  checkTemporal,
  runFiveCheckFilter,
} from "./fiveCheckFilter";
import { injectZone2Nodes } from "./zone2Injector";

function enrich(): KnowledgeNodeWithLevel[] {
  const levelNum = new Map(
    fixtureHierarchyLevels.map((h) => [h.id, h.level_number])
  );
  return fixtureKnowledgeNodes.map((n) => ({
    ...n,
    hierarchy_level: levelNum.get(n.hierarchy_level_id) ?? 15,
  }));
}

describe("fiveCheckFilter", () => {
  const priya = fixtureUsers.find((u) => u.id === "U-PRIYA")!;
  const all = enrich();

  it("isolation keeps same org only", () => {
    const filtered = checkIsolation(all, priya);
    expect(filtered.every((n) => n.org_id === "supra")).toBe(true);
  });

  it("compliance excludes MNPI for Priya", () => {
    const filtered = checkCompliance(all, priya);
    expect(filtered.find((n) => n.id === "N-O11")).toBeUndefined();
    expect(filtered.find((n) => n.id === "N-O12")).toBeUndefined();
  });

  it("compliance allows MNPI for Suresh", () => {
    const suresh = fixtureUsers.find((u) => u.id === "U-SURESH")!;
    const filtered = checkCompliance(all, suresh);
    expect(filtered.find((n) => n.id === "N-O11")).toBeDefined();
  });

  it("permission excludes levels above ceiling (non-global)", () => {
    const perms = compilePermissions(priya);
    const addressed = all.filter((n) => n.zone !== 2);
    const filtered = checkPermission(addressed, perms);
    expect(filtered.every((n) => n.hierarchy_level >= 10)).toBe(true);
  });

  it("temporal excludes superseded", () => {
    const filtered = checkTemporal(all);
    expect(filtered.find((n) => n.id === "N-M08")).toBeUndefined();
  });

  it("derivability excludes high scores", () => {
    const filtered = checkDerivability(all, 0.7);
    expect(filtered.find((n) => n.id === "N-D01")).toBeUndefined();
    expect(filtered.find((n) => n.id === "N-D03")).toBeUndefined();
  });

  it("runs checks sequentially with decreasing counts", () => {
    const zone2Set = injectZone2Nodes(
      all.filter((n) =>
        ["HL-10-ORTHO-W", "HL-08-ORTHO-GEN", "HL-05-ORTHO", "HL-03-CLIN", "HL-01", "HL-08-ORTHO-TKR", "HL-08-POST-TKR", "HL-12-RAJAN"].includes(
          n.hierarchy_level_id
        )
      ),
      all
    );
    const perms = compilePermissions(priya);
    const result = runFiveCheckFilter(zone2Set, priya, perms, fixtureOrgConfig);
    expect(result.counts.after_check1).toBeLessThanOrEqual(zone2Set.length);
    expect(result.counts.after_check5).toBeLessThanOrEqual(
      result.counts.after_check4
    );
  });
});
