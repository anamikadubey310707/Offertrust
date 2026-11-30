import { handleGetMe, handleUpdateMe } from "@/lib/auth/service";

export async function GET(request: Request): Promise<Response> {
  return handleGetMe(request);
}

export async function PATCH(request: Request): Promise<Response> {
  return handleUpdateMe(request);
}
