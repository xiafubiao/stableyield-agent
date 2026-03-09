import { prisma, io, redis } from '../index.js';
import { fetchPools, filterStablecoinPools, getBestPoolForToken } from './defillama.js';
import { getQuote, calcRebalanceDecision, parseLifiQuote } from './lifi.js';

// Chain ID mapping
const CHAIN_IDS: Record<string, number> = {
  Ethereum: 1,
  Arbitrum: 42161,
  Optimism: 10,
  Polygon: 137,
  Base: 8453,
  BSC: 56,
  Avalanche: 43114,
};

// Stablecoin addresses (simplified - in production, use full mapping)
const STABLECOIN_ADDRESSES: Record<number, Record<string, string>> = {
  1: { // Ethereum
    USDC: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
    USDT: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    DAI: '0x6B175474E89094C44Da98b954EedeAC495271d0F',
  },
  42161: { // Arbitrum
    USDC: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
    USDT: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
  },
  137: { // Polygon
    USDC: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',
    USDT: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
  },
};

// Monitor interval (5 minutes)
const MONITOR_INTERVAL = 5 * 60 * 1000;

// Start monitoring service
export async function startMonitoring() {
  console.log('🔍 Starting yield monitoring service...');
  
  // Run immediately, then on interval
  await scanOpportunities();
  setInterval(scanOpportunities, MONITOR_INTERVAL);
}

// Scan for yield opportunities
async function scanOpportunities() {
  try {
    console.log('📊 Scanning for yield opportunities...');
    
    // Fetch latest pools
    const allPools = await fetchPools();
    const stablecoinPools = filterStablecoinPools(allPools);
    
    // Get all users
    const users = await prisma.user.findMany({
      include: { strategies: { where: { isActive: true } } },
    });
    
    for (const user of users) {
      await scanUserOpportunities(user, stablecoinPools);
    }
    
    console.log('✅ Opportunity scan complete');
  } catch (error) {
    console.error('Monitoring error:', error);
  }
}

// Scan opportunities for a specific user
async function scanUserOpportunities(user: any, pools: any[]) {
  // Get user's latest holdings
  const holdings = await prisma.holdingsSnapshot.findMany({
    where: { userId: user.id },
    orderBy: { timestamp: 'desc' },
    take: 10,
  });
  
  if (holdings.length === 0) {
    // No holdings yet, skip
    return;
  }
  
  // Group holdings by token
  const holdingsByToken = new Map<string, any[]>();
  for (const holding of holdings) {
    const token = holding.tokenAddress.toLowerCase();
    if (!holdingsByToken.has(token)) {
      holdingsByToken.set(token, []);
    }
    holdingsByToken.get(token)!.push(holding);
  }
  
  // For each holding, find better opportunities
  for (const [token, tokenHoldings] of holdingsByToken) {
    const totalAmount = tokenHoldings.reduce((sum, h) => sum + Number(h.amountUsd), 0);
    
    if (totalAmount < 100) continue; // Skip small amounts
    
    // Find current pool info
    const currentPool = tokenHoldings[0];
    const currentApy = Number(currentPool.apy);
    
    // Find best alternative pool
    const symbol = Object.keys(STABLECOIN_ADDRESSES[1] || {}).find(
      k => STABLECOIN_ADDRESSES[1][k].toLowerCase() === token
    ) || 'USDC';
    
    const bestPool = getBestPoolForToken(pools, symbol);
    
    if (!bestPool || bestPool.project === currentPool.protocol) continue;
    
    const bestApy = bestPool.apy;
    const apyDiff = bestApy - currentApy;
    
    if (apyDiff < 0.5) continue; // Skip if difference < 0.5%
    
    // Get LI.FI quote for cross-chain costs
    const fromChainId = CHAIN_IDS[currentPool.chain] || 1;
    const toChainId = CHAIN_IDS[bestPool.chain] || 1;
    
    if (fromChainId === toChainId) {
      // Same chain, no bridge needed - definitely worth it
      createRecommendation(user, currentPool, bestPool, {
        bridgeFeeUSD: 0,
        gasCostUSD: 5, // Estimate
        slippageLossUSD: 0,
        totalCostUSD: 5,
        tool: 'Direct',
        executionDuration: 60,
      });
    } else {
      // Cross-chain - get quote
      try {
        const fromToken = STABLECOIN_ADDRESSES[fromChainId]?.[symbol];
        const toToken = STABLECOIN_ADDRESSES[toChainId]?.[symbol];
        
        if (!fromToken || !toToken) continue;
        
        // Get quote (using a sample address for estimation)
        const quote = await getQuote({
          fromChain: fromChainId,
          toChain: toChainId,
          fromToken,
          toToken,
          fromAmount: String(BigInt(Math.floor(totalAmount * 1e6))), // USDC 6 decimals
          fromAddress: user.walletAddress,
        });
        
        createRecommendation(user, currentPool, bestPool, quote.costs);
      } catch (error) {
        console.error('Quote error:', error);
      }
    }
  }
}

// Create recommendation
async function createRecommendation(user: any, fromPool: any, toPool: any, costs: any) {
  const principal = 10000; // Sample amount
  const holdDays = 30;
  
  const analysis = calcRebalanceDecision({
    principal,
    apySrc: Number(fromPool.apy) / 100,
    apyDst: Number(toPool.apy) / 100,
    holdDays,
    costs,
  });
  
  if (analysis.recommendation === 'NO') return;
  
  const recommendation = await prisma.recommendation.create({
    data: {
      userId: user.id,
      fromPool: {
        protocol: fromPool.protocol,
        chain: fromPool.chain,
        symbol: fromPool.symbol,
        apy: fromPool.apy,
        amount: principal,
      },
      toPool: {
        protocol: toPool.project,
        chain: toPool.chain,
        symbol: toPool.symbol,
        apy: toPool.apy,
      },
      costs,
      analysis,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 min expiry
    },
  });
  
  // Notify user via socket
  io.to(`user:${user.id}`).emit('recommendation:new', recommendation);
  
  console.log(`📬 Created recommendation for user ${user.id}: ${analysis.recommendation}`);
}
