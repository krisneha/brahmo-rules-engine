import type {
  HierarchyLevel,
  KnowledgeNode,
  KnowledgeNodeWithLevel,
  OrgConfig,
  PipelineResult,
  User,
} from "@/lib/types";
import { bfsTraversal } from "./bfsTraversal";
import { assembleCandidateSet } from "./candidateAssembler";
import { getLevelName, resolveEntryPoint } from "./entryPointResolver";
import { runFiveCheckFilter } from "./fiveCheckFilter";
import { compilePermissions } from "./permissionCompiler";
import { injectZone2Nodes } from "./zone2Injector";

export interface PipelineInput {
  user: User;
  hierarchyLevels: HierarchyLevel[];
  knowledgeNodes: KnowledgeNode[];
  orgConfig: OrgConfig;
  skipZone2?: boolean;
}

function enrichNodes(
  nodes: KnowledgeNode[],
  hierarchyLevels: HierarchyLevel[]
): KnowledgeNodeWithLevel[] {
  const levelNumberById = new Map(
    hierarchyLevels.map((h) => [h.id, h.level_number])
  );

  return nodes.map((n) => ({
    ...n,
    importance: Number(n.importance),
    derivability_score: Number(n.derivability_score),
    compliance_tags: n.compliance_tags ?? [],
    hierarchy_level: levelNumberById.get(n.hierarchy_level_id) ?? 15,
  }));
}

/**
 * Full BRAHMO Rules Engine pipeline: permission compile → entry → BFS →
 * fetch nodes → zone 2 → 5-check filter → candidate assembly.
 */
export function runPipeline(input: PipelineInput): PipelineResult {
  const start = performance.now();
  const { user, hierarchyLevels, knowledgeNodes, orgConfig, skipZone2 = false } =
    input;

  const allEnriched = enrichNodes(knowledgeNodes, hierarchyLevels);

  let t0 = performance.now();
  const permissions = compilePermissions(user);
  let t1 = performance.now();

  const entryPoint = resolveEntryPoint(user, hierarchyLevels);
  if (!entryPoint) {
    throw new Error(`No entry point for user ${user.id}`);
  }
  let t2 = performance.now();

  const { reachableLevelIds, distanceMap } = bfsTraversal(
    entryPoint,
    hierarchyLevels,
    {
      department: user.department,
      includeAllDepartments: user.role === "ADMIN",
    }
  );
  let t3 = performance.now();

  const bfsNodes = allEnriched.filter(
    (n) =>
      reachableLevelIds.has(n.hierarchy_level_id) && n.zone !== 2
  );
  let t4 = performance.now();

  const afterZone2 = injectZone2Nodes(bfsNodes, allEnriched, !skipZone2);
  let t5 = performance.now();

  const filterResult = runFiveCheckFilter(
    afterZone2,
    user,
    permissions,
    orgConfig
  );
  let t6 = performance.now();

  const candidateSet = assembleCandidateSet(
    filterResult.nodes,
    distanceMap,
    entryPoint
  );
  let t7 = performance.now();

  const total = Math.round(t7 - start);

  return {
    user: user.id,
    user_name: user.name,
    role: user.role,
    ceiling_level: user.ceiling_level,
    entry_point: entryPoint,
    entry_point_name: getLevelName(entryPoint, hierarchyLevels),
    skip_zone2: skipZone2,
    pipeline_timing: {
      permission_compile_ms: Math.round(t1 - t0),
      entry_point_ms: Math.round(t2 - t1),
      bfs_ms: Math.round(t3 - t2),
      fetch_nodes_ms: Math.round(t4 - t3),
      zone2_inject_ms: Math.round(t5 - t4),
      check1_isolation_ms: filterResult.timing.check1_isolation_ms,
      check2_compliance_ms: filterResult.timing.check2_compliance_ms,
      check3_permission_ms: filterResult.timing.check3_permission_ms,
      check4_temporal_ms: filterResult.timing.check4_temporal_ms,
      check5_derivability_ms: filterResult.timing.check5_derivability_ms,
      assemble_ms: Math.round(t7 - t6),
      total_ms: total,
    },
    funnel: {
      total_nodes: allEnriched.length,
      after_bfs: bfsNodes.length,
      after_zone2: afterZone2.length,
      after_check1: filterResult.counts.after_check1,
      after_check2: filterResult.counts.after_check2,
      after_check3: filterResult.counts.after_check3,
      after_check4: filterResult.counts.after_check4,
      after_check5: filterResult.counts.after_check5,
    },
    reachable_levels: Array.from(reachableLevelIds),
    candidate_set: candidateSet,
  };
}
