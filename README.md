# Vicky Receptionist v1

Simple Node.js backend for an AI voice receptionist using:

- Express.js
- Vapi
- OpenAI API
- Twilio WhatsApp API
- Supabase

This version focuses only on the receptionist workflow first.

## What this version does

- Receives inbound Vapi webhook calls
- Returns a receptionist assistant configuration
- Handles final transcript events and end-of-call events
- Greets callers and asks why they are calling
- Supports personal, lead, existing client, and spam paths
- Transfers personal calls to the owner
- Sends lead/client summaries to the owner on WhatsApp
- Saves lead and call data to Supabase
- Prints Vapi webhook events to the console for debugging
- Tracks WhatsApp read status with Twilio status callbacks
- Escalates by phone call if the WhatsApp summary is unread

## Project structure

- `backend/server.js` - starts the Express server
- `services/callStateService.js` - keeps simple in-memory transcript state until call ends
- `agents/receptionistPrompt.js` - main voice agent instructions
- `routes/vapiRoutes.js` - Vapi webhook handling
- `routes/twilioRoutes.js` - Twilio status callback handling
- `routes/healthRoutes.js` - health check route
- `services/openaiService.js` - transcript analysis and summary logic
- `services/vapiService.js` - assistant config sent back to Vapi
- `services/whatsappService.js` - WhatsApp and phone call sending
- `services/databaseService.js` - Supabase insert/update helpers
- `services/notificationService.js` - unread follow-up worker
- `utils/env.js` - environment variable loader
- `utils/logger.js` - simple logging helper
- `database/schema.sql` - Supabase SQL tables
- `.env.example` - environment variable template

## Install

```bash
npm install
```

## Run in development

```bash
npm run dev
```

## Run normally

```bash
npm start
```

## Quick test

Open:

```text
http://localhost:3000/test
```

It should return:

```text
Vicky backend running
```

## Vapi setup

1. Expose your local server with ngrok or deploy it.
2. Set your Vapi server URL to:

```text
https://your-domain.com/webhooks/vapi
```

3. Add your backend webhook URL in Vapi so Vapi sends assistant callbacks and post-call events to:

```text
https://your-domain.com/webhooks/vapi
```

4. For inbound calls, let Vapi hit the webhook and receive the assistant config dynamically.
5. If you already created an assistant in Vapi, put its ID in `VAPI_ASSISTANT_ID`.

## Twilio setup

1. Enable WhatsApp sender or sandbox in Twilio.
2. Set the status callback URL to:

```text
https://your-domain.com/webhooks/twilio/status
```

3. Use the `whatsapp:+number` format for owner WhatsApp numbers.

## Supabase setup

1. Create a Supabase project.
2. Run the SQL in `database/schema.sql`.
3. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to `.env`.

## Important v1 notes

- Live monitoring is prepared as an alert/takeover flow, but actual listen/takeover controls are still handled in Vapi's live call tools/dashboard.
- This project uses simple polling for unread follow-up jobs every 10 minutes.
- Webhook signature verification is not added yet to keep v1 simple.
- The current call transcript buffer is in memory for v1, so restarting the server clears in-progress transcript chunks.
