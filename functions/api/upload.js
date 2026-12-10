import { json, requireAuth } from "../_lib/auth.js";

export async function onRequestPost({ request, env }) {
  const bad = await requireAuth(request, env);
  if (bad) return bad;
  const type = (request.headers.get("content-type") || "").split(";")[0].trim();
  if (!["image/jpeg", "image/png", "image/webp"].includes(type)) return json({ error: "Chỉ nhận ảnh JPG, PNG hoặc WebP." }, 415);
  const buf = await request.arrayBuffer();
  if (buf.byteLength < 100 || buf.byteLength > 2 * 1024 * 1024) return json({ error: "Ảnh quá lớn (tối đa 2 MB)." }, 413);
  const h = new Uint8Array(buf, 0, 12);
  const is = (...b) => b.every((v, i) => h[i] === v);
  const ok =
    (type === "image/jpeg" && is(0xff, 0xd8, 0xff)) ||
    (type === "image/png" && is(0x89, 0x50, 0x4e, 0x47)) ||
    (type === "image/webp" && is(0x52, 0x49, 0x46, 0x46) && h[8] === 0x57 && h[9] === 0x45);
  if (!ok) return json({ error: "File không phải ảnh hợp lệ." }, 400);
  const id = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
  await env.STORE.put("img:" + id, buf, { metadata: { type } });
  return json({ ok: true, url: "/api/img/" + id });
}
