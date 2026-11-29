import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const app = express();
const PORT = Number(process.env.PORT) || 8787;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim() || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-2.0-flash';

app.use(cors());
app.use(express.json({ limit: '1mb' }));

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
    mode: GEMINI_API_KEY ? 'gemini' : 'demo',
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

app.listen(PORT, () => {
  console.log(`[BolKhata API] listening on http://localhost:${PORT} (mode: ${GEMINI_API_KEY ? 'gemini' : 'demo'})`);
});
