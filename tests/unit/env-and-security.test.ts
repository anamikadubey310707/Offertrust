import { describe, expect, it } from "vitest";
import { assertTrustedOrigin } from "@/lib/auth/csrf";
import { assertNoExposedServerSecrets, isPlaceholderEnvValue } from "@/lib/env";
import { toErrorResponse, ValidationError } from "@/lib/errors";
import { SlidingWindowRateLimiter } from "@/lib/rate-limit";

describe("Environment & Security Foundations", () => {
  it("blocks NEXT_PUBLIC_ secret leaks", () => {
    expect(() =>
      assertNoExposedServerSecrets({
        NEXT_PUBLIC_FIREBASE_PRIVATE_KEY: "secret",
      }),
    ).toThrow(/Security violation/);
  });

  it("detects placeholder env values", () => {
    expect(isPlaceholderEnvValue("your_firebase_web_api_key")).toBe(true);
    expect(isPlaceholderEnvValue("AIzaSyRealLookingKey123456")).toBe(false);
  });

  it("validates CSRF trusted origins on mutations", () => {
    const okReq = new Request("http://localhost:3000/api/auth/session", {
      method: "POST",
      headers: { origin: "http://localhost:3000" },
    });
    expect(() =>
      assertTrustedOrigin(okReq, ["http://localhost:3000"], "offertrust_session"),
    ).not.toThrow();

    const badReq = new Request("http://localhost:3000/api/auth/session", {
      method: "POST",
      headers: { origin: "https://evil.example.com" },
    });
    expect(() =>
      assertTrustedOrigin(badReq, ["http://localhost:3000"], "offertrust_session"),
    ).toThrow(/Untrusted request origin/);
  });

  it("sanitizes unknown errors without leaking stack traces", async () => {
    const res = toErrorResponse(new Error("Internal DB path C:\\secrets\\key.pem failed"));
    expect(res.status).toBe(500);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe("INTERNAL_ERROR");
    expect(body.error.message).not.toContain("key.pem");

    const valRes = toErrorResponse(new ValidationError("Bad field"));
    expect(valRes.status).toBe(400);
  });

  it("enforces sliding-window rate limiting and calculates Retry-After", () => {
    const limiter = new SlidingWindowRateLimiter();
    const rule = { maxRequests: 2, windowMs: 60_000 };
    expect(limiter.check("k1", rule, 1000).allowed).toBe(true);
    expect(limiter.check("k1", rule, 2000).allowed).toBe(true);
    const blocked = limiter.check("k1", rule, 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
});
