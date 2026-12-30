import { createNewspaperImage } from "../lib/newspaper.js";

const TZ = "Asia/Tehran";
function dateInfo() {
  const now = new Date();
  const weekday = new Intl.DateTimeFormat("fa-IR", {timeZone:TZ, weekday:"long"}).format(now);
  const gregorian = new Intl.DateTimeFormat("en-GB", {timeZone:TZ, year:"numeric", month:"long", day:"numeric"}).format(now);
  const persian = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {timeZone:TZ, year:"numeric", month:"long", day:"numeric"}).format(now);
  return {weekday, gregorian, persian};
}
function gymPlan(weekday) {
  if (weekday === "یکشنبه" || weekday === "سه‌شنبه") return "باشگاه: ۱۶:۳۰ تا ۱۷:۳۰";
  if (weekday === "پنجشنبه") return "باشگاه: ۱۰:۳۰ تا ۱۱:۳۰";
  return "امروز برنامه‌ی باشگاه نداری.";
}
function weatherDescription(code) {
  if (code === 0) return "آسمان صاف";
  if ([1,2].includes(code)) return "کمی تا نیمه‌ابری";
  if (code === 3) return "ابری";
  if ([45,48].includes(code)) return "مه‌آلود";
  if ([51,53,55,56,57].includes(code)) return "نم‌نم باران";
  if ([61,63,65,66,67,80,81,82].includes(code)) return "بارانی";
  if ([71,73,75,77,85,86].includes(code)) return "برفی";
  if ([95,96,99].includes(code)) return "همراه با رعدوبرق";
  return "وضعیت متغیر";
}
async function getTehranWeather() {
  const url = "https://api.open-meteo.com/v1/forecast?latitude=35.6892&longitude=51.3890&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=Asia%2FTehran&forecast_days=1";
  const response = await fetch(url, {signal:AbortSignal.timeout(10000)});
  if (!response.ok) throw new Error("Weather API request failed: " + response.status);
  const data = await response.json();
  const daily = data.daily;
  if (!daily || daily.temperature_2m_max?.[0] == null || daily.temperature_2m_min?.[0] == null) throw new Error("Weather API returned incomplete daily data");
  return {
    min:Math.round(daily.temperature_2m_min[0]),
    max:Math.round(daily.temperature_2m_max[0]),
    description:weatherDescription(daily.weather_code?.[0])
  };
}
async function sendTelegramPhoto(imageBuffer, caption) {
  const {TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID} = process.env;
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) throw new Error("Missing Telegram environment variables");
  const form = new FormData();
  form.append("chat_id", TELEGRAM_CHAT_ID);
  form.append("caption", caption);
  form.append("photo", new Blob([imageBuffer], {type:"image/png"}), "the-daily-brief.png");
  const response = await fetch("https://api.telegram.org/bot" + TELEGRAM_BOT_TOKEN + "/sendPhoto", {method:"POST",body:form});
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error("Telegram photo send failed: " + JSON.stringify(result));
}
export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).send("Method not allowed");
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== "Bearer " + secret) return res.status(401).json({error:"Unauthorized"});
  try {
    const {weekday, gregorian, persian} = dateInfo();
    let weather = null;
    let weatherIncluded = false;
    try {
      weather = await getTehranWeather();
      weatherIncluded = true;
    } catch (error) {
      console.error("Weather unavailable:", error);
    }
    const image = await createNewspaperImage({
      weekday, gregorian, persian, weather, weatherIncluded,
      gymText:gymPlan(weekday)
    });
    const imageBuffer = Buffer.from(await image.arrayBuffer());
    await sendTelegramPhoto(imageBuffer, "THE DAILY BRIEF · " + weekday + " · " + gregorian);
    return res.status(200).json({ok:true, weekday, weatherIncluded, gymIncluded:weekday === "یکشنبه" || weekday === "سه‌شنبه" || weekday === "پنجشنبه", imageSent:true});
  } catch (error) {
    console.error("Newspaper generation failed:", error);
    return res.status(500).json({error:error.message});
  }
}
