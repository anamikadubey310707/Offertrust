import { ValidationError } from "@/lib/errors";

export async function parseJsonBody(request: Request): Promise<unknown> {
  return request.json();
}

export function parsePaginationParams(
  url: URL,
  defaultLimit = 25,
  maxLimit = 50,
): { limit: number; offset: number } {
  const rawLimit = url.searchParams.get("limit");
  const rawOffset = url.searchParams.get("offset");

  const limit = rawLimit ? Number(rawLimit) : defaultLimit;
  const offset = rawOffset ? Number(rawOffset) : 0;

  if (!Number.isInteger(limit) || limit < 1 || limit > maxLimit) {
    throw new ValidationError(`Query param 'limit' must be an integer between 1 and ${maxLimit}.`);
  }
  if (!Number.isInteger(offset) || offset < 0) {
    throw new ValidationError("Query param 'offset' must be a non-negative integer.");
  }

  return { limit, offset };
}
