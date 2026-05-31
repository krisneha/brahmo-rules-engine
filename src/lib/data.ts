import type {
  HierarchyLevel,
  KnowledgeNode,
  OrgConfig,
  User,
} from "@/lib/types";
import { getSupabase, isSupabaseConfigured } from "./supabase";
import {
  fixtureHierarchyLevels,
  fixtureKnowledgeNodes,
  fixtureOrgConfig,
  fixtureUsers,
} from "@/test/fixtures/seedData";

export async function loadUsers(): Promise<User[]> {
  const supabase = getSupabase();
  if (!supabase) {
    return fixtureUsers;
  }

  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("status", "ACTIVE")
    .order("name");

  if (error) throw new Error(`Failed to load users: ${error.message}`);
  return (data ?? []).map(normalizeUser);
}

export async function loadUserById(userId: string): Promise<User | null> {
  const users = await loadUsers();
  return users.find((u) => u.id === userId) ?? null;
}

export async function loadPipelineData(orgId: string): Promise<{
  hierarchyLevels: HierarchyLevel[];
  knowledgeNodes: KnowledgeNode[];
  orgConfig: OrgConfig;
}> {
  const supabase = getSupabase();
  if (!supabase) {
    return {
      hierarchyLevels: fixtureHierarchyLevels,
      knowledgeNodes: fixtureKnowledgeNodes,
      orgConfig: fixtureOrgConfig,
    };
  }

  const [levelsRes, nodesRes, orgRes] = await Promise.all([
    supabase.from("hierarchy_levels").select("*").eq("org_id", orgId),
    supabase.from("knowledge_nodes").select("*").eq("org_id", orgId),
    supabase.from("organizations").select("config").eq("id", orgId).single(),
  ]);

  if (levelsRes.error) {
    throw new Error(`Failed to load hierarchy: ${levelsRes.error.message}`);
  }
  if (nodesRes.error) {
    throw new Error(`Failed to load nodes: ${nodesRes.error.message}`);
  }
  if (orgRes.error) {
    throw new Error(`Failed to load org: ${orgRes.error.message}`);
  }

  return {
    hierarchyLevels: (levelsRes.data ?? []).map(normalizeHierarchyLevel),
    knowledgeNodes: (nodesRes.data ?? []).map(normalizeKnowledgeNode),
    orgConfig: (orgRes.data?.config as OrgConfig) ?? { derivability_threshold: 0.7 },
  };
}

function normalizeUser(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    org_id: String(row.org_id),
    name: String(row.name),
    role: row.role as User["role"],
    department: String(row.department),
    ceiling_level: Number(row.ceiling_level),
    write_ceiling:
      row.write_ceiling === null || row.write_ceiling === undefined
        ? null
        : Number(row.write_ceiling),
    compliance_clearance: (row.compliance_clearance as string[]) ?? [],
    status: row.status ? String(row.status) : undefined,
  };
}

function normalizeHierarchyLevel(row: Record<string, unknown>): HierarchyLevel {
  return {
    id: String(row.id),
    org_id: String(row.org_id),
    level_number: Number(row.level_number),
    level_name: String(row.level_name),
    department: row.department ? String(row.department) : null,
    parent_ids: (row.parent_ids as string[]) ?? [],
    zone: Number(row.zone),
  };
}

function normalizeKnowledgeNode(row: Record<string, unknown>): KnowledgeNode {
  return {
    id: String(row.id),
    org_id: String(row.org_id),
    hierarchy_level_id: String(row.hierarchy_level_id),
    type: row.type as KnowledgeNode["type"],
    title: String(row.title),
    content: String(row.content),
    importance: Number(row.importance),
    zone: Number(row.zone),
    status: String(row.status),
    derivability_score: Number(row.derivability_score),
    compliance_tags: (row.compliance_tags as string[]) ?? [],
    valid_until: row.valid_until ? String(row.valid_until) : null,
    department: row.department ? String(row.department) : null,
  };
}

export { isSupabaseConfigured };
