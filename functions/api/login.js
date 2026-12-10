import { json, configured, safeEqual, sign } from "../_lib/auth.js";

export async function onRequestPost({ request, env }) {
  if (!configured(env)) return json({ error: "Máy chủ chưa được cấu hình (KV, tài khoản, khóa phiên)." }, 500);
  const rl = "rl:" + (request.headers.get("cf-connecting-ip") || "x");
  const tries = parseInt((await env.STORE.get(rl)) || "0", 10) || 0;
  if (tries >= 8) return json({ error: "Thử sai quá nhiều lần. Vui lòng chờ 15 phút." }, 429);
  let b;
  try { b = await request.json(); } catch { return json({ error: "Dữ liệu không hợp lệ." }, 400); }
  const u = await safeEqual(String(b.user || ""), env.ADMIN_USER);
  const p = await safeEqual(String(b.pass || ""), env.ADMIN_PASS);
  if (!(u && p)) {
    await env.STORE.put(rl, String(tries + 1), { expirationTtl: 900 });
    return json({ error: "Sai tài khoản hoặc mật khẩu." }, 401);
  }
  await env.STORE.delete(rl);
  const age = 7 * 86400;
  const token = await sign({ u: env.ADMIN_USER, exp: Date.now() + age * 1000 }, env.SESSION_SECRET);
  return json({ ok: true }, 200, { "set-cookie": `tt_session=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}` });
}
