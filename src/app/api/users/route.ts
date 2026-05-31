import { NextResponse } from "next/server";
import { loadUsers } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  try {
    const users = await loadUsers();
    return NextResponse.json({
      users,
      source: isSupabaseConfigured() ? "supabase" : "fixtures",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
