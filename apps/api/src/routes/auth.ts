import { Router } from 'express';
import { verifyMessage } from 'viem';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// Request nonce for signing
router.post('/nonce', async (req, res) => {
  const { walletAddress } = req.body;
  
  if (!walletAddress) {
    return res.status(400).json({ error: 'walletAddress required' });
  }

  const nonce = Math.random().toString(36).substring(2, 15);
  await redis.set(`nonce:${walletAddress.toLowerCase()}`, nonce, 'EX', 300); // 5 min expiry

  res.json({ nonce, message: `Sign this message to authenticate with StableYield Agent.\n\nNonce: ${nonce}` });
});

// Verify signature and login
router.post('/verify', async (req, res) => {
  const { walletAddress, signature, message } = req.body;

  try {
    // Verify the signature
    const recoveredAddress = await verifyMessage({
      message,
      signature: signature as `0x${string}`,
    });

    if (recoveredAddress.toLowerCase() !== walletAddress.toLowerCase()) {
      return res.status(401).json({ error: 'Invalid signature' });
    }

    // Get or create user
    let user = await prisma.user.findUnique({
      where: { walletAddress: walletAddress.toLowerCase() },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          walletAddress: walletAddress.toLowerCase(),
          riskProfile: 'moderate',
          notificationPrefs: {},
        },
      });
    }

    // Generate session token (in production, use JWT)
    const sessionToken = Buffer.from(`${user.id}:${Date.now()}`).toString('base64');
    await redis.set(`session:${sessionToken}`, user.id, 'EX', 86400 * 7); // 7 days

    res.json({
      user: {
        id: user.id,
        walletAddress: user.walletAddress,
        riskProfile: user.riskProfile,
      },
      sessionToken,
    });
  } catch (error) {
    console.error('Auth error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

export default router;
