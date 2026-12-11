import { json, requireAuth } from "../_lib/auth.js";

const ID = /^\d{13}-[a-f0-9]{6}$/;
const rnd = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
const meta = (o) => ({ s: o.s, t: o.t, n: o.n, ph: o.ph, tot: o.tot, code: o.code });

async function summary(env) {
  try { return JSON.parse((await env.STORE.get("orders:summary")) || "{}"); } catch { return {}; }
}
async function bump(env, delta) {
  const s = await summary(env);
  s.newCount = Math.max(0, (s.newCount || 0) + delta);
  await env.STORE.put("orders:summary", JSON.stringify(s));
}

// Công khai: khách gửi đơn. Giá và tên món luôn lấy từ máy chủ, không tin dữ liệu từ trình duyệt.
export async function onRequestPost({ request, env }) {
  if (!env.STORE) return json({ error: "Máy chủ chưa sẵn sàng." }, 500);
  if (!(request.headers.get("content-type") || "").includes("application/json")) return json({ error: "Sai định dạng." }, 415);
  const rl = "rl:o:" + (request.headers.get("cf-connecting-ip") || "x");
  const tries = parseInt((await env.STORE.get(rl)) || "0", 10) || 0;
  if (tries >= 5) return json({ error: "Bạn đặt quá nhiều lần, vui lòng gọi hotline 0793.458.331." }, 429);
  let b;
  try { b = await request.json(); } catch { return json({ error: "Dữ liệu không hợp lệ." }, 400); }
  const name = String(b.name || "").trim().slice(0, 100);
  const phone = String(b.phone || "").replace(/[\s.\-]/g, "");
  const address = String(b.address || "").trim().slice(0, 300);
  if (!name) return json({ error: "Nhập họ và tên của bạn." }, 400);
  if (!/^(0|\+84)\d{9}$/.test(phone)) return json({ error: "Số điện thoại gồm 10 số, ví dụ 0793458331." }, 400);
  if (!address) return json({ error: "Nhập địa chỉ nhận hàng." }, 400);
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 30) return json({ error: "Giỏ hàng đang trống." }, 400);
  let cat;
  try {
    let v = await env.STORE.get("products");
    if (!v) v = await (await env.ASSETS.fetch(new URL("/products.json", request.url).toString())).text();
    cat = JSON.parse(v);
  } catch { return json({ error: "Không đọc được danh sách sản phẩm." }, 500); }
  const items = [];
  let total = 0;
  for (const it of b.items) {
    const p = cat.find((x) => x.id === Number(it && it.id) && !x.hide);
    const q = Math.floor(Number(it && it.q));
    if (!p || !(q >= 1 && q <= 50)) return json({ error: "Có món không còn bán, vui lòng tải lại trang." }, 400);
    items.push({ id: p.id, n: p.n, p: p.p, q });
    total += p.p * q;
  }
  const id = String(9999999999999 - Date.now()).padStart(13, "0") + "-" + rnd(3);
  const o = { id, code: id.slice(-6).toUpperCase(), t: new Date().toISOString(), n: name, ph: phone, ad: address, items, tot: total, s: "new" };
  await env.STORE.put("order:" + id, JSON.stringify(o), { metadata: meta(o) });
  await env.STORE.put(rl, String(tries + 1), { expirationTtl: 600 });
  await bump(env, 1);
  return json({ ok: true, id, code: o.code, total });
}

// Quản trị: ?summary=1 (đếm đơn mới), ?id=... (chi tiết), không tham số (danh sách mới nhất).
export async function onRequestGet({ request, env }) {
  const bad = await requireAuth(request, env);
  if (bad) return bad;
  const u = new URL(request.url);
  if (u.searchParams.get("summary")) return json({ newCount: (await summary(env)).newCount || 0 });
  const id = u.searchParams.get("id");
  if (id) {
    if (!ID.test(id)) return json({ error: "Mã đơn không hợp lệ." }, 400);
    const v = await env.STORE.get("order:" + id);
    return v ? new Response(v, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } }) : json({ error: "Không tìm thấy đơn." }, 404);
  }
  const r = await env.STORE.list({ prefix: "order:", limit: 100 });
  const orders = r.keys.map((k) => ({ id: k.name.slice(6), ...(k.metadata || {}) }));
  let n = orders.filter((o) => o.s === "new").length;
  if (!r.list_complete) n = Math.max(n, (await summary(env)).newCount || 0);
  const s = await summary(env);
  if ((s.newCount || 0) !== n) { s.newCount = n; await env.STORE.put("orders:summary", JSON.stringify(s)); }
  return json({ orders, newCount: n, more: !r.list_complete });
}

export async function onRequestPut({ request, env }) {
  const bad = await requireAuth(request, env);
  if (bad) return bad;
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!ID.test(id)) return json({ error: "Mã đơn không hợp lệ." }, 400);
  let b;
  try { b = await request.json(); } catch { return json({ error: "JSON không hợp lệ." }, 400); }
  if (!["new", "done"].includes(b.status)) return json({ error: "Trạng thái không hợp lệ." }, 400);
  const v = await env.STORE.get("order:" + id);
  if (!v) return json({ error: "Không tìm thấy đơn." }, 404);
  const o = JSON.parse(v);
  if (o.s !== b.status) {
    const was = o.s;
    o.s = b.status;
    await env.STORE.put("order:" + id, JSON.stringify(o), { metadata: meta(o) });
    await bump(env, was === "new" ? -1 : 1);
  }
  return json({ ok: true });
}

export async function onRequestDelete({ request, env }) {
  const bad = await requireAuth(request, env);
  if (bad) return bad;
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!ID.test(id)) return json({ error: "Mã đơn không hợp lệ." }, 400);
  const v = await env.STORE.get("order:" + id);
  if (v) {
    await env.STORE.delete("order:" + id);
    if (JSON.parse(v).s === "new") await bump(env, -1);
  }
  return json({ ok: true });
}
