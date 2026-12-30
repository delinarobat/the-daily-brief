const TZ = "Asia/Tehran";
const html = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function dateInfo() {
  const now = new Date();
  const weekday = new Intl.DateTimeFormat("fa-IR", {timeZone:TZ, weekday:"long"}).format(now);
  const gregorian = new Intl.DateTimeFormat("en-GB", {timeZone:TZ, year:"numeric", month:"long", day:"numeric"}).format(now);
  const persian = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {timeZone:TZ, year:"numeric", month:"long", day:"numeric"}).format(now);
  return {weekday, gregorian, persian};
}
function gymPlan(weekday) {
  if (weekday === "یکشنبه" || weekday === "سه‌شنبه") return "• باشگاه: ۱۶:۳۰ تا ۱۷:۳۰";
  if (weekday === "پنجشنبه") return "• باشگاه: ۱۰:۳۰ تا ۱۱:۳۰";
  return "• امروز برنامه‌ی باشگاه نداری.";
}
function weatherDescription(code) {
  if (code === 0) return "آسمان صاف";
  if ([1, 2].includes(code)) return "کمی تا نیمه‌ابری";
  if (code === 3) return "ابری";
  if ([45, 48].includes(code)) return "مه‌آلود";
  if ([51, 53, 55, 56, 57].includes(code)) return "نم‌نم باران";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "بارانی";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "برفی";
  if ([95, 96, 99].includes(code)) return "همراه با رعدوبرق";
  return "وضعیت متغیر";
}
async function getTehranWeather() {
  const url = "https://api.open-meteo.com/v1/forecast?latitude=35.6892&longitude=51.3890&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=Asia%2FTehran&forecast_days=1";
  const response = await fetch(url, {signal:AbortSignal.timeout(10000)});
  if (!response.ok) throw new Error("Weather API request failed: " + response.status);
  const data = await response.json();
  const daily = data.daily;
  if (!daily || daily.temperature_2m_max?.[0] == null || daily.temperature_2m_min?.[0] == null) {
    throw new Error("Weather API returned incomplete daily data");
  }
  return {
    min:Math.round(daily.temperature_2m_min[0]),
    max:Math.round(daily.temperature_2m_max[0]),
    description:weatherDescription(daily.weather_code?.[0])
  };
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
    let weatherLine = "• دریافت اطلاعات آب‌وهوا در حال حاضر ممکن نشد.";
    let weatherIncluded = false;
    try {
      const weather = await getTehranWeather();
      weatherLine = "• وضعیت: " + weather.description + "\n• کمینه: " + weather.min + "°C | بیشینه: " + weather.max + "°C";
      weatherIncluded = true;
    } catch (weatherError) {
      console.error("Weather unavailable:", weatherError);
    }
    const reminders = (process.env.DAILY_REMINDERS || "").split(";").map(x => x.trim()).filter(Boolean);
    const sections = [
      "☀️ <b>THE DAILY BRIEF</b>",
      "<i>" + html(weekday) + " | " + html(gregorian) + " | " + html(persian) + "</i>",
      "",
      "🌤️ <b>آب‌وهوای تهران</b>",
      weatherLine,
      '<i>منبع: <a href="https://open-meteo.com/">Open-Meteo</a></i>',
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
    return res.status(200).json({ok:true, weekday, weatherIncluded, gymIncluded:weekday === "یکشنبه" || weekday === "سه‌شنبه" || weekday === "پنجشنبه"});
  } catch (e) {
    console.error(e);
    return res.status(500).json({error:e.message});
  }
}
