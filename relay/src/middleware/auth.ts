import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database.js';

export interface RelayRequest extends Request {
  apiKeyId?: string;
  userId?: string;
}

export const validateApiKey = async (
  req: RelayRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const apiKey = req.headers['x-api-key'] || req.headers['authorization']?.replace('Bearer ', '');
    
    if (!apiKey) {
      return res.status(401).json({ error: 'API key required' });
    }

    const key = await prisma.apiKey.findUnique({
      where: { key: apiKey as string },
      include: { user: true },
    });

    if (!key) {
      return res.status(401).json({ error: 'Invalid API key' });
    }

    if (!key.isActive) {
      return res.status(403).json({ error: 'API key is disabled' });
    }

    if (key.expiresAt && new Date(key.expiresAt) < new Date()) {
      return res.status(403).json({ error: 'API key has expired' });
    }

    req.apiKeyId = key.id;
    req.userId = key.userId;
    next();
  } catch (error) {
    console.error('Auth error:', error);
    return res.status(500).json({ error: 'Authentication failed' });
  }
};
