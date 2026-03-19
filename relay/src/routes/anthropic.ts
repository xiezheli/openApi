import { Request, Response } from 'express';
import axios, { AxiosError } from 'axios';
import { prisma } from '../config/database.js';
import { RelayRequest } from '../middleware/auth.js';
import { ProxyError } from '../middleware/errorHandler.js';

const ANTHROPIC_API = 'https://api.anthropic.com';

const TOKEN_PRICES = {
  'claude-opus-4-5-20250514': { input: 0.000015, output: 0.000075 },
  'claude-sonnet-4-5-20250514': { input: 0.000003, output: 0.000015 },
  'claude-haiku-3-5-20241022': { input: 0.0000008, output: 0.000004 },
};

function calculateCost(model: string, inputTokens: number, outputTokens: number): number {
  const prices = TOKEN_PRICES[model as keyof typeof TOKEN_PRICES] || { input: 0.000003, output: 0.000015 };
  return inputTokens * prices.input + outputTokens * prices.output;
}

async function logUsage(
  apiKeyId: string,
  userId: string,
  model: string,
  inputTokens: number,
  outputTokens: number,
  latency: number,
  status: string,
  error?: string
) {
  try {
    await prisma.usageLog.create({
      data: {
        apiKeyId,
        userId,
        model,
        inputTokens,
        outputTokens,
        cost: calculateCost(model, inputTokens, outputTokens),
        latency,
        status,
        error,
      },
    });

    await prisma.apiKey.update({
      where: { id: apiKeyId },
      data: { usageCount: { increment: 1 } },
    });
  } catch (e) {
    console.error('Failed to log usage:', e);
  }
}

export const anthropicProxy = async (req: RelayRequest, res: Response) => {
  const startTime = Date.now();
  const { apiKeyId, userId } = req;

  try {
    const body = req.body;
    const model = body.model || 'claude-sonnet-4-5-20250514';
    const stream = body.stream || false;

    const apiKeyRecord = await prisma.apiKey.findUnique({
      where: { id: apiKeyId },
      include: { user: true },
    });

    if (!apiKeyRecord?.providerId) {
      const response = await axios.post(
        `${ANTHROPIC_API}/v1/messages`,
        body,
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': process.env.ANTHROPIC_API_KEY || '',
            'anthropic-version': '2023-06-01',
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
    }
  } catch (error) {
    const latency = Date.now() - startTime;
    
    if (error instanceof AxiosError && error.response) {
      logUsage(apiKeyId!, userId!, req.body.model, 0, 0, latency, 'error', error.message);
      return res.status(error.response.status).json(error.response.data);
    }

    logUsage(apiKeyId!, userId!, req.body.model, 0, 0, latency, 'error', 'Unknown error');
    throw new ProxyError('Proxy request failed', 500);
  }
};
