import { json, configured, session } from "../_lib/auth.js";

export async function onRequestGet({ request, env }) {
  if (!configured(env)) return json({ error: "Máy chủ chưa được cấu hình (KV, tài khoản, khóa phiên)." }, 500);
  const s = await session(request, env);
  return s ? json({ ok: true, user: s.u }) : json({ error: "Chưa đăng nhập." }, 401);
}
