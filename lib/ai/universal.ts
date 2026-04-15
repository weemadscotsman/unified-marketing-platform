import { AIProvider, BusinessProfile, Campaign, SocialPost, PostStatus, Platform, Message, SafetyRating } from '../types';

const fetchModelResponse = async (
  prompt: string,
  profile: BusinessProfile,
  schema?: unknown
): Promise<string> => {
  const provider = profile.activeModelProvider;
  const keys = profile.integrations;

  let endpoint = '';
  let key = '';
  let model = '';

  switch (provider) {
    case AIProvider.OpenAI:
      endpoint = 'https://api.openai.com/v1/chat/completions';
      key = keys.openAiApiKey || process.env.OPENAI_API_KEY || '';
      model = 'gpt-4o-mini';
      break;
    case AIProvider.DeepSeek:
      endpoint = 'https://api.deepseek.com/v1/chat/completions';
      key = keys.deepSeekApiKey || process.env.DEEPSEEK_API_KEY || '';
      model = 'deepseek-chat';
      break;
    case AIProvider.Kimi:
      endpoint = 'https://api.moonshot.cn/v1/chat/completions';
      key = keys.kimiApiKey || process.env.KIMI_API_KEY || '';
      model = 'moonshot-v1-8k';
      break;
    case AIProvider.OpenRouter:
      endpoint = 'https://openrouter.ai/api/v1/chat/completions';
      key = keys.openRouterApiKey || process.env.OPENROUTER_API_KEY || '';
      model = 'meta-llama/llama-3-70b-instruct';
      break;
    case AIProvider.Gemini:
    default:
      endpoint = `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`;
      key = keys.geminiApiKey || process.env.GEMINI_API_KEY || '';
      model = 'gemini-1.5-flash';
  }

  if (!key) {
    throw new Error(`Critical: API Key for ${provider} is missing. Add it in Settings.`);
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://unified.marketing',
        'X-Title': 'Unified Marketing Platform'
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: 'You are an elite, high-volume marketing AI designed to create compelling content and strategies.' },
          { role: 'user', content: prompt }
        ],
        response_format: schema ? { type: 'json_object' } : undefined,
        temperature: 0.8
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`API Error (${provider}):`, errorText);
      throw new Error(`API request failed: ${response.status}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || '';
  } catch (error) {
    console.error(`[AI Service Failure] Provider: ${provider}`, error);
    throw error;
  }
};

const evaluateContentSafety = async (content: string): Promise<SafetyRating> => {
  const lowerContent = content.toLowerCase();
  const flaggedTerms = ['scam', 'fake', 'hack', 'illegal', 'prohibited'];
  const hasFlaggedTerm = flaggedTerms.some(term => lowerContent.includes(term));

  return {
    safe: !hasFlaggedTerm,
    score: hasFlaggedTerm ? 40 : 95,
    reason: hasFlaggedTerm ? 'Contains potentially problematic terms' : 'Content passes safety check'
  };
};

export const UniversalAIService = {
  generateText: async (prompt: string, profile: BusinessProfile): Promise<string> => {
    return await fetchModelResponse(prompt, profile);
  },

  generatePosts: async (campaign: Campaign, profile: BusinessProfile, count: number = 3): Promise<SocialPost[]> => {
    const isStolenFormat = campaign.goal.includes('Format Copied') || campaign.goal.includes('competitor');

    let prompt = `
      Generate ${count} high-quality social media posts for ${profile.name}.
      Campaign Goal: ${campaign.goal}
      Tone: ${campaign.tone}
      Platforms: ${campaign.platforms.join(', ')}
      Target Audience: ${profile.targetAudience}
    `;

    if (isStolenFormat) {
      prompt += `
      CRITICAL PROTOCOL:
      Extract the underlying psychological hook and format.
      Strip competitor product, inject ours (${profile.name}).
      Make it feel like a high-dopamine, organic short-form piece.
      `;
    }

    prompt += ` Output ONLY a JSON array of objects: { "content": string, "platform": string, "engagementPrediction": number }.`;

    try {
      const resultText = await fetchModelResponse(prompt, profile, true);
      const rawPosts = JSON.parse(resultText || '[]');

      return await Promise.all(rawPosts.map(async (post: unknown, index: number) => {
        const postObj = post as { content: string; platform: string; engagementPrediction: number };
        const safety = await evaluateContentSafety(postObj.content);
        const finalPrediction = isStolenFormat ? Math.min(99, postObj.engagementPrediction + 15) : postObj.engagementPrediction;

        return {
          id: `gen-${Date.now()}-${index}`,
          campaignId: campaign.id,
          content: postObj.content,
          platform: (postObj.platform || campaign.platforms[0]) as Platform,
          status: safety.safe ? PostStatus.Draft : PostStatus.Flagged,
          engagementPrediction: finalPrediction,
          imageUrl: `https://picsum.photos/800/600?random=${Math.random()}`,
          safetyRating: safety,
          attribution: { clicks: 0, revenue: 0 },
          createdAt: new Date().toISOString()
        } satisfies SocialPost;
      }));
    } catch (e) {
      console.error('Failed to generate posts:', e);
      return [];
    }
  },

  generateReply: async (message: Message, profile: BusinessProfile): Promise<string> => {
    const prompt = `Reply to this message from ${message.sender} on ${message.platform}: "${message.content}". Brand: ${profile.name}. Tone: ${profile.tone}. Keep it short and drive to sale.`;
    return await fetchModelResponse(prompt, profile);
  },

  analyzeTrends: async (profile: BusinessProfile): Promise<string[]> => {
    const prompt = `Identify 3 viral marketing hooks for a business in the ${profile.industry} industry. Output ONLY a JSON list of strings.`;
    const result = await fetchModelResponse(prompt, profile, true);
    try {
      return JSON.parse(result || '[]');
    } catch {
       return ['A Day in the Life', 'The Secret Nobody Tells You', 'Why I Stopped Using [Competitor]'];
    }
  },

  evaluateSafety: evaluateContentSafety
};