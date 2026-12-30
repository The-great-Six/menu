import { createServer } from "node:http";
import { verifyCronRequest } from "@/lib/auth/verify-cron";
import { parseMealDate } from "./date";
import { getDailyMenu, importMndMenuCsv, menuQueries } from "./server";
import { handleCronImport } from "./http/cron-import";
import { handleDataRequest } from "./http/menu-data";

const key = process.env.MENU_API_KEY;
if (!key || !process.env.DATABASE_URL) throw new Error("Missing menu API configuration");

async function handle(request: Request): Promise<Response> {
  if (!verifyCronRequest(request, key).ok) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  if (request.method === "POST" && url.pathname === "/import") {
    return handleCronImport(request, importMndMenuCsv, key);
  }
  if (request.method === "GET" && url.pathname === "/data") {
    return handleDataRequest(request, menuQueries);
  }
  if (request.method === "GET" && url.pathname === "/daily") {
    const date = url.searchParams.get("date");
    if (!date || parseMealDate(date) !== date) {
      return Response.json({ error: "Invalid date" }, { status: 400 });
    }
    return Response.json(await getDailyMenu(date));
  }
  return Response.json({ error: "Not found" }, { status: 404 });
}

createServer(async (incoming, outgoing) => {
  outgoing.setHeader("Cache-Control", "private, no-store");
  outgoing.setHeader("Content-Type", "application/json");
  try {
    const request = new Request(new URL(incoming.url ?? "/", "http://localhost"), {
      method: incoming.method,
      headers: { authorization: incoming.headers.authorization ?? "" },
    });
    const response = await handle(request);
    outgoing.statusCode = response.status;
    outgoing.end(await response.text());
  } catch {
    outgoing.statusCode = 500;
    outgoing.end(JSON.stringify({ error: "Menu API failure" }));
  }
}).listen(55433, "127.0.0.1");
