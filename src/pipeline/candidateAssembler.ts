import type {
  CandidateNode,
  CompressionHint,
  KnowledgeNodeWithLevel,
} from "@/lib/types";

export function getCompressionHint(distance: number): CompressionHint {
  if (distance <= 1) return "FULL";
  if (distance === 2) return "COMPRESSED";
  return "CONSTRAINT_ONLY";
}

/**
 * Assemble annotated candidate set for downstream Composition Agent.
 */
export function assembleCandidateSet(
  nodes: KnowledgeNodeWithLevel[],
  distanceByLevelId: Map<string, number>,
  entryPointLevelId: string
): CandidateNode[] {
  const entryDistance = distanceByLevelId.get(entryPointLevelId) ?? 0;

  return nodes
    .map((node) => {
      const levelDistance =
        distanceByLevelId.get(node.hierarchy_level_id) ?? entryDistance + 4;
      const distanceFromEntry = Math.max(0, levelDistance - entryDistance);

      return {
        id: node.id,
        title: node.title,
        type: node.type,
        content: node.content,
        importance: Number(node.importance),
        zone: node.zone,
        department: node.department,
        hierarchy_level: node.hierarchy_level,
        distance_from_entry: distanceFromEntry,
        compression_hint: getCompressionHint(distanceFromEntry),
      };
    })
    .sort((a, b) => {
      if (a.distance_from_entry !== b.distance_from_entry) {
        return a.distance_from_entry - b.distance_from_entry;
      }
      return b.importance - a.importance;
    });
}
