import type { User } from "firebase/auth";

export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    issues?: Array<{ path: string; message: string }>;
  };
}

export class ClientApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ClientApiError";
    this.status = status;
    this.code = code;
  }
}

export async function buildAuthHeaders(
  firebaseUser: Pick<User, "getIdToken"> | null,
  includeJsonContentType = true,
): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (includeJsonContentType) {
    headers["Content-Type"] = "application/json";
  }
  if (firebaseUser) {
    headers.Authorization = `Bearer ${await firebaseUser.getIdToken()}`;
  }
  return headers;
}

export async function apiRequest<TResponse>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    firebaseUser?: Pick<User, "getIdToken"> | null;
    body?: unknown;
    formData?: FormData;
    fallbackError?: string;
  } = {},
): Promise<TResponse> {
  const method = options.method ?? "GET";
  const isFormData = options.formData !== undefined;
  const headers = await buildAuthHeaders(options.firebaseUser ?? null, !isFormData);

  const response = await fetch(path, {
    method,
    credentials: "include",
    headers,
    body: isFormData
      ? options.formData
      : options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
  });

  const payload = (await response.json().catch(() => null)) as
    | (TResponse & ApiErrorPayload)
    | null;

  if (!response.ok) {
    const code = payload?.error?.code ?? "REQUEST_FAILED";
    const message = payload?.error?.message ?? options.fallbackError ?? "Request failed.";
    throw new ClientApiError(response.status, code, message);
  }

  return (payload ?? {}) as TResponse;
}
