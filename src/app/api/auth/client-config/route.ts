import { NextResponse } from "next/server";
import { inspectFirebaseConfigurationStatus } from "@/lib/env";

export async function GET(): Promise<Response> {
  const status = inspectFirebaseConfigurationStatus();
  const ready = status.clientConfigured && status.serverConfigured;

  return NextResponse.json(
    {
      clientConfigured: status.clientConfigured,
      serverConfigured: status.serverConfigured,
      clientConfig: status.clientConfig,
      message: ready
        ? null
        : "Firebase credentials in .env.local are missing or placeholder values. Configure client and admin keys before signing in.",
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
