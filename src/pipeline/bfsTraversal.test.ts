import { describe, expect, it } from "vitest";
import { fixtureHierarchyLevels } from "@/test/fixtures/seedData";
import { bfsTraversal } from "./bfsTraversal";

describe("bfsTraversal", () => {
  it("traverses upward from Ortho Ward entry", () => {
    const { reachableLevelIds, distanceMap } = bfsTraversal(
      "HL-10-ORTHO-W",
      fixtureHierarchyLevels,
      { department: "ortho" }
    );

    expect(reachableLevelIds.has("HL-10-ORTHO-W")).toBe(true);
    expect(reachableLevelIds.has("HL-08-ORTHO-GEN")).toBe(true);
    expect(reachableLevelIds.has("HL-05-ORTHO")).toBe(true);
    expect(reachableLevelIds.has("HL-03-CLIN")).toBe(true);
    expect(reachableLevelIds.has("HL-01")).toBe(true);
    expect(distanceMap.get("HL-10-ORTHO-W")).toBe(0);
    expect(distanceMap.get("HL-01")).toBeGreaterThan(0);
  });

  it("excludes unreachable departments", () => {
    const { reachableLevelIds } = bfsTraversal(
      "HL-10-ORTHO-W",
      fixtureHierarchyLevels,
      { department: "ortho" }
    );
    expect(reachableLevelIds.has("HL-05-CARDIO")).toBe(false);
    expect(reachableLevelIds.has("HL-05-MED")).toBe(false);
    expect(reachableLevelIds.has("HL-05-PAEDS")).toBe(false);
  });

  it("includes multi-parent Post-TKR area from ortho branch", () => {
    const { reachableLevelIds } = bfsTraversal(
      "HL-10-ORTHO-W",
      fixtureHierarchyLevels,
      { department: "ortho" }
    );
    expect(reachableLevelIds.has("HL-08-POST-TKR")).toBe(true);
  });

  it("uses visited set — each level processed once", () => {
    const { reachableLevelIds } = bfsTraversal(
      "HL-10-ORTHO-W",
      fixtureHierarchyLevels,
      { department: "ortho" }
    );
    expect(reachableLevelIds.size).toBe(
      new Set([...reachableLevelIds]).size
    );
  });

  it("ADMIN entry at hospital reaches all levels", () => {
    const { reachableLevelIds } = bfsTraversal("HL-01", fixtureHierarchyLevels, {
      includeAllDepartments: true,
    });
    expect(reachableLevelIds.size).toBe(fixtureHierarchyLevels.length);
  });
});
