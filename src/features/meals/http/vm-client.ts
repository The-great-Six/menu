import "server-only";
import { verifyCronRequest } from "@/lib/auth/verify-cron";
import type { DailyMenuResult } from "../types";

export async function requestMenuApi(path: string, method = "GET") {
  const base = process.env.MENU_API_URL;
  const key = process.env.MENU_API_KEY;
  if (!base || !key) throw new Error("Missing menu API configuration");

  return fetch(base.replace(/\/$/, "") + path, {
    method,
    headers: { authorization: `Bearer ${key}` },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(method === "POST" ? 280_000 : 10_000),
  });
}

export async function fetchDailyMenu(date: string): Promise<DailyMenuResult> {
  const response = await requestMenuApi("/daily?date=" + encodeURIComponent(date));
  if (!response.ok) throw new Error("Failed to load daily menu");
  const menu = await response.json();
  return {
    ...menu,
    lastSuccessfulImportAt: menu.lastSuccessfulImportAt
      ? new Date(menu.lastSuccessfulImportAt)
      : null,
  };
}

export async function forwardImport(request: Request): Promise<Response> {
  const auth = verifyCronRequest(request);
  if (!auth.ok) {
    return Response.json({ error: "Unauthorized" }, {
      status: auth.reason === "MISCONFIGURED" ? 500 : 401,
    });
  }
  return requestMenuApi("/import", "POST");
}
