export async function generateWithOpenRouter(
  prompt: string,
  apiKey: string,
  model: string = 'meta-llama/llama-3-70b-instruct'
): Promise<string> {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://unified.marketing',
      'X-Title': 'Unified Marketing Platform'
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: 'You are an elite marketing AI assistant.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.8
    })
  });

  if (!response.ok) {
    throw new Error(`OpenRouter API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}