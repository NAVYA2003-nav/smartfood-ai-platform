// Shared Gemini SDK helper — used by chatController (conversational replies)
// and aiController (strategic insights). Centralizes client construction,
// safety settings, and error handling so every caller gets the same
// "return null on any failure" contract and can fall back to its own
// rule-based logic without special-casing Gemini errors.

const { GoogleGenerativeAI } = require('@google/generative-ai');

const SAFETY_SETTINGS = [
  { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
  { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
];

let client = null;

const getClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!client) client = new GoogleGenerativeAI(apiKey);
  return client;
};

/**
 * @param {object} opts
 * @param {Array<{role: 'user'|'model', parts: Array<{text: string}>}>} opts.contents
 * @param {string} [opts.systemInstruction]
 * @param {object} [opts.generationConfig]
 * @param {string} [opts.model]
 * @returns {Promise<string|null>} the generated text, or null if Gemini is
 *   unavailable / unconfigured / errors out (caller should fall back).
 */
async function generateText({ contents, systemInstruction, generationConfig, model = 'gemini-2.5-flash' }) {
  const genAI = getClient();
  if (!genAI) return null;

  try {
    const genModel = genAI.getGenerativeModel({
      model,
      systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined,
      safetySettings: SAFETY_SETTINGS,
      // gemini-2.5-flash spends part of maxOutputTokens on internal "thinking"
      // tokens before producing visible text — without disabling it, replies
      // routinely got cut off mid-sentence. thinkingBudget: 0 puts the full
      // token budget toward the actual response.
      generationConfig: { maxOutputTokens: 400, temperature: 0.65, topP: 0.9, thinkingConfig: { thinkingBudget: 0 }, ...generationConfig },
    });

    const result = await genModel.generateContent({ contents });
    const text = result?.response?.text();
    return text?.trim() || null;
  } catch {
    return null;
  }
}

module.exports = { generateText };
