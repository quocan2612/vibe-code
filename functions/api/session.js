import { json, configured, notConfigured, session } from "../_lib/auth.js";

export async function onRequestGet({ request, env }) {
  if (!configured(env)) return notConfigured(env);
  const s = await session(request, env);
  return s ? json({ ok: true, user: s.u }) : json({ error: "Chưa đăng nhập." }, 401);
}
