import { NextResponse } from "next/server";
import { handleHealth } from "@/lib/gateway/router";

export async function GET() {
  try {
    return await handleHealth();
  } catch {
    return NextResponse.json({ status: "degraded" }, { status: 503 });
  }
}