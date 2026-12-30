import { requestMenuApi } from "@/features/meals/http/vm-client";
import { handleDataRequest } from "@/features/meals/http/menu-data";
import { menuQueries } from "@/features/meals/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request): Promise<Response> {
  if (process.env.MENU_API_URL) return requestMenuApi("/data" + new URL(request.url).search);
  return handleDataRequest(request, menuQueries);
}
