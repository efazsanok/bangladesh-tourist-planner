// AI Trip Autopilot - thin client for the Google Gemini API (free tier).
// Uses the built-in fetch of Node 18+, so no extra npm package is needed.
// The API key stays on the server (server/.env) and is never sent to the browser.
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const isConfigured = () => Boolean(process.env.GEMINI_API_KEY);

// Pulls the JSON object out of the model's reply (it may be wrapped in a code fence).
function extractJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('AI reply did not contain JSON');
  return JSON.parse(text.slice(start, end + 1));
}

// Sends one prompt and returns the parsed JSON answer.
// Throws on any problem (no key, timeout, bad status, bad JSON) so the caller can fall back.
async function askJson({ system, user, maxTokens = 8000 }) {
  if (!isConfigured()) throw new Error('GEMINI_API_KEY is not set');
  const model = process.env.AI_MODEL || 'gemini-3.5-flash-lite';
  const res = await fetch(`${API_BASE}/${model}:generateContent`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-goog-api-key': process.env.GEMINI_API_KEY,
    },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { maxOutputTokens: maxTokens, responseMimeType: 'application/json' },
    }),
    signal: AbortSignal.timeout(Number(process.env.AI_TIMEOUT_MS) || 30000),
  });
  if (!res.ok) throw new Error(`AI service returned status ${res.status}`);
  const data = await res.json();
  const parts = data.candidates?.[0]?.content?.parts || [];
  const text = parts.filter((p) => !p.thought).map((p) => p.text || '').join('');
  return extractJson(text);
}

module.exports = { isConfigured, askJson, extractJson };
