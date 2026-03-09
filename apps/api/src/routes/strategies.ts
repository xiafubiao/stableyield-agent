import { Router } from 'express';
import { prisma } from '../index.js';

const router = Router();

const authMiddleware = async (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  const userId = await redis.get(`session:${token}`);
  if (!userId) return res.status(401).json({ error: 'Invalid session' });
  req.userId = userId;
  next();
};

// Get user strategies
router.get('/', authMiddleware, async (req: any, res) => {
  const strategies = await prisma.strategy.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: 'desc' },
  });
  
  res.json(strategies);
});

// Create strategy
router.post('/', authMiddleware, async (req: any, res) => {
  const { name, conditions, action, autoApproveLimit } = req.body;
  
  const strategy = await prisma.strategy.create({
    data: {
      userId: req.userId,
      name,
      conditions,
      action,
      autoApproveLimit: autoApproveLimit ? String(autoApproveLimit) : null,
    },
  });
  
  res.json(strategy);
});

// Update strategy
router.put('/:id', authMiddleware, async (req: any, res) => {
  const { id } = req.params;
  const { name, conditions, action, autoApproveLimit, isActive } = req.body;
  
  const strategy = await prisma.strategy.update({
    where: { id, userId: req.userId },
    data: {
      name,
      conditions,
      action,
      autoApproveLimit: autoApproveLimit ? String(autoApproveLimit) : undefined,
      isActive,
    },
  });
  
  res.json(strategy);
});

// Delete strategy
router.delete('/:id', authMiddleware, async (req: any, res) => {
  const { id } = req.params;
  
  await prisma.strategy.delete({
    where: { id, userId: req.userId },
  });
  
  res.json({ success: true });
});

export default router;
