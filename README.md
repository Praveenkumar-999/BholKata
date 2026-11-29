# BolKhata — Voice-First Udhaar Khata PWA

**Live Website:** https://bholkata333.vercel.app/

BolKhata is a voice-first credit ledger (*udhaar khata*) web app for Indian shopkeepers (kirana stores, tea stalls, street vendors), built with React, Vite, TypeScript, Tailwind CSS, Dexie (IndexedDB), Web Speech API, and an optional Gemini AI backend proxy.

## Features
- **Voice-First Ledger**: Tap the glowing mic orb to record credit or payments in mixed Telugu, Hindi, Tamil, Kannada, or English (e.g. `"Ramesh ki 2 kg rice udhaar lo rayi"`).
- **Confirmation Sheet**: Reads back understood items and amount aloud; confirm by tap or spoken `"yes / haan / avunu"`.
- **Voice Queries & Commands**: Ask `"Who owes me money?"`, `"How much does Ramesh owe?"`, `"What did I earn today?"`, or say `"Undo last entry"`, `"Add payment 500 for Lakshmi"`.
- **Flow Mode Dictation**: Press-and-hold mic (or `Ctrl+Space`) in any text field to dictate, remove fillers, fix self-corrections, convert spoken numbers, and run in-place commands (`"make it polite"`, `"translate to Telugu"`, `"change amount to 500"`).
- **Offline-First PWA**: Works offline with IndexedDB (Dexie) and a service worker; falls back to Demo Mode rule-based parsing when no API key or internet is available.

## Setup

```bash
npm install
cp .env.example .env
# Optionally add GEMINI_API_KEY in .env
npm run dev
```

- Frontend runs at `http://localhost:5173`
- API proxy runs at `http://localhost:8787`

## Environment Variables (`.env`)
- `GEMINI_API_KEY`: Optional Gemini API key (server-side only, never exposed to client). Without it, Demo Mode rule-based parsing is active.
- `GEMINI_MODEL`: Defaults to `gemini-2.0-flash`.
- `PORT`: Express proxy port (default `8787`).

## 60-Second Demo Script
1. **Onboarding (10s)**: Pick Telugu or English on the voice language screen, step through Speak → Confirm → Done.
2. **Voice Credit Entry (15s)**: Tap the glowing mic orb, speak `"Ramesh took 2 kg rice and 1 litre oil, pay later"`, hear the confirmation, and tap **Correct**.
3. **Voice Query (10s)**: Tap the mic and ask `"Who owes me money?"` — BolKhata speaks and displays the answer.
4. **Flow Mode & Reminder (15s)**: Open **Reminders**, tap the Flow magic icon on Venkat's message, run `"make it polite"` and `"translate to Telugu"`, then tap **WhatsApp**.
5. **Offline Mode (10s)**: Toggle browser offline mode and refresh — all 8 customers, balances, and voice Demo Mode continue working seamlessly.
