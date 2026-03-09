import { Router } from 'express';
import { prisma } from '../index.js';

const router = Router();

// Middleware to verify session (simplified)
const authMiddleware = async (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  
  const userId = await redis.get(`session:${token}`);
  if (!userId) return res.status(401).json({ error: 'Invalid session' });
  
  req.userId = userId;
  next();
};

// Get user profile
router.get('/profile', authMiddleware, async (req: any, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    include: {
      strategies: { where: { isActive: true } },
    },
  });
  
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  res.json(user);
});

// Update user profile
router.put('/profile', authMiddleware, async (req: any, res) => {
  const { riskProfile, notificationPrefs } = req.body;
  
  const user = await prisma.user.update({
    where: { id: req.userId },
    data: {
      riskProfile: riskProfile || undefined,
      notificationPrefs: notificationPrefs || undefined,
    },
  });
  
  res.json(user);
});

// Get user holdings (latest snapshot)
router.get('/holdings', authMiddleware, async (req: any, res) => {
  const holdings = await prisma.holdingsSnapshot.findMany({
    where: { userId: req.userId },
    orderBy: { timestamp: 'desc' },
    take: 100,
  });
  
  res.json(holdings);
});

export default router;
