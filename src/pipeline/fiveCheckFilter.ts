import type {
  KnowledgeNodeWithLevel,
  OrgConfig,
  PermissionLookup,
  User,
} from "@/lib/types";
import { canReadLevel } from "./permissionCompiler";

const SENSITIVE_TAGS = ["MNPI", "PHI", "CONFIDENTIAL"] as const;

export interface FiveCheckResult {
  nodes: KnowledgeNodeWithLevel[];
  counts: {
    after_check1: number;
    after_check2: number;
    after_check3: number;
    after_check4: number;
    after_check5: number;
  };
  timing: {
    check1_isolation_ms: number;
    check2_compliance_ms: number;
    check3_permission_ms: number;
    check4_temporal_ms: number;
    check5_derivability_ms: number;
  };
}

function hasBlockedComplianceTag(
  nodeTags: string[],
  userClearance: string[]
): boolean {
  const clearance = new Set(userClearance);
  return nodeTags.some(
    (tag) =>
      SENSITIVE_TAGS.includes(tag as (typeof SENSITIVE_TAGS)[number]) &&
      !clearance.has(tag)
  );
}

/** Check 1 — ISOLATION: org_id must match user */
export function checkIsolation(
  nodes: KnowledgeNodeWithLevel[],
  user: User
): KnowledgeNodeWithLevel[] {
  return nodes.filter((n) => n.org_id === user.org_id);
}

/** Check 2 — COMPLIANCE: exclude MNPI/PHI/CONFIDENTIAL without clearance */
export function checkCompliance(
  nodes: KnowledgeNodeWithLevel[],
  user: User
): KnowledgeNodeWithLevel[] {
  return nodes.filter(
    (n) => !hasBlockedComplianceTag(n.compliance_tags ?? [], user.compliance_clearance ?? [])
  );
}

/** Check 3 — PERMISSION: O(1) lookup via compiled permissions */
export function checkPermission(
  nodes: KnowledgeNodeWithLevel[],
  permissions: PermissionLookup
): KnowledgeNodeWithLevel[] {
  return nodes.filter(
    (n) =>
      n.zone === 2 || canReadLevel(permissions, n.hierarchy_level)
  );
}

/** Check 4 — TEMPORAL: exclude expired and superseded */
export function checkTemporal(
  nodes: KnowledgeNodeWithLevel[],
  now: Date = new Date()
): KnowledgeNodeWithLevel[] {
  return nodes.filter((n) => {
    if (n.status === "SUPERSEDED" || n.status === "EXPIRED") {
      return false;
    }
    if (n.valid_until) {
      const expiry = new Date(n.valid_until);
      if (expiry <= now) return false;
    }
    return true;
  });
}

/** Check 5 — DERIVABILITY: exclude score >= threshold */
export function checkDerivability(
  nodes: KnowledgeNodeWithLevel[],
  threshold: number
): KnowledgeNodeWithLevel[] {
  return nodes.filter((n) => n.derivability_score < threshold);
}

/**
 * Run all 5 checks sequentially. Output of check N is input to check N+1.
 */
export function runFiveCheckFilter(
  nodes: KnowledgeNodeWithLevel[],
  user: User,
  permissions: PermissionLookup,
  orgConfig: OrgConfig
): FiveCheckResult {
  const threshold = orgConfig.derivability_threshold ?? 0.7;

  let t0 = performance.now();
  const after1 = checkIsolation(nodes, user);
  let t1 = performance.now();

  const after2 = checkCompliance(after1, user);
  let t2 = performance.now();

  const after3 = checkPermission(after2, permissions);
  let t3 = performance.now();

  const after4 = checkTemporal(after3);
  let t4 = performance.now();

  const after5 = checkDerivability(after4, threshold);
  let t5 = performance.now();

  return {
    nodes: after5,
    counts: {
      after_check1: after1.length,
      after_check2: after2.length,
      after_check3: after3.length,
      after_check4: after4.length,
      after_check5: after5.length,
    },
    timing: {
      check1_isolation_ms: Math.round(t1 - t0),
      check2_compliance_ms: Math.round(t2 - t1),
      check3_permission_ms: Math.round(t3 - t2),
      check4_temporal_ms: Math.round(t4 - t3),
      check5_derivability_ms: Math.round(t5 - t4),
    },
  };
}
