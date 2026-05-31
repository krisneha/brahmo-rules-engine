export type UserRole =
  | "ADMIN"
  | "HOD"
  | "EDITOR"
  | "VIEWER"
  | "QUALITY"
  | "AUDITOR";

export type NodeType = "CONSTRAINT" | "DECISION" | "ANTI_PATTERN" | "FACT";

export type CompressionHint = "FULL" | "COMPRESSED" | "CONSTRAINT_ONLY";

export interface User {
  id: string;
  org_id: string;
  name: string;
  role: UserRole;
  department: string;
  ceiling_level: number;
  write_ceiling: number | null;
  compliance_clearance: string[];
  status?: string;
}

export interface HierarchyLevel {
  id: string;
  org_id: string;
  level_number: number;
  level_name: string;
  department: string | null;
  parent_ids: string[];
  zone: number;
}

export interface KnowledgeNode {
  id: string;
  org_id: string;
  hierarchy_level_id: string;
  type: NodeType;
  title: string;
  content: string;
  importance: number;
  zone: number;
  status: string;
  derivability_score: number;
  compliance_tags: string[];
  valid_until: string | null;
  department: string | null;
}

export interface KnowledgeNodeWithLevel extends KnowledgeNode {
  hierarchy_level: number;
}

export interface PermissionEntry {
  can_read: boolean;
  can_write: boolean;
}

export type PermissionLookup = Record<number, PermissionEntry>;

export interface BfsResult {
  reachableLevelIds: Set<string>;
  distanceMap: Map<string, number>;
}

export interface FilterStageCounts {
  after_bfs: number;
  after_zone2: number;
  after_check1: number;
  after_check2: number;
  after_check3: number;
  after_check4: number;
  after_check5: number;
}

export interface PipelineTiming {
  permission_compile_ms: number;
  entry_point_ms: number;
  bfs_ms: number;
  fetch_nodes_ms: number;
  zone2_inject_ms: number;
  check1_isolation_ms: number;
  check2_compliance_ms: number;
  check3_permission_ms: number;
  check4_temporal_ms: number;
  check5_derivability_ms: number;
  assemble_ms: number;
  total_ms: number;
}

export interface CandidateNode {
  id: string;
  title: string;
  type: NodeType;
  content: string;
  importance: number;
  zone: number;
  department: string | null;
  hierarchy_level: number;
  distance_from_entry: number;
  compression_hint: CompressionHint;
}

export interface PipelineResult {
  user: string;
  user_name: string;
  role: UserRole;
  ceiling_level: number;
  entry_point: string;
  entry_point_name: string;
  skip_zone2: boolean;
  pipeline_timing: PipelineTiming;
  funnel: {
    total_nodes: number;
    after_bfs: number;
    after_zone2: number;
    after_check1: number;
    after_check2: number;
    after_check3: number;
    after_check4: number;
    after_check5: number;
  };
  reachable_levels: string[];
  candidate_set: CandidateNode[];
}

export interface OrgConfig {
  derivability_threshold?: number;
  max_candidate_set?: number;
  token_budget?: number;
}
