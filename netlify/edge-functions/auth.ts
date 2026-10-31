// 全站 Basic Auth：帳密取自 Netlify 環境變數 SITE_USER / SITE_PASSWORD（scope 需含 Functions）
// 未設定環境變數時一律拒絕（fail closed），避免網站在沒有密碼時被公開
import type { Config, Context } from "@netlify/edge-functions";

const enc = new TextEncoder();

async function sameText(a: string, b: string): Promise<boolean> {
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const x = new Uint8Array(ha), y = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

const deny = (msg: string, status = 401) =>
  new Response(msg, {
    status,
    headers: {
      "WWW-Authenticate": 'Basic realm="TCS Store Dashboard", charset="UTF-8"',
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });

export default async (request: Request, context: Context) => {
  const user = Netlify.env.get("SITE_USER");
  const pass = Netlify.env.get("SITE_PASSWORD");
  if (!user || !pass) {
    return new Response("網站尚未設定密碼（SITE_USER / SITE_PASSWORD）。", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  const header = request.headers.get("authorization") || "";
  if (!header.startsWith("Basic ")) return deny("需要帳號密碼。");

  let decoded = "";
  try {
    decoded = new TextDecoder().decode(Uint8Array.from(atob(header.slice(6)), (c) => c.charCodeAt(0)));
  } catch {
    return deny("帳號或密碼錯誤。");
  }
  const i = decoded.indexOf(":");
  const u = i >= 0 ? decoded.slice(0, i) : "";
  const p = i >= 0 ? decoded.slice(i + 1) : "";

  const ok = (await sameText(u, user)) && (await sameText(p, pass));
  if (!ok) return deny("帳號或密碼錯誤。");

  const res = await context.next();
  const out = new Response(res.body, res);
  out.headers.set("Cache-Control", "no-store");
  out.headers.set("X-Robots-Tag", "noindex, nofollow");
  return out;
};

export const config: Config = { onError: "fail" };
