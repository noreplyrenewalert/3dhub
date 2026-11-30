// Saves and serves the whole shop page when you press "Publish whole page" in admin.
// Anyone can read it. Only someone with the publish key can change it.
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
    const saved = await store.get("site", { type: "text" });
    if (saved === null) return new Response("Not published yet", { status: 404, headers: { "Cache-Control": "no-store" } });
    return new Response(saved, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" } });
  }
  if (req.method === "PUT") {
    if (!allowed(req)) return new Response("Unauthorized", { status: 401 });
    const body = await req.text();
    if (body.length > 5500000) return new Response("Too large", { status: 413 });
    if (body.indexOf("<html") === -1) return new Response("Not a web page", { status: 400 });
    await store.set("site", body);
    return new Response("ok");
  }
  return new Response("Method not allowed", { status: 405 });
};

export const config = { path: "/api/site" };
