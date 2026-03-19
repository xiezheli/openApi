import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../index.js';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate);

router.get('/', requireAdmin, async (_req: AuthRequest, res: Response) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      _count: {
        select: { apiKeys: true, usageLogs: true },
      },
    },
  });
  res.json(users);
});

router.get('/me', async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
    },
  });
  res.json(user);
});

router.patch('/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    role: z.enum(['ADMIN', 'USER']).optional(),
    name: z.string().optional(),
  });
  
  const data = schema.parse(req.body);
  
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
    },
  });
  
  res.json(user);
});

router.delete('/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  if (req.params.id === req.userId) {
    throw new AppError('Cannot delete yourself', 400);
  }
  
  await prisma.user.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

export default router;
