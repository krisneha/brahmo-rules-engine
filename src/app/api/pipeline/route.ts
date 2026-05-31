import { NextRequest, NextResponse } from "next/server";
import { loadPipelineData, loadUserById } from "@/lib/data";
import { runPipeline } from "@/pipeline/runPipeline";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const userId = body.userId as string | undefined;
    const skipZone2 = Boolean(body.skipZone2);

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    const user = await loadUserById(userId);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { hierarchyLevels, knowledgeNodes, orgConfig } =
      await loadPipelineData(user.org_id);

    const result = runPipeline({
      user,
      hierarchyLevels,
      knowledgeNodes,
      orgConfig,
      skipZone2,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
