# AYESHA BOT — Facebook Page Messenger Auto Reply

A small Node.js + Express starter with a neon dashboard, keyword replies, Meta webhook verification, and Messenger Send API integration.

## Important
- This works with a **Facebook Page**, not a personal Facebook profile.
- It does not use Facebook cookies, scrape accounts, or automate personal profiles.
- Meta permissions, app review, Page roles, messaging policies, and the 24-hour messaging window apply.
- Never share your Page Access Token, App Secret, or dashboard password in chat.

## Run locally
1. Install Node.js 20+.
2. Copy `.env.example` to `.env`.
3. Set `VERIFY_TOKEN`, `PAGE_ACCESS_TOKEN`, and a strong `ADMIN_PASSWORD`.
4. Run `npm install` then `npm start`.
5. Open `http://localhost:3000` and sign in with `ADMIN_USER` / `ADMIN_PASSWORD`.

## Deploy to Render
1. Upload this project to a GitHub repository.
2. In Render, create a new Web Service from that repository.
3. Build command: `npm install`; Start command: `npm start`.
4. Add environment variables from `.env.example` in Render. Do not commit `.env`.
5. Copy the public HTTPS service URL, then set the Meta webhook callback to `https://YOUR-SERVICE.onrender.com/webhook`.
6. Enter the same `VERIFY_TOKEN` in Meta. Subscribe to the Page `messages` webhook field.
7. Connect the Facebook Page and generate a Page Access Token with the required Messenger permissions.

## Meta setup
Use Meta for Developers → your app → Messenger API Settings / Webhooks. Add the webhook callback URL and verify token. Ensure the app is connected to the intended Page and subscribed to `messages`. Meta's current setup screens and required permissions can vary by app/use case.

Official guides:
- https://developers.facebook.com/docs/messenger-platform/getting-started/quick-start
- https://developers.facebook.com/docs/graph-api/webhooks/getting-started/webhooks-for-pages

## Free hosting limitations
Render's free web service may sleep after inactivity and its local filesystem is ephemeral. This starter writes `rules.json` locally, so rule changes can be lost after a restart/redeploy. For reliable persistent rules, connect a database or persistent disk. Free hosting does not guarantee 24/7 availability.

## Dashboard
The dashboard is protected with HTTP Basic Auth using `ADMIN_USER` and `ADMIN_PASSWORD`. Change the default admin password before deploying.
