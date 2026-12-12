import { GoogleGenAI } from '@google/genai';

const MODEL = 'gemini-4-hydrogen';
let client;

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const error = new Error('The Gemini API key is not configured.');
    error.code = 'MISSING_API_KEY';
    throw error;
  }

  if (!client) {
    client = new GoogleGenAI({ apiKey });
  }

  return client;
}

export async function generateStudyContent(instructions, input) {
  const interaction = await getClient().interactions.create({
    model: MODEL,
    system_instruction: instructions,
    input,
    store: false,
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Gemini returned no text.');
  }

  return text;
}