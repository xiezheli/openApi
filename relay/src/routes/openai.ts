import { Request, Response } from 'express';
import axios, { AxiosError } from 'axios';
import { RelayRequest } from '../middleware/auth.js';
import { ProxyError } from '../middleware/errorHandler.js';

const OPENAI_API = 'https://api.openai.com';

function convertOpenAItoAnthropic(body: any) {
  const messages = body.messages || [];
  let systemPrompt = '';
  const convertedMessages: any[] = [];

  for (const msg of messages) {
    if (msg.role === 'system') {
      systemPrompt = msg.content;
    } else if (msg.role === 'user' || msg.role === 'assistant') {
      convertedMessages.push({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content,
      });
    }
  }

  return {
    model: body.model || 'claude-sonnet-4-5-20250514',
    messages: convertedMessages,
    system: systemPrompt,
    max_tokens: body.max_tokens || 4096,
    stream: body.stream || false,
    temperature: body.temperature,
    top_p: body.top_p,
    stop: body.stop,
  };
}

export const openaiProxy = async (req: RelayRequest, res: Response) => {
  try {
    const body = req.body;
    const stream = body.stream || false;

    const anthropicBody = convertOpenAItoAnthropic(body);

    const response = await axios.post(
      `${OPENAI_API}/v1/chat/completions`,
      {
        ...body,
        model: undefined,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY || ''}`,
        },
        responseType: stream ? 'stream' : 'json',
      }
    );

    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      response.data.on('data', (chunk: Buffer) => {
        res.write(chunk);
      });

      response.data.on('end', () => {
        res.end();
      });

      response.data.on('error', (err: Error) => {
        console.error('Stream error:', err);
        res.end();
      });
    } else {
      res.json(response.data);
    }
  } catch (error) {
    if (error instanceof AxiosError && error.response) {
      return res.status(error.response.status).json(error.response.data);
    }
    throw new ProxyError('Proxy request failed', 500);
  }
};
