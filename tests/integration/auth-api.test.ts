import { describe, expect, it } from "vitest";
import {
  handleCreateSession,
  handleGetMe,
  handleLogout,
  handleRegister,
  handleUpdateMe,
} from "@/lib/auth/service";
import { createFakeHarness, TEST_ENV } from "../helpers/fake-server-gateways";

describe("Auth API Flows", () => {
  it("registers CANDIDATE, exchanges session cookie, reads/updates profile, and logs out", async () => {
    const harness = createFakeHarness();
    const token = harness.seedAuthAccount({
      uid: "u_cand_1",
      email: "alice@example.edu",
      name: "Alice Candidate",
      emailVerified: true,
    });

    const regRes = await handleRegister(
      new Request("http://localhost:3000/api/auth/register", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ name: "Alice Candidate", role: "CANDIDATE" }),
      }),
      { gateways: harness.gateways, env: TEST_ENV },
    );
    expect(regRes.status).toBe(201);

    const sessRes = await handleCreateSession(
      new Request("http://localhost:3000/api/auth/session", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          authorization: `Bearer ${token}`,
        },
      }),
      { gateways: harness.gateways, env: TEST_ENV },
    );
    expect(sessRes.status).toBe(200);
    const setCookie = sessRes.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    const cookiePair = setCookie.split(";")[0] ?? "";

    const meRes = await handleGetMe(
      new Request("http://localhost:3000/api/auth/me", {
        method: "GET",
        headers: { cookie: cookiePair },
      }),
      { gateways: harness.gateways, env: TEST_ENV },
    );
    expect(meRes.status).toBe(200);

    const patchRes = await handleUpdateMe(
      new Request("http://localhost:3000/api/auth/me", {
        method: "PATCH",
        headers: {
          origin: "http://localhost:3000",
          cookie: cookiePair,
          "content-type": "application/json",
        },
        body: JSON.stringify({ name: "Alice Updated" }),
      }),
      { gateways: harness.gateways, env: TEST_ENV },
    );
    expect(patchRes.status).toBe(200);
    const updated = (await patchRes.json()) as { user: { name: string } };
    expect(updated.user.name).toBe("Alice Updated");

    const logoutRes = await handleLogout(
      new Request("http://localhost:3000/api/auth/logout", {
        method: "POST",
        headers: { origin: "http://localhost:3000", cookie: cookiePair },
      }),
      { gateways: harness.gateways, env: TEST_ENV },
    );
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("blocks privileged role self-assignment and audit-logs the attempt", async () => {
    const harness = createFakeHarness();
    const token = harness.seedAuthAccount({
      uid: "u_attacker",
      email: "attacker@example.com",
      name: "Attacker",
    });

    const res = await handleRegister(
      new Request("http://localhost:3000/api/auth/register", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ name: "Attacker", role: "PLATFORM_ADMIN" }),
      }),
      { gateways: harness.gateways, env: TEST_ENV },
    );
    expect(res.status).toBe(403);
    expect(harness.state.auditLogs.some((l) => l.action === "PRIVILEGED_REGISTRATION_BLOCKED")).toBe(
      true,
    );
  });
});
