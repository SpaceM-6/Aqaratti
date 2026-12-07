// ============================================================================
// user-digest: بريد يومي لكل مستخدم حفظ بحثًا وفعّل تنبيهاته، فيه العقارات الجديدة المطابقة
// (إشعارات kind = 'match' التي أنشأها trigger notify_saved_search_matches ولم تُرسل بالبريد بعد).
// يُستدعى مرة يوميًا من pg_cron (supabase/saved_search_digest.sql) بنفس السر NOTIFY_SECRET.
// الإعدادات (Edge Functions → Secrets) هي نفسها لدالة notify-admin: SMTP_USER و SMTP_PASS و NOTIFY_SECRET.
// ============================================================================
import { createClient } from "npm:@supabase/supabase-js@2";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

const SITE = "https://anaaqar.com";
const MAX_ITEMS = 10;

const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// العنوان العربي بترميز Base64 (RFC 2047) مقسّمًا، كما في notify-admin، حتى لا يتكسّر في صناديق البريد
function encodeSubject(text: string) {
  const enc = new TextEncoder();
  const words: string[] = [];
  let chunk = "";
  for (const ch of Array.from(text)) {
    if (enc.encode(chunk + ch).length > 45) { words.push(chunk); chunk = ""; }
    chunk += ch;
  }
  if (chunk) words.push(chunk);
  const b64 = (t: string) => btoa(String.fromCharCode(...enc.encode(t)));
  return "AnaAqar | " + words.map((w) => `=?UTF-8?B?${b64(w)}?=`).join(" ");
}

type Note = { id: number; user_id: string; title: string; body: string | null; url: string | null; created_at: string };

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = Deno.env.get("NOTIFY_SECRET");
  if (!secret || req.headers.get("x-notify-secret") !== secret) return new Response("Unauthorized", { status: 401 });

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const since = new Date(Date.now() - 3 * 864e5).toISOString();
  const { data, error } = await sb.from("user_notifications")
    .select("id,user_id,title,body,url,created_at")
    .eq("kind", "match").is("emailed_at", null).is("read_at", null).gte("created_at", since)
    .order("id", { ascending: false }).limit(5000);
  if (error) return new Response("Query failed: " + error.message, { status: 500 });

  const byUser = new Map<string, Note[]>();
  for (const n of (data || []) as Note[]) { const l = byUser.get(n.user_id) || []; l.push(n); byUser.set(n.user_id, l); }

  const user = Deno.env.get("SMTP_USER")!;
  const client = new SMTPClient({
    connection: { hostname: Deno.env.get("SMTP_HOST") ?? "smtp.zoho.com", port: 465, tls: true, auth: { username: user, password: Deno.env.get("SMTP_PASS")! } },
  });

  let sent = 0, skipped = 0;
  for (const [uid, notes] of byUser) {
    const ids = notes.map((n) => n.id);
    try {
      const { data: u } = await sb.auth.admin.getUserById(uid);
      const to = u?.user?.email;
      if (to && u?.user?.email_confirmed_at) {
        const items = notes.slice(0, MAX_ITEMS).map((n) => {
          const link = n.url && /^[\w\-./?=&%]+$/.test(n.url) ? `${SITE}/${n.url.replace(/^\//, "")}` : `${SITE}/my.html#notifications`;
          return `<tr><td style="padding:10px 12px;border-bottom:1px solid #f1f5f9">
              <div style="font-weight:700;color:#0f172a">${esc(n.body || n.title)}</div>
              <div style="color:#64748b;font-size:12px;margin:2px 0 6px">${esc(n.title)}</div>
              <a href="${esc(link)}" style="color:#00857a;font-weight:700;text-decoration:none">عرض العقار ←</a></td></tr>`;
        }).join("");
        const more = notes.length > MAX_ITEMS ? `<p style="padding:0 18px;color:#64748b">و${notes.length - MAX_ITEMS} عقارات أخرى في «قوائمي».</p>` : "";
        const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden">
          <div style="background:#00857a;color:#fff;padding:14px 18px;font-size:18px;font-weight:700">عقارات جديدة تطابق بحثك</div>
          <p style="padding:12px 18px 0;color:#334155;margin:0">نزلت على أنا عقار عقارات جديدة تطابق البحث الذي حفظته:</p>
          <table style="width:100%;border-collapse:collapse;font-size:14px;margin:8px 0">${items}</table>${more}
          <div style="padding:12px 18px 18px"><a href="${SITE}/my.html#searches" style="display:inline-block;background:#192038;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:700">عمليات البحث المحفوظة</a></div>
          <div style="padding:10px 18px;background:#f8fafc;color:#94a3b8;font-size:12px">وصلتك هذه الرسالة لأنك فعّلت التنبيهات لبحث محفوظ في أنا عقار. لإيقافها افتح «قوائمي» ← عمليات البحث المحفوظة وأوقف التنبيه.</div></div>`;
        await client.send({
          from: `أنا عقار <${user}>`, to: [to],
          subject: encodeSubject(notes.length === 1 ? "🏠 عقار جديد يطابق بحثك المحفوظ" : "🏠 عقارات جديدة تطابق بحثك المحفوظ"),
          html,
        });
        sent++;
      } else skipped++;
      await sb.from("user_notifications").update({ emailed_at: new Date().toISOString() }).in("id", ids);
    } catch (e) {
      console.error("user-digest failed for user", uid, e);
    }
  }
  try { await client.close(); } catch { /* ignore */ }
  return new Response(JSON.stringify({ users: byUser.size, sent, skipped }), { status: 200, headers: { "content-type": "application/json" } });
});
