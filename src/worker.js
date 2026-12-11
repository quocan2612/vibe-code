// Điểm vào cho Cloudflare Worker: chuyển /api/* tới các hàm trong thư mục functions/.
import * as login from "../functions/api/login.js";
import * as logout from "../functions/api/logout.js";
import * as sess from "../functions/api/session.js";
import * as products from "../functions/api/products.js";
import * as upload from "../functions/api/upload.js";
import * as orders from "../functions/api/orders.js";
import * as img from "../functions/api/img/[id].js";

const METHOD = { GET: "onRequestGet", POST: "onRequestPost", PUT: "onRequestPut", DELETE: "onRequestDelete" };
const ROUTES = { "/api/login": login, "/api/logout": logout, "/api/session": sess, "/api/products": products, "/api/upload": upload, "/api/orders": orders };

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname.replace(/\/+$/, "");
    const m = /^\/api\/img\/([^/]+)$/.exec(path);
    const mod = ROUTES[path] || (m && img);
    if (!mod) return path.startsWith("/api/") ? new Response("Not found", { status: 404 }) : env.ASSETS.fetch(request);
    const handler = mod[METHOD[request.method]];
    if (!handler) return new Response("Method not allowed", { status: 405 });
    return handler({ request, env, ctx, params: { id: m ? m[1] : undefined } });
  },
};
