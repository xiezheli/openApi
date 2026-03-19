import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../index.js';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.use(requireAdmin);

router.get('/', async (_req: AuthRequest, res: Response) => {
  const providers = await prisma.provider.findMany({
    include: {
      models: true,
    },
    orderBy: { priority: 'desc' },
  });
  res.json(providers);
});

router.post('/', async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    name: z.string(),
    type: z.enum(['ANTHROPIC', 'OPENAI', 'OPENROUTER', 'ZHIPU', 'CUSTOM']),
    baseUrl: z.string().url(),
    apiKey: z.string().optional(),
    priority: z.number().optional(),
    config: z.record(z.any()).optional(),
  });

  const data = schema.parse(req.body);

  const provider = await prisma.provider.create({
    data: {
      ...data,
      models: {
        create: data.config?.defaultModels?.map((name: string) => ({ name })) || [],
      },
    },
    include: { models: true },
  });

  res.status(201).json(provider);
});

router.patch('/:id', async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    name: z.string().optional(),
    baseUrl: z.string().url().optional(),
    apiKey: z.string().optional(),
    isActive: z.boolean().optional(),
    priority: z.number().optional(),
    config: z.record(z.any()).optional(),
  });

  const data = schema.parse(req.body);

  const provider = await prisma.provider.update({
    where: { id: req.params.id },
    data,
    include: { models: true },
  });

  res.json(provider);
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  await prisma.provider.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

router.post('/:id/models', async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    name: z.string(),
  });

  const data = schema.parse(req.body);

  const model = await prisma.model.create({
    data: {
      name: data.name,
      providerId: req.params.id,
    },
  });

  res.status(201).json(model);
});

router.delete('/:id/models/:modelId', async (req: AuthRequest, res: Response) => {
  await prisma.model.delete({ where: { id: req.params.modelId } });
  res.status(204).send();
});

export default router;
