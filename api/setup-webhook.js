export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).send("Method not allowed");
  const secret = process.env.CRON_SECRET;
  if (!secret || req.query.key !== secret) return res.status(401).send("Unauthorized");
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return res.status(500).send("Telegram token is not configured");
  const webhookUrl = "https://the-daily-brief-delinarobat-6631.vercel.app/api/telegram-webhook?secret=" + encodeURIComponent(secret);
  const response = await fetch("https://api.telegram.org/bot" + token + "/setWebhook", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url: webhookUrl, allowed_updates: ["message"] })
  });
  const result = await response.json();
  if (!response.ok || !result.ok) {
    console.error("Telegram setWebhook failed", result);
    return res.status(502).json({ ok: false, description: result.description || "Telegram webhook setup failed" });
  }
  return res.status(200).json({ ok: true, message: "Telegram webhook registered." });
}
