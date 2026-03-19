import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { PrismaClient } from '@prisma/client';
import { anthropicProxy } from './routes/anthropic.js';
import { openaiProxy } from './routes/openai.js';
import { validateApiKey } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import { config } from './config/index.js';

export const prisma = new PrismaClient();

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/health', (_, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/v1/messages', validateApiKey, anthropicProxy);
app.use('/v1/messages/streaming', validateApiKey, anthropicProxy);
app.use('/v1/messages/count_tokens', validateApiKey, anthropicProxy);
app.use('/v1/chat/completions', validateApiKey, openaiProxy);
app.use('/v1/completions', validateApiKey, openaiProxy);
app.use('/v1/models', (_, res) => {
  res.json({
    object: 'list',
    data: [
      { id: 'claude-sonnet-4-5-20250514', object: 'model', owned_by: 'anthropic' },
      { id: 'claude-opus-4-5-20250514', object: 'model', owned_by: 'anthropic' },
      { id: 'claude-haiku-3-5-20241022', object: 'model', owned_by: 'anthropic' },
    ],
  });
});

app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`Relay proxy running on port ${config.port}`);
});
