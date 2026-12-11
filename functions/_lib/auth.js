const E = new TextEncoder();
const b64u = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const hkey = (s) => crypto.subtle.importKey("raw", E.encode(s), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

export const json = (o, status = 200, h = {}) =>
  new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...h } });

export const missing = (env) =>
  [
    !env.STORE && "binding KV tên STORE",
    !env.ADMIN_USER && "biến ADMIN_USER",
    !env.ADMIN_PASS && "biến ADMIN_PASS",
    !env.SESSION_SECRET ? "biến SESSION_SECRET" : env.SESSION_SECRET.length < 16 && "SESSION_SECRET (cần từ 16 ký tự)",
  ].filter(Boolean);
export const configured = (env) => missing(env).length === 0;
export const notConfigured = (env) =>
  json({ error: "Máy chủ chưa cấu hình, còn thiếu: " + missing(env).join(", ") + ". Thêm xong nhớ deploy lại." }, 500);

export async function safeEqual(a, b) {
  const [x, y] = await Promise.all([a, b].map(async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", E.encode(s)))));
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

export async function sign(payload, secret) {
  const body = b64u(E.encode(JSON.stringify(payload)));
  return body + "." + b64u(await crypto.subtle.sign("HMAC", await hkey(secret), E.encode(body)));
}

export async function session(request, env) {
  if (!configured(env)) return null;
  const m = /(?:^|;\s*)tt_session=([^;]+)/.exec(request.headers.get("cookie") || "");
  if (!m) return null;
  const [body, sig] = m[1].split(".");
  if (!body || !sig) return null;
  try {
    if (!(await crypto.subtle.verify("HMAC", await hkey(env.SESSION_SECRET), unb(sig), E.encode(body)))) return null;
    const p = JSON.parse(new TextDecoder().decode(unb(body)));
    return p.exp > Date.now() ? p : null;
  } catch {
    return null;
  }
}

// Trả về Response lỗi nếu chưa đủ điều kiện, null nếu hợp lệ.
export async function requireAuth(request, env) {
  if (!configured(env)) return notConfigured(env);
  if (!(await session(request, env))) return json({ error: "Chưa đăng nhập." }, 401);
  const o = request.headers.get("origin");
  if (o && new URL(o).host !== new URL(request.url).host) return json({ error: "Nguồn yêu cầu không hợp lệ." }, 403);
  return null;
}
