import OpenAI from 'openai';

const createAIClient = () => {
  if (!process.env.OPENAI_API_KEY || !process.env.OPENAI_BASE_URL) {
    const error = new Error('OpenRouter AI service is not configured.');
    error.status = 503;
    throw error;
  }

  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL
  });
};

export default createAIClient;
