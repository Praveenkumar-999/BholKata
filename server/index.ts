import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const app = express();
const PORT = Number(process.env.PORT) || 8787;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim() || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-2.0-flash';

// Optional WhatsApp providers
const CALLMEBOT_API_KEY = process.env.CALLMEBOT_API_KEY?.trim() || '';
const WHATSAPP_CLOUD_TOKEN = process.env.WHATSAPP_CLOUD_TOKEN?.trim() || '';
const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || '';
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID?.trim() || '';
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN?.trim() || '';
const TWILIO_WHATSAPP_FROM = process.env.TWILIO_WHATSAPP_FROM?.trim() || 'whatsapp:+14155238886';

app.use(cors());
app.use(express.json({ limit: '1mb' }));

interface WhatsAppDeliveryLog {
  id: string;
  to: string;
  message: string;
  provider: 'meta-cloud' | 'twilio' | 'callmebot' | 'simulated';
  status: 'sent' | 'failed';
  detail: string;
  timestamp: number;
}

interface ScheduledOwnerJob {
  enabled: boolean;
  ownerPhone: string;
  frequencyMs: number;
  dailyMessage: string;
  overdueRemindersText: string;
  lastSentAt: number;
}

const deliveryLogs: WhatsAppDeliveryLog[] = [];
let scheduledJob: ScheduledOwnerJob | null = null;

function getConfiguredWhatsAppProvider(): 'meta-cloud' | 'twilio' | 'callmebot' | 'simulated' {
  if (WHATSAPP_CLOUD_TOKEN && WHATSAPP_PHONE_NUMBER_ID) return 'meta-cloud';
  if (TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN) return 'twilio';
  if (CALLMEBOT_API_KEY) return 'callmebot';
  return 'simulated';
}

function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  return digits.length === 10 ? `91${digits}` : digits;
}

async function sendWhatsAppMessage(toPhone: string, message: string): Promise<WhatsAppDeliveryLog> {
  const to = normalizePhoneDigits(toPhone);
  const provider = getConfiguredWhatsAppProvider();
  const timestamp = Date.now();
  const id = `wa-${timestamp}-${Math.random().toString(36).slice(2, 6)}`;

  let log: WhatsAppDeliveryLog;

  try {
    if (provider === 'meta-cloud') {
      const res = await fetch(
        `https://graph.facebook.com/v20.0/${encodeURIComponent(WHATSAPP_PHONE_NUMBER_ID)}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${WHATSAPP_CLOUD_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to,
            type: 'text',
            text: { body: message },
          }),
        },
      );
      if (!res.ok) throw new Error(await res.text());
      log = { id, to, message, provider, status: 'sent', detail: 'Delivered via Meta WhatsApp Cloud API', timestamp };
    } else if (provider === 'twilio') {
      const auth = Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64');
      const form = new URLSearchParams({
        From: TWILIO_WHATSAPP_FROM,
        To: `whatsapp:+${to}`,
        Body: message,
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(TWILIO_ACCOUNT_SID)}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        },
      );
      if (!res.ok) throw new Error(await res.text());
      log = { id, to, message, provider, status: 'sent', detail: 'Delivered via Twilio WhatsApp API', timestamp };
    } else if (provider === 'callmebot') {
      const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(to)}&text=${encodeURIComponent(
        message,
      )}&apikey=${encodeURIComponent(CALLMEBOT_API_KEY)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(await res.text());
      log = { id, to, message, provider, status: 'sent', detail: 'Delivered via CallMeBot WhatsApp API', timestamp };
    } else {
      log = {
        id,
        to,
        message,
        provider: 'simulated',
        status: 'sent',
        detail: 'Auto-dispatched in Demo Mode (add CALLMEBOT_API_KEY, Twilio, or Meta token in .env for live WhatsApp)',
        timestamp,
      };
    }
  } catch (err) {
    log = {
      id,
      to,
      message,
      provider,
      status: 'failed',
      detail: err instanceof Error ? err.message : 'WhatsApp send failed',
      timestamp,
    };
  }

  deliveryLogs.unshift(log);
  if (deliveryLogs.length > 50) deliveryLogs.pop();
  return log;
}

// Background scheduler (long-running Node server only; serverless runs on demand)
if (!process.env.VERCEL) {
  setInterval(() => {
    if (!scheduledJob || !scheduledJob.enabled || !scheduledJob.ownerPhone.trim()) return;
    const now = Date.now();
    if (now - scheduledJob.lastSentAt >= scheduledJob.frequencyMs) {
      scheduledJob.lastSentAt = now;
      const combined = scheduledJob.overdueRemindersText
        ? `${scheduledJob.dailyMessage}\n\n${scheduledJob.overdueRemindersText}`
        : scheduledJob.dailyMessage;
      void sendWhatsAppMessage(scheduledJob.ownerPhone, combined);
    }
  }, 30_000);
}

async function callGemini(systemPrompt: string, userPrompt: string): Promise<string> {
  if (!GEMINI_API_KEY) {
    throw new Error('NO_API_KEY');
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini error ${res.status}: ${errText}`);
  }
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Empty Gemini response');
  }
  return text;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(GEMINI_API_KEY),
    whatsappProvider: getConfiguredWhatsAppProvider(),
    mode: GEMINI_API_KEY ? 'gemini' : 'demo',
  });
});

