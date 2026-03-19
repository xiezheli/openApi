import { Router, Response } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { prisma } from '../index.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response) => {
  const isAdmin = req.userRole === 'ADMIN';
  
  const apiKeys = await prisma.apiKey.findMany({
    where: isAdmin ? {} : { userId: req.userId },
    include: {
      user: {
        select: { id: true, email: true, name: true },
      },
      _count: { select: { usageLogs: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const maskedKeys = apiKeys.map((key) => ({
    ...key,
    key: `${key.key.slice(0, 8)}${'*'.repeat(24)}${key.key.slice(-4)}`,
  }));

  res.json(maskedKeys);
});

router.post('/', async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    name: z.string().optional(),
    expiresAt: z.string().datetime().optional(),
  });

  const data = schema.parse(req.body);
  const key = `sk-${crypto.randomBytes(32).toString('hex')}`;

  const apiKey = await prisma.apiKey.create({
    data: {
      key,
      name: data.name,
      userId: req.userId!,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
    },
    include: {
      user: {
        select: { id: true, email: true, name: true },
      },
    },
  });

  res.status(201).json(apiKey);
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  const isAdmin = req.userRole === 'ADMIN';
  
  const apiKey = await prisma.apiKey.findUnique({
    where: { id: req.params.id },
  });

  if (!apiKey) {
    return res.status(404).json({ error: 'API key not found' });
  }

  if (!isAdmin && apiKey.userId !== req.userId) {
    return res.status(403).json({ error: 'Access denied' });
  }

  await prisma.apiKey.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

router.patch('/:id/toggle', async (req: AuthRequest, res: Response) => {
  const isAdmin = req.userRole === 'ADMIN';
  
  const apiKey = await prisma.apiKey.findUnique({
    where: { id: req.params.id },
  });

  if (!apiKey) {
    return res.status(404).json({ error: 'API key not found' });
  }

  if (!isAdmin && apiKey.userId !== req.userId) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const updated = await prisma.apiKey.update({
    where: { id: req.params.id },
    data: { isActive: !apiKey.isActive },
  });

  res.json(updated);
});

export default router;
