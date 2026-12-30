const TZ = "Asia/Tehran";
const html = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const tehranDate = () => new Intl.DateTimeFormat("en-CA", {timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
function dayBounds() {
  const [y,m,d] = tehranDate().split("-").map(Number);
  const start = new Date(Date.UTC(y,m-1,d)-210*60*1000);
  return { start:start.toISOString(), end:new Date(start.getTime()+86400000).toISOString() };
}
async function googleAccessToken() {
  const {GOOGLE_CLIENT_ID,GOOGLE_CLIENT_SECRET,GOOGLE_REFRESH_TOKEN} = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) return null;
  const body = new URLSearchParams({client_id:GOOGLE_CLIENT_ID,client_secret:GOOGLE_CLIENT_SECRET,refresh_token:GOOGLE_REFRESH_TOKEN,grant_type:"refresh_token"});
  const r = await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body});
  if (!r.ok) throw new Error("Google token refresh failed: "+await r.text());
  return (await r.json()).access_token;
}
async function googleGet(url, token) {
  const r = await fetch(url,{headers:{Authorization:"Bearer "+token}});
  if (!r.ok) throw new Error("Google API error "+r.status+": "+await r.text());
  return r.json();
}
async function getCalendar(token) {
  const {start,end}=dayBounds();
  const q=new URLSearchParams({timeMin:start,timeMax:end,singleEvents:"true",orderBy:"startTime",maxResults:"30"});
  const data=await googleGet("https://www.googleapis.com/calendar/v3/calendars/primary/events?"+q,token);
  return (data.items||[]).map(e=>{
    const when=e.start?.dateTime||e.start?.date||"";
    const time=e.start?.date ? "تمام روز" : new Intl.DateTimeFormat("fa-IR",{timeZone:TZ,hour:"2-digit",minute:"2-digit"}).format(new Date(when));
    return "• "+time+" — "+html(e.summary||"بدون عنوان")+(e.location?" | "+html(e.location):"");
  });
}
async function getEmails(token) {
  const data=await googleGet("https://gmail.googleapis.com/gmail/v1/users/me/messages?q=is%3Aunread%20newer_than%3A2d&maxResults=8",token);
  const items=[];
  for (const m of (data.messages||[]).slice(0,8)) {
    const msg=await googleGet("https://gmail.googleapis.com/gmail/v1/users/me/messages/"+m.id+"?format=metadata&metadataHeaders=From&metadataHeaders=Subject",token);
    const h=msg.payload?.headers||[];
    const get=n=>h.find(x=>x.name.toLowerCase()===n.toLowerCase())?.value||"";
    items.push("• "+html(get("From"))+" — "+html(get("Subject")||"(بدون موضوع)"));
  }
  return items;
}
async function sendTelegram(text) {
  const {TELEGRAM_BOT_TOKEN,TELEGRAM_CHAT_ID}=process.env;
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) throw new Error("Missing Telegram environment variables");
  const r=await fetch("https://api.telegram.org/bot"+TELEGRAM_BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:TELEGRAM_CHAT_ID,text,parse_mode:"HTML",disable_web_page_preview:true})});
  if (!r.ok) throw new Error("Telegram send failed: "+await r.text());
}
export default async function handler(req,res) {
  if (req.method!=="GET" && req.method!=="POST") return res.status(405).send("Method not allowed");
  const secret=process.env.CRON_SECRET;
  if (!secret || req.headers.authorization!=="Bearer "+secret) return res.status(401).json({error:"Unauthorized"});
  try {
    const date=tehranDate();
    let calendar=[],emails=[],googleReady=false;
    const token=await googleAccessToken();
    if (token) {
      googleReady=true;
      const results=await Promise.allSettled([getCalendar(token),getEmails(token)]);
      if (results[0].status==="fulfilled") calendar=results[0].value;
      if (results[1].status==="fulfilled") emails=results[1].value;
    }
    const reminders=(process.env.DAILY_REMINDERS||"").split(";").map(x=>x.trim()).filter(Boolean);
    const sections=[
      "☀️ <b>THE DAILY BRIEF</b>",
      "<i>"+html(date)+" | برنامه امروز تو</i>",
      "",
      "📅 <b>تقویم امروز</b>",
      ...(calendar.length?calendar:["• "+(googleReady?"رویدادی ثبت نشده.":"اتصال Google هنوز تنظیم نشده است.")]),
      "",
      "📨 <b>ایمیل‌های خوانده‌نشده</b>",
      ...(emails.length?emails:["• "+(googleReady?"ایمیل خوانده‌نشده‌ی جدیدی پیدا نشد.":"اتصال Gmail هنوز تنظیم نشده است.")]),
      "",
      "🧭 <b>یادآوری‌های شخصی</b>",
      ...(reminders.length?reminders.map(x=>"• "+html(x)):["• هنوز یادآوری شخصی تعریف نکرده‌ای."]),
      "",
      "🧠 <b>یادگیری روزانه | BIM</b>",
      "در BIM، مدل 4D با اتصال مدل سه‌بعدی به زمان‌بندی پروژه ساخته می‌شود. تمرین امروز: برای یک فعالیت اجرایی، عناصر مدل، مدت‌زمان و پیش‌نیازهای آن را مشخص کن.",
      "",
      "✅ <b>چک‌لیست کوتاه</b>",
      "☐ مهم‌ترین کار امروز را مشخص کن.",
      "☐ یک ایمیل نیازمند پاسخ را بررسی کن.",
      "☐ در پایان روز، کارهای انجام‌نشده را به‌روزرسانی کن.",
      "",
      "<i>یک قدم کوچک و پیوسته، از برنامه‌ی کاملِ اجرا‌نشده بهتر است.</i>"
    ];
    await sendTelegram(sections.join("\n"));
    return res.status(200).json({ok:true,date,calendarItems:calendar.length,emailItems:emails.length});
  } catch(e) {
    console.error(e);
    return res.status(500).json({error:e.message});
  }
}
