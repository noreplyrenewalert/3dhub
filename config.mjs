// Saves and serves the shop's live settings (promotions, discount codes, fees, wording, site notice).
// Anyone can read them. Only someone with the publish key can change them.
import { getStore } from "@netlify/blobs";
import { timingSafeEqual } from "node:crypto";

function allowed(req) {
  const key = process.env.PUBLISH_KEY || "";
  const got = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!key || got.length !== key.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(key));
}

export default async (req) => {
  const store = getStore("hub");
  if (req.method === "GET") {
    const saved = await store.get("config", { type: "text" });
    if (saved === null) return new Response("{}", { status: 404, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
    return new Response(saved, { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  }
  if (req.method === "PUT") {
    if (!allowed(req)) return new Response("Unauthorized", { status: 401 });
    const body = await req.text();
    if (body.length > 1000000) return new Response("Too large", { status: 413 });
    try { JSON.parse(body); } catch { return new Response("Not valid JSON", { status: 400 }); }
    await store.set("config", body);
    return new Response("ok");
  }
  return new Response("Method not allowed", { status: 405 });
};

export const config = { path: "/api/config" };
