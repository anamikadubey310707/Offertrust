import { NextResponse } from "next/server";
import { inspectFirebaseConfigurationStatus } from "@/lib/env";

export async function GET(): Promise<Response> {
  const status = inspectFirebaseConfigurationStatus();
  return NextResponse.json(
    {
      status: "ok",
      service: "offertrust-platform",
      firebaseConfigured: status.clientConfigured && status.serverConfigured,
      timestamp: new Date().toISOString(),
    },
    { status: 200 },
  );
}
