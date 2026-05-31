import type { KnowledgeNodeWithLevel } from "@/lib/types";

/**
 * Inject all zone=2 (GLOBAL) nodes after BFS and before filtering.
 */
export function injectZone2Nodes(
  bfsNodes: KnowledgeNodeWithLevel[],
  allNodes: KnowledgeNodeWithLevel[],
  enabled: boolean = true
): KnowledgeNodeWithLevel[] {
  if (!enabled) {
    return [...bfsNodes];
  }

  const byId = new Map<string, KnowledgeNodeWithLevel>();
  for (const node of bfsNodes) {
    byId.set(node.id, node);
  }

  for (const node of allNodes) {
    if (node.zone === 2 && !byId.has(node.id)) {
      byId.set(node.id, node);
    }
  }

  return Array.from(byId.values());
}
