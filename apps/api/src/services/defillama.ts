import { redis } from '../index.js';

interface Pool {
  chain: string;
  project: string;
  symbol: string;
  tvlUsd: number;
  apy: number;
  apyBase: number;
  apyReward: number;
  apyMean30d: number;
  apyPct7D: number;
  ilRisk: boolean;
  url: string;
}

const DEFI_LLAMA_URL = 'https://yields.llama.fi/pools';
const CACHE_KEY = 'defillama:pools';
const CACHE_TTL = 300; // 5 minutes

// Fetch all pools from DeFiLlama
export async function fetchPools(): Promise<Pool[]> {
  const cached = await redis.get(CACHE_KEY);
  if (cached) {
    return JSON.parse(cached);
  }

  const res = await fetch(DEFI_LLAMA_URL);
  const data = await res.json();
  
  const pools = data.data || [];
  
  // Cache for 5 minutes
  await redis.set(CACHE_KEY, JSON.stringify(pools), 'EX', CACHE_TTL);
  
  return pools;
}

// Filter pools for stablecoins
export function filterStablecoinPools(pools: Pool[]): Pool[] {
  const stablecoins = ['USDC', 'USDT', 'DAI', 'FRAX', 'crvUSD'];
  
  return pools.filter(p =>
    stablecoins.some(s => p.symbol.toUpperCase().includes(s)) &&
    p.ilRisk === false && // Exclude LP pools
    p.tvlUsd >= 1_000_000 && // Min $1M TVL
    p.apy > 0
  );
}

// Get pools by chain
export function getPoolsByChain(pools: Pool[], chain: string): Pool[] {
  return pools.filter(p => p.chain.toLowerCase() === chain.toLowerCase());
}

// Get pools by protocol
export function getPoolsByProtocol(pools: Pool[], protocol: string): Pool[] {
  return pools.filter(p => p.project.toLowerCase() === protocol.toLowerCase());
}

// Get best pool for a token
export function getBestPoolForToken(pools: Pool[], symbol: string): Pool | null {
  const filtered = pools.filter(p => 
    p.symbol.toUpperCase().includes(symbol.toUpperCase())
  );
  
  if (filtered.length === 0) return null;
  
  return filtered.reduce((best, current) => 
    current.apy > best.apy ? current : best
  );
}

// Get APY history (simplified - in production, store historical data)
export function getApyHistory(pool: Pool): { date: string; apy: number }[] {
  // This would normally query historical data from DB
  // For now, return mock data based on current APY and 30d mean
  const now = new Date();
  const history = [];
  
  for (let i = 30; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    
    // Simulate APY fluctuation around the 30d mean
    const variance = (Math.random() - 0.5) * pool.apyPct7D;
    const apy = pool.apyMean30d + variance;
    
    history.push({
      date: date.toISOString().split('T')[0],
      apy: Math.max(0, apy),
    });
  }
  
  return history;
}
