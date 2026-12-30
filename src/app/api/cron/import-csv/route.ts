import { forwardImport } from "@/features/meals/http/vm-client";
import { handleCronImport } from "@/features/meals/http/cron-import";
import { importMndMenuCsv } from "@/features/meals/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export function GET(request: Request): Promise<Response> {
  if (process.env.MENU_API_URL) return forwardImport(request);
  return handleCronImport(request, importMndMenuCsv);
}
