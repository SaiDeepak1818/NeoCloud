<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/cd7280d9-63c3-4d0f-a4b6-4fa64b64f4c7

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Copy `.env.example` to `.env` and set `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD`. The password must be at least 10 characters; use a unique, strong password. Keep `.env` private and out of source control.
3. Optionally set `GEMINI_API_KEY` in `.env` to your Gemini API key.
4. Run the app:
   `npm run dev`

The first startup creates or updates the configured super-admin account. Sign in through the platform login screen, then use **Admin & Forensics → Users & Roster → Create account** to add students, trainers, managers, and additional super admins. Platform passwords are salted and hashed; sessions use an HttpOnly cookie.

Platform accounts are currently stored in the local SQLite database at `database/neocloud.sqlite`. MongoDB Atlas credentials do not configure this application.

The bootstrap super-admin password is synced from `.env` on server startup. To rotate it, update `SUPER_ADMIN_PASSWORD` there and restart the server.
