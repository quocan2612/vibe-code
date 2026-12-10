import { json, requireAuth } from "../_lib/auth.js";

const IMG = /^(\/api\/img\/[a-f0-9]{16}|\/img\/[\w.\-]{1,60})$/;

// Công khai: trang bán hàng đọc danh sách ở đây. Chưa có dữ liệu thì dùng products.json mặc định.
export async function onRequestGet({ request, env }) {
  let v = env.STORE ? await env.STORE.get("products") : null;
  if (!v) v = await (await env.ASSETS.fetch(new URL("/products.json", request.url).toString())).text();
  return new Response(v, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=15" } });
}

// Chỉ quản trị viên đã đăng nhập mới ghi được.
export async function onRequestPut({ request, env }) {
  const bad = await requireAuth(request, env);
  if (bad) return bad;
  if (!(request.headers.get("content-type") || "").includes("application/json")) return json({ error: "Sai định dạng." }, 415);
  let a;
  try { a = await request.json(); } catch { return json({ error: "JSON không hợp lệ." }, 400); }
  if (!Array.isArray(a) || a.length > 300) return json({ error: "Danh sách không hợp lệ." }, 400);
  const s = (x, n) => String(x == null ? "" : x).slice(0, n);
  const out = [];
  for (const x of a) {
    const p = Number(x && x.p);
    if (!x || !s(x.n, 1).trim() || !Number.isFinite(p) || p < 0) return json({ error: "Có mục thiếu tên hoặc sai giá." }, 400);
    const img = s(x.img, 100);
    out.push({
      id: Number(x.id) || 0, n: s(x.n, 200), c: s(x.c, 60), p: Math.round(p), d: s(x.d, 1000), t: s(x.t, 30),
      img: IMG.test(img) ? img : "", pos: /^\d{1,3}% \d{1,3}%$/.test(x.pos || "") ? x.pos : "50% 50%", hide: !!x.hide,
    });
  }
  await env.STORE.put("products", JSON.stringify(out));
  return json({ ok: true, count: out.length });
}
