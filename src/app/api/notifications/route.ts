import { handleListNotifications, handleMarkNotificationRead } from "@/lib/auth/service";

export async function GET(request: Request): Promise<Response> {
  return handleListNotifications(request);
}

export async function PATCH(request: Request): Promise<Response> {
  return handleMarkNotificationRead(request);
}
