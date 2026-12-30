const TZ = "Asia/Tehran";
const html = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function dateInfo() {
  const now = new Date();
  const weekday = new Intl.DateTimeFormat("en-US", {timeZone:TZ, weekday:"long"}).format(now);
  const gregorian = new Intl.DateTimeFormat("en-GB", {timeZone:TZ, year:"numeric", month:"long", day:"numeric"}).format(now);
  const persian = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {timeZone:TZ, year:"numeric", month:"long", day:"numeric"}).format(now);
  return {weekday, gregorian, persian};
}
function gymPlan(weekday) {
  if (weekday === "Sunday" || weekday === "Tuesday") return "• باشگاه: ۱۶:۳۰ تا ۱۷:۳۰";
  if (weekday === "Thursday") return "• باشگاه: ۱۰:۳۰ تا ۱۱:۳۰";
  return "• امروز برنامه‌ی باشگاه نداری.";
}
async function sendTelegram(message) {
  const {TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID} = process.env;
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) throw new Error("Missing Telegram environment variables");
  const r = await fetch("https://api.telegram.org/bot" + TELEGRAM_BOT_TOKEN + "/sendMessage", {
    method:"POST",
    headers:{"content-type":"application/json"},
    body:JSON.stringify({chat_id:TELEGRAM_CHAT_ID, text:message, parse_mode:"HTML", disable_web_page_preview:true})
  });
  if (!r.ok) throw new Error("Telegram send failed: " + await r.text());
}
export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).send("Method not allowed");
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== "Bearer " + secret) return res.status(401).json({error:"Unauthorized"});
  try {
    const {weekday, gregorian, persian} = dateInfo();
    const reminders = (process.env.DAILY_REMINDERS || "").split(";").map(x => x.trim()).filter(Boolean);
    const sections = [
      "☀️ <b>THE DAILY BRIEF</b>",
      "<i>" + html(gregorian) + " | " + html(persian) + "</i>",
      "",
      "🏋️ <b>برنامه‌ی امروز</b>",
      gymPlan(weekday),
      ...(reminders.length ? reminders.map(x => "• " + html(x)) : []),
      "",
      "🧠 <b>یادگیری روزانه | BIM</b>",
      "در BIM، مدل 4D با اتصال مدل سه‌بعدی به زمان‌بندی پروژه ساخته می‌شود. تمرین امروز: برای یک فعالیت اجرایی، عناصر مدل، مدت‌زمان و پیش‌نیازهای آن را مشخص کن.",
      "",
      "✅ <b>چک‌لیست کوتاه</b>",
      "☐ مهم‌ترین کار امروز را مشخص کن.",
      "☐ یک بخش کوتاه برای یادگیری در نظر بگیر.",
      "☐ در پایان روز، کارهای انجام‌نشده را مرور کن.",
      "",
      "<i>یک قدم کوچک و پیوسته، از برنامه‌ی کاملِ اجرا‌نشده بهتر است.</i>"
    ];
    await sendTelegram(sections.join("\n"));
    return res.status(200).json({ok:true, weekday, gymIncluded:weekday === "Sunday" || weekday === "Tuesday" || weekday === "Thursday"});
  } catch (e) {
    console.error(e);
    return res.status(500).json({error:e.message});
  }
}
