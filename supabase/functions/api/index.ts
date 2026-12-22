// Onlayn maktabim — server funksiyasi (Supabase Edge Function, Deno).
// Yo'llar:
//   POST /api/content        — tahrirlar, videolar, avtomatik qiyinlik (hamma uchun)
//   POST /api/answer         — o'quvchi javoblarini saqlash (Telegram initData bilan)
//   POST /api/admin/answers  — barcha javoblar (faqat admin)
//   POST /api/admin/edit     — savolni tahrirlash (faqat admin)
//   POST /api/admin/video    — modul videolarini saqlash (faqat admin)
//   POST /api/bot            — Telegram webhook
//   POST /api/daily?key=...  — kunlik savolni yuborish (pg_cron chaqiradi)
//   GET  /api/setup?key=...  — webhook va menyu tugmasini o'rnatish
// Maxfiy sozlamalar (Supabase → Edge Functions → Secrets):
//   BOT_TOKEN, ADMIN_IDS, WEBAPP_URL, WEBHOOK_SECRET, CRON_KEY
import { createClient } from "jsr:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) ?? "";
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const ADMINS = env("ADMIN_IDS").split(",").map((s) => s.trim()).filter(Boolean);
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (d: unknown, status = 200) =>
  new Response(JSON.stringify(d), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// ---- Telegram initData tekshiruvi (https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app)
const enc = new TextEncoder();
async function hmac(key: ArrayBuffer | Uint8Array, msg: string) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
async function tgUser(initData: string): Promise<number | null> {
  if (!initData || !env("BOT_TOKEN")) return null;
  const p = new URLSearchParams(initData);
  const hash = p.get("hash");
  if (!hash) return null;
  p.delete("hash");
  const check = [...p.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = await hmac(enc.encode("WebAppData"), env("BOT_TOKEN"));
  if (hex(await hmac(secret, check)) !== hash) return null;
  if (Date.now() / 1000 - Number(p.get("auth_date") || 0) > 7 * 86400) return null;
  try { return JSON.parse(p.get("user") || "{}").id ?? null; } catch { return null; }
}
const isAdmin = (id: number | null) => id != null && ADMINS.includes(String(id));

// ---- Telegram Bot API
async function tg(method: string, body: unknown) {
  const r = await fetch(`https://api.telegram.org/bot${env("BOT_TOKEN")}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  return await r.json();
}
const appUrl = (p = "") => env("WEBAPP_URL").replace(/\/?$/, "/") + p;

async function touchUser(id: number) {
  await db.from("foydalanuvchilar").upsert({ tg_id: id, oxirgi: new Date().toISOString() }, { onConflict: "tg_id" });
}

// ---- Savollar (ilova bilan bir xil fayl) + admin tahrirlari
async function questions() {
  const r = await fetch(appUrl("testlar.json"));
  const d = await r.json();
  const { data: ed } = await db.from("tahrirlar").select("savol_id,data");
  const E = Object.fromEntries((ed ?? []).map((x) => [x.savol_id, x.data]));
  return (d.testlar as Record<string, any>[]).map((t) => ({ ...t, ...(E[t.id] || {}) })).filter((t) => !t.off);
}

async function content() {
  const [{ data: ed }, { data: v }, { data: st }] = await Promise.all([
    db.from("tahrirlar").select("savol_id,data"),
    db.from("sozlamalar").select("qiymat").eq("kalit", "video").maybeSingle(),
    db.rpc("savol_statistika", { min_n: 30 }),
  ]);
  const auto: Record<string, number> = {};
  for (const s of st ?? []) auto[s.savol_id] = s.p >= 0.7 ? 1 : s.p >= 0.4 ? 2 : 3;
  return { edits: Object.fromEntries((ed ?? []).map((x) => [x.savol_id, x.data])), video: v?.qiymat ?? {}, auto };
}

// ---- Bot
async function bot(u: any) {
  if (u.message) {
    const m = u.message, id = m.from?.id, text: string = m.text || "";
    if (!id || m.chat?.type !== "private") return;
    await touchUser(id);
    const open = (t: string, p = "") => ({ inline_keyboard: [[{ text: t, web_app: { url: appUrl(p) } }]] });
    if (text.startsWith("/start")) {
      await tg("sendMessage", {
        chat_id: id,
        text: "Assalomu alaykum! «Onlayn maktabim»ga xush kelibsiz.\n\nBu yerda biologiyani 20 modul boʻyicha oʻrganasiz: avval nazariya, keyin testlar. Har kuni bitta savol ham yuborib turaman.\n\n/toxtat — kunlik savolni oʻchirish\n/davom — qayta yoqish",
        reply_markup: open("📚 Ilovani ochish"),
      });
    } else if (text.startsWith("/admin") && isAdmin(id)) {
      await tg("sendMessage", { chat_id: id, text: "Admin panel:", reply_markup: open("⚙️ Admin panel", "admin.html") });
    } else if (text.startsWith("/toxtat")) {
      await db.from("foydalanuvchilar").update({ kunlik: false }).eq("tg_id", id);
      await tg("sendMessage", { chat_id: id, text: "Kunlik savol oʻchirildi. Qayta yoqish: /davom" });
    } else if (text.startsWith("/davom")) {
      await db.from("foydalanuvchilar").update({ kunlik: true }).eq("tg_id", id);
      await tg("sendMessage", { chat_id: id, text: "Kunlik savol yoqildi." });
    } else {
      await tg("sendMessage", { chat_id: id, text: "Ilovani ochish uchun tugmani bosing.", reply_markup: open("📚 Ilovani ochish") });
    }
  } else if (u.poll_answer) {
    // kunlik savolga javob -> statistika
    const a = u.poll_answer, id = a.user?.id;
    const { data: k } = await db.from("kunlik").select("savol_id,togri").eq("poll_id", a.poll_id).maybeSingle();
    if (!k || !id || !a.option_ids?.length) return;
    const L = "ABCD"[a.option_ids[0]];
    await db.from("javoblar").insert({ tg_id: id, savol_id: k.savol_id, tanlov: L, togri: a.option_ids[0] === k.togri, manba: "kunlik" });
  } else if (u.my_chat_member?.new_chat_member?.status === "kicked") {
    await db.from("foydalanuvchilar").update({ kunlik: false }).eq("tg_id", u.my_chat_member.from.id);
  }
}

// Telegram so'rovnoma (quiz) cheklovlariga mos savollardan bittasini tanlash
async function daily() {
  const day = Math.floor(Date.now() / 86400000);
  const qs = (await questions()).filter((t) =>
    t.savol.length <= 300 && "ABCD".split("").every((L) => t[L] && t[L].length <= 100)
  );
  const t = qs[(day * 7919) % qs.length];
  const { data: users } = await db.from("foydalanuvchilar").select("tg_id").eq("kunlik", true);
  let sent = 0;
  for (const u of users ?? []) {
    const r = await tg("sendPoll", {
      chat_id: u.tg_id, type: "quiz", is_anonymous: false,
      question: t.savol.replace(/\n/g, " "),
      options: "ABCD".split("").map((L) => ({ text: t[L] })),
      correct_option_id: "ABCD".indexOf(t.javob),
      explanation: (t.izoh || `${t.modul}-modul. Batafsil — ilovada.`).slice(0, 200),
    });
    if (r.ok) { sent++; await db.from("kunlik").insert({ poll_id: r.result.poll.id, savol_id: t.id, togri: "ABCD".indexOf(t.javob) }); }
    else if (r.error_code === 403) await db.from("foydalanuvchilar").update({ kunlik: false }).eq("tg_id", u.tg_id);
    await new Promise((s) => setTimeout(s, 50));
  }
  return { savol: t.id, sent };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const url = new URL(req.url);
  const path = url.pathname.replace(/^.*\/api/, "");
  try {
    if (path === "/bot") {
      if (req.headers.get("x-telegram-bot-api-secret-token") !== env("WEBHOOK_SECRET")) return json({ ok: false }, 401);
      await bot(await req.json());
      return json({ ok: true });
    }
    if (path === "/setup" || path === "/daily" || path === "/diag") {
      if (!env("CRON_KEY") || url.searchParams.get("key") !== env("CRON_KEY")) return json({ ok: false }, 401);
      if (path === "/diag") {
        // Tekshiruv: webhook holati va bazaga yozish
        const w = await tg("getWebhookInfo", {});
        const ins = await db.from("sozlamalar").upsert({ kalit: "diag", qiymat: { t: new Date().toISOString() } });
        const r = w.result || {};
        return json({ token: !!env("BOT_TOKEN"), tg_ok: w.ok, url_ok: r.url === `${env("SUPABASE_URL")}/functions/v1/api/bot`,
          pending: r.pending_update_count, last_error: r.last_error_message, last_error_date: r.last_error_date,
          db_write: ins.error ? ins.error.message : "ok", webapp: env("WEBAPP_URL") });
      }
      if (path === "/daily") return json(await daily());
      const hook = `${env("SUPABASE_URL")}/functions/v1/api/bot`;
      return json({
        webhook: await tg("setWebhook", { url: hook, secret_token: env("WEBHOOK_SECRET"), allowed_updates: ["message", "poll_answer", "my_chat_member"] }),
        menu: await tg("setChatMenuButton", { menu_button: { type: "web_app", text: "Ilova", web_app: { url: appUrl() } } }),
        commands: await tg("setMyCommands", { commands: [
          { command: "start", description: "Boshlash" },
          { command: "toxtat", description: "Kunlik savolni oʻchirish" },
          { command: "davom", description: "Kunlik savolni yoqish" },
        ] }),
      });
    }
    if (path === "/content") return json(await content());

    const body = await req.json().catch(() => ({}));
    const uid = await tgUser(body.initData);
    if (path === "/answer") {
      if (!uid) return json({ ok: false, error: "auth" }, 401);
      const rows = (body.answers ?? []).slice(0, 200).map((a: any) => ({
        tg_id: uid, savol_id: String(a.id).slice(0, 20), tanlov: String(a.L || "").slice(0, 1),
        togri: !!a.ok, ms: Math.max(0, Math.min(Number(a.ms) || 0, 3600000)),
        vaqt: a.at ? new Date(a.at).toISOString() : undefined,
      }));
      await touchUser(uid);
      if (rows.length) { const { error } = await db.from("javoblar").insert(rows); if (error) throw error; }
      return json({ ok: true, n: rows.length });
    }
    if (path.startsWith("/admin/")) {
      if (!isAdmin(uid)) return json({ ok: false, error: "admin" }, 403);
      if (path === "/admin/answers") {
        const from = Number(body.from) || 0;
        const { data, error } = await db.from("javoblar").select("id,tg_id,savol_id,tanlov,togri,ms").order("id").range(from, from + 999);
        if (error) throw error;
        const { count } = await db.from("foydalanuvchilar").select("*", { count: "exact", head: true });
        return json({ rows: data.map((r) => ({ u: r.tg_id, id: r.savol_id, L: r.tanlov, ok: r.togri, ms: r.ms })), more: data.length === 1000, users: count });
      }
      if (path === "/admin/edit") {
        const id = String(body.id);
        if (body.data && Object.keys(body.data).length) await db.from("tahrirlar").upsert({ savol_id: id, data: body.data, vaqt: new Date().toISOString() });
        else await db.from("tahrirlar").delete().eq("savol_id", id);
        return json({ ok: true });
      }
      if (path === "/admin/video") {
        await db.from("sozlamalar").upsert({ kalit: "video", qiymat: body.video ?? {} });
        return json({ ok: true });
      }
    }
    return json({ ok: false, error: "not found" }, 404);
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "server" }, 500);
  }
});
