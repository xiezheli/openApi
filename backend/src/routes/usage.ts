import { Router, Response } from 'express';
import { prisma } from '../index.js';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response) => {
  const isAdmin = req.userRole === 'ADMIN';
  const { startDate, endDate, limit = '50', offset = '0' } = req.query;

  const where: any = {};
  
  if (!isAdmin) {
    where.userId = req.userId;
  }
  
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate as string);
    if (endDate) where.createdAt.lte = new Date(endDate as string);
  }

  const [logs, total] = await Promise.all([
    prisma.usageLog.findMany({
      where,
      include: {
        user: { select: { id: true, email: true, name: true } },
        apiKey: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    }),
    prisma.usageLog.count({ where }),
  ]);

  res.json({ logs, total, limit: parseInt(limit as string), offset: parseInt(offset as string) });
});

router.get('/stats', async (req: AuthRequest, res: Response) => {
  const isAdmin = req.userRole === 'ADMIN';
  const { startDate, endDate } = req.query;

  const where: any = {};
  if (!isAdmin) where.userId = req.userId;
  
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate as string);
    if (endDate) where.createdAt.lte = new Date(endDate as string);
  }

  const [stats, byModel, byDay] = await Promise.all([
    prisma.usageLog.aggregate({
      where,
      _sum: { inputTokens: true, outputTokens: true, cost: true },
      _count: true,
      _avg: { latency: true },
    }),
    prisma.usageLog.groupBy({
      by: ['model'],
      where,
      _sum: { inputTokens: true, outputTokens: true, cost: true },
      _count: true,
      orderBy: { _count: { model: 'desc' } },
      take: 10,
    }),
    prisma.$queryRaw`
      SELECT DATE(createdAt) as date,
             SUM(input_tokens + output_tokens) as total_tokens,
             SUM(cost) as total_cost,
             COUNT(*) as request_count
      FROM UsageLog
      WHERE createdAt >= ${startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)}
      GROUP BY DATE(createdAt)
      ORDER BY date DESC
      LIMIT 30
    `,
  ]);

  res.json({
    summary: {
      totalRequests: stats._count,
      totalInputTokens: stats._sum.inputTokens || 0,
      totalOutputTokens: stats._sum.outputTokens || 0,
      totalCost: stats._sum.cost || 0,
      avgLatency: stats._avg.latency || 0,
    },
    byModel,
    byDay,
  });
});

export default router;
