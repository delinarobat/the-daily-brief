# The Daily Brief

A private daily Persian briefing delivered to Telegram at 08:00 Asia/Tehran.

## Features
- Daily Telegram delivery through a Vercel Cron Function
- Google Calendar events for the current Tehran day
- Unread Gmail messages from the last two days
- Personal reminders configured through environment variables
- A concise daily learning prompt and checklist

## Required Vercel environment variables
- `TELEGRAM_BOT_TOKEN`: token from BotFather (keep secret)
- `TELEGRAM_CHAT_ID`: your personal Telegram chat ID
- `CRON_SECRET`: long random secret used to protect the cron endpoint
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`: Google OAuth credentials (optional; calendar and Gmail sections are omitted until configured)
- `DAILY_REMINDERS`: optional reminders separated by semicolons

## Deployment
Import this repository into Vercel. The scheduled function is configured for 04:30 UTC, which is 08:00 in Tehran (UTC+3:30). Vercel Hobby supports daily cron schedules.

After adding environment variables, redeploy. Then send `/start` to your Telegram bot and configure the webhook using the deployed URL:
`https://YOUR_PROJECT.vercel.app/api/telegram-webhook?secret=YOUR_CRON_SECRET`

To test manually, call `/api/cron` with an Authorization header:
`Authorization: Bearer YOUR_CRON_SECRET`

Never commit bot tokens, OAuth secrets, refresh tokens, or chat IDs.
