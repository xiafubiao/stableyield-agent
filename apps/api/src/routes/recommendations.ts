import { Router } from 'express';
import { prisma, io } from '../index.js';

const router = Router();

const authMiddleware = async (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  const userId = await redis.get(`session:${token}`);
  if (!userId) return res.status(401).json({ error: 'Invalid session' });
  req.userId = userId;
  next();
};

// Get active recommendations
router.get('/', authMiddleware, async (req: any, res) => {
  const recommendations = await prisma.recommendation.findMany({
    where: {
      userId: req.userId,
      status: 'PENDING',
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  
  res.json(recommendations);
});

// Get recommendation history
router.get('/history', authMiddleware, async (req: any, res) => {
  const recommendations = await prisma.recommendation.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { execution: true },
  });
  
  res.json(recommendations);
});

// Accept recommendation
router.post('/:id/accept', authMiddleware, async (req: any, res) => {
  const { id } = req.params;
  
  const recommendation = await prisma.recommendation.update({
    where: { id, userId: req.userId },
    data: { status: 'ACCEPTED' },
  });
  
  // Notify via socket
  io.to(`user:${req.userId}`).emit('recommendation:accepted', recommendation);
  
  res.json(recommendation);
});

// Reject recommendation
router.post('/:id/reject', authMiddleware, async (req: any, res) => {
  const { id } = req.params;
  
  const recommendation = await prisma.recommendation.update({
    where: { id, userId: req.userId },
    data: { status: 'REJECTED' },
  });
  
  io.to(`user:${req.userId}`).emit('recommendation:rejected', recommendation);
  
  res.json(recommendation);
});

export default router;
