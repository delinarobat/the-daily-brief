export default async function handler(req,res) {
  if (req.method!=="POST") return res.status(405).send("Method not allowed");
  if (!process.env.CRON_SECRET || req.query.secret!==process.env.CRON_SECRET) return res.status(401).send("Unauthorized");
  const update=req.body||{};
  const chatId=update.message?.chat?.id;
  const text=update.message?.text||"";
  if (!chatId) return res.status(200).json({ok:true});
  const reply=text.startsWith("/start")
    ? "سلام! روزنامه‌ی The Daily Brief آماده‌ی راه‌اندازی است. برای دریافت نسخه‌ی روزانه، شناسه‌ی گفت‌وگوی خودت را در متغیر TELEGRAM_CHAT_ID در Vercel تنظیم کن. Chat ID: "+chatId
    : "پیامت دریافت شد. در نسخه‌ی فعلی، این ربات روزنامه‌ی روزانه را ارسال می‌کند.";
  await fetch("https://api.telegram.org/bot"+process.env.TELEGRAM_BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:chatId,text:reply})});
  return res.status(200).json({ok:true});
}
