import { describe, expect, it } from "vitest";
import { fixtureUsers } from "@/test/fixtures/seedData";
import { canReadLevel, compilePermissions } from "./permissionCompiler";

describe("permissionCompiler", () => {
  it("compiles O(1) lookup for all 15 levels", () => {
    const priya = fixtureUsers.find((u) => u.id === "U-PRIYA")!;
    const lookup = compilePermissions(priya);
    expect(Object.keys(lookup)).toHaveLength(15);
    expect(canReadLevel(lookup, 10)).toBe(true);
    expect(canReadLevel(lookup, 5)).toBe(false);
  });

  it("VIEWER can read at and below ceiling only", () => {
    const priya = fixtureUsers.find((u) => u.id === "U-PRIYA")!;
    const lookup = compilePermissions(priya);
    expect(lookup[10].can_read).toBe(true);
    expect(lookup[12].can_read).toBe(true);
    expect(lookup[4].can_read).toBe(false);
    expect(lookup[10].can_write).toBe(false);
  });

  it("HOD can read all levels", () => {
    const vikram = fixtureUsers.find((u) => u.id === "U-VIKRAM")!;
    const lookup = compilePermissions(vikram);
    expect(lookup[1].can_read).toBe(true);
    expect(lookup[15].can_read).toBe(true);
    expect(lookup[4].can_write).toBe(true);
    expect(lookup[3].can_write).toBe(false);
  });

  it("ADMIN can read and write all levels", () => {
    const suresh = fixtureUsers.find((u) => u.id === "U-SURESH")!;
    const lookup = compilePermissions(suresh);
    expect(lookup[1].can_read).toBe(true);
    expect(lookup[1].can_write).toBe(true);
    expect(lookup[15].can_write).toBe(true);
  });

  it("EDITOR write ceiling applies", () => {
    const ananya = fixtureUsers.find((u) => u.id === "U-ANANYA")!;
    const lookup = compilePermissions(ananya);
    expect(lookup[8].can_read).toBe(true);
    expect(lookup[8].can_write).toBe(true);
    expect(lookup[5].can_write).toBe(false);
  });
});