app.post('/api/whatsapp/send', async (req, res) => {
  const { to, message } = req.body as { to?: string; message?: string };
  if (!to || !message) {
    return res.status(400).json({ error: 'Missing to or message' });
  }
  const log = await sendWhatsAppMessage(to, message);
  if (scheduledJob) scheduledJob.lastSentAt = Date.now();
  return res.json(log);
});

app.post('/api/whatsapp/schedule', (req, res) => {
  const { enabled, ownerPhone, frequencyMs, dailyMessage, overdueRemindersText } = req.body as {
    enabled: boolean;
    ownerPhone: string;
    frequencyMs: number;
    dailyMessage: string;
    overdueRemindersText: string;
  };
  scheduledJob = {
    enabled: Boolean(enabled),
    ownerPhone: ownerPhone || '',
    frequencyMs: Math.max(60_000, Number(frequencyMs) || 3_600_000),
    dailyMessage: dailyMessage || '',
    overdueRemindersText: overdueRemindersText || '',
    lastSentAt: scheduledJob?.lastSentAt ?? Date.now(),
  };
  res.json({ ok: true, provider: getConfiguredWhatsAppProvider(), scheduledJob });
});

app.get('/api/whatsapp/logs', (_req, res) => {
  res.json({
    provider: getConfiguredWhatsAppProvider(),
    logs: deliveryLogs,
  });
});

app.post('/api/parse-voice', async (req, res) => {
  if (!GEMINI_API_KEY) {
    return res.json({ fallback: true, reason: 'NO_API_KEY' });
  }
  try {
    const { transcript, language, customers, priceList, dictionary } = req.body as {
      transcript: string;
      language: string;
      customers: Array<{ name: string }>;
      priceList: Array<{ name: string; unit: string; price: number }>;
      dictionary: Array<{ spoken: string; corrected: string }>;
    };

    const systemPrompt = `You are BolKhata's voice ledger parser for Indian kirana shops.
Input can be Telugu, Hindi, Tamil, Kannada, English, or mixed (e.g. "Ramesh ki 2 kg rice udhaar lo rayi").
Return strict JSON with one of these intents:
1. "entry": { intent: "entry", customerName: string, type: "credit"|"payment", items: [{ name: string, quantity: number, unit: string, price: number }], totalAmount: number, confidence: number, uncertainWords: string[], followUpQuestion?: string }
2. "query": { intent: "query", queryType: "who_owes"|"customer_balance"|"today_earnings"|"overdue_customers", customerName?: string }
3. "command": { intent: "command", commandType: "undo_last"|"remind_customer"|"open_customers"|"open_reminders"|"open_reports"|"open_home", customerName?: string }
Use the provided priceList to estimate item prices when amount is not spoken. Use dictionary corrections and match customer names closely.`;

    const userPrompt = JSON.stringify({ transcript, language, customers, priceList, dictionary });
    const raw = await callGemini(systemPrompt, userPrompt);
    const parsed = JSON.parse(raw);
    return res.json({ fallback: false, data: parsed });
  } catch (err) {
    return res.json({ fallback: true, reason: err instanceof Error ? err.message : 'PARSE_ERROR' });
  }
});

app.post('/api/flow-cleanup', async (req, res) => {
  if (!GEMINI_API_KEY) {
    return res.json({ fallback: true, reason: 'NO_API_KEY' });
  }
  try {
    const { rawText, currentText, command, language, dictionary } = req.body as {
      rawText: string;
      currentText?: string;
      command?: string;
      language: string;
      dictionary: Array<{ spoken: string; corrected: string }>;
    };

    const systemPrompt = `You are BolKhata Flow Mode, a dictation cleanup and rewrite assistant for Indian shopkeepers.
Rules:
- Remove filler words ("uh", "umm", "ante", "matlab", "aa").
- Resolve self-corrections (e.g., "2 kg, no wait, 3 kg" -> "3 kg").
- Add punctuation and capitalization.
- Convert spoken numbers/currency ("irwai"->20, "do sau rupaye"->"₹200").
- Preserve mixed Telugu, Hindi, and English as spoken unless a translate command is given.
- If command is provided (e.g. "make it polite", "make it shorter", "translate to Telugu", "change amount to 500"), apply it to currentText or rawText.
Return strict JSON: { "cleanedText": string, "appliedCommand": string | null }`;

    const userPrompt = JSON.stringify({ rawText, currentText, command, language, dictionary });
    const raw = await callGemini(systemPrompt, userPrompt);
    const parsed = JSON.parse(raw);
    return res.json({ fallback: false, data: parsed });
  } catch (err) {
    return res.json({ fallback: true, reason: err instanceof Error ? err.message : 'FLOW_ERROR' });
  }
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(
      `[BolKhata API] listening on http://localhost:${PORT} (mode: ${
        GEMINI_API_KEY ? 'gemini' : 'demo'
      }, whatsapp: ${getConfiguredWhatsAppProvider()})`,
    );
  });
}

export default app;
