export async function onRequestGet({ params, env }) {
  const id = String(params.id || "");
  if (!env.STORE || !/^[a-f0-9]{16}$/.test(id)) return new Response("Not found", { status: 404 });
  const { value, metadata } = await env.STORE.getWithMetadata("img:" + id, "arrayBuffer");
  if (!value) return new Response("Not found", { status: 404 });
  return new Response(value, {
    headers: { "content-type": (metadata && metadata.type) || "image/jpeg", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" },
  });
}
