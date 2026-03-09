import { Router } from 'express';
import { prisma, io } from '../index.js';
import { getQuote, executeRoute, getStatus } from '../services/lifi.js';

const router = Router();

const authMiddleware = async (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  const userId = await redis.get(`session:${token}`);
  if (!userId) return res.status(401).json({ error: 'Invalid session' });
  req.userId = userId;
  next();
};

// Get LI.FI quote
router.post('/quote', authMiddleware, async (req: any, res) => {
  const { fromChain, toChain, fromToken, toToken, fromAmount, fromAddress } = req.body;
  
  try {
    const quote = await getQuote({
      fromChain,
      toChain,
      fromToken,
      toToken,
      fromAmount,
      fromAddress,
    });
    
    res.json(quote);
  } catch (error: any) {
    console.error('Quote error:', error);
    res.status(500).json({ error: error.message || 'Failed to get quote' });
  }
});

// Create execution from recommendation
router.post('/', authMiddleware, async (req: any, res) => {
  const { recommendationId, txHash } = req.body;
  
  const execution = await prisma.execution.create({
    data: {
      recommendationId,
      txHash: txHash || null,
      status: 'PENDING',
    },
    include: { recommendation: true },
  });
  
  io.to(`user:${req.userId}`).emit('execution:created', execution);
  
  res.json(execution);
});

// Get execution status
router.get('/:id', authMiddleware, async (req: any, res) => {
  const { id } = req.params;
  
  const execution = await prisma.execution.findUnique({
    where: { id },
    include: { recommendation: true },
  });
  
  if (!execution) return res.status(404).json({ error: 'Execution not found' });
  
  // Poll LI.FI status if pending
  if (execution.status === 'PENDING' && execution.txHash) {
    try {
      const status = await getStatus(execution.txHash);
      
      if (status.status === 'DONE') {
        await prisma.execution.update({
          where: { id },
          data: {
            status: 'SUCCESS',
            completedAt: new Date(),
            actualCosts: status.costs,
          },
        });
        
        await prisma.recommendation.update({
          where: { id: execution.recommendationId },
          data: { executedAt: new Date() },
        });
        
        io.to(`user:${req.userId}`).emit('execution:success', { id, txHash: status.receiving?.txHash });
      } else if (status.status === 'FAILED') {
        await prisma.execution.update({
          where: { id },
          data: {
            status: 'FAILED',
            errorMessage: status.substatus || 'Unknown error',
          },
        });
        
        io.to(`user:${req.userId}`).emit('execution:failed', { id, error: status.substatus });
      }
      
      execution.status = status.status.toLowerCase();
    } catch (error) {
      console.error('Status check error:', error);
    }
  }
  
  res.json(execution);
});

export default router;
