import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';

const safetySettings = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
];

export async function generateWithGemini(
  prompt: string,
  apiKey: string,
  systemInstruction?: string
): Promise<string> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    safetySettings,
    systemInstruction: systemInstruction ? { text: systemInstruction } : undefined
  });

  const result = await model.generateContent(prompt);
  const response = result.response;
  return response.text();
}

export async function generateContentWithSafety(
  prompt: string,
  apiKey: string
): Promise<{ content: string; safe: boolean; reason?: string }> {
  try {
    const content = await generateWithGemini(prompt, apiKey);
    return { content, safe: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (errorMessage.includes('SAFETY') || errorMessage.includes('blocked')) {
      return { content: '', safe: false, reason: 'Content blocked by safety filters' };
    }
    throw error;
  }
}