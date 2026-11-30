import { ForbiddenError } from "@/lib/errors";

const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function assertTrustedOrigin(
  request: Request,
  allowedOrigins: readonly string[],
  sessionCookieName: string,
): void {
  if (!STATE_CHANGING_METHODS.has(request.method.toUpperCase())) {
    return;
  }

  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const secFetchSite = request.headers.get("sec-fetch-site");
  const cookieHeader = request.headers.get("cookie") ?? "";
  const hasSessionCookie = cookieHeader.includes(`${sessionCookieName}=`);

  if (secFetchSite === "cross-site") {
    throw new ForbiddenError("CSRF_ORIGIN_MISMATCH", "Cross-site state-changing request denied.");
  }

  const trustedSet = new Set(allowedOrigins.map((item) => item.toLowerCase()));

  if (origin) {
    if (!trustedSet.has(origin.toLowerCase())) {
      throw new ForbiddenError("CSRF_ORIGIN_MISMATCH", "Untrusted request origin.");
    }
    return;
  }

  if (referer) {
    try {
      const refOrigin = new URL(referer).origin.toLowerCase();
      if (!trustedSet.has(refOrigin)) {
        throw new ForbiddenError("CSRF_ORIGIN_MISMATCH", "Untrusted request referer.");
      }
      return;
    } catch (error) {
      if (error instanceof ForbiddenError) {
        throw error;
      }
      throw new ForbiddenError("CSRF_ORIGIN_MISMATCH", "Invalid referer header.");
    }
  }

  const hasBearer = (request.headers.get("authorization") ?? "").startsWith("Bearer ");
  if (hasSessionCookie && !hasBearer) {
    throw new ForbiddenError(
      "CSRF_ORIGIN_MISMATCH",
      "Missing Origin header on cookie-authenticated mutation.",
    );
  }
}
