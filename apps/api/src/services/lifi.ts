import { getRoutes, executeRoute } from '@lifi/sdk';

interface QuoteParams {
  fromChain: number;
  toChain: number;
  fromToken: string;
  toToken: string;
  fromAmount: string;
  fromAddress: string;
  slippage?: number;
}

interface QuoteCosts {
  bridgeFeeUSD: number;
  gasCostUSD: number;
  slippageLossUSD: number;
  totalCostUSD: number;
  tool: string;
  executionDuration: number;
}

// Get quote from LI.FI
export async function getQuote(params: QuoteParams) {
  const routes = await getRoutes({
    fromChain: params.fromChain,
    toChain: params.toChain,
    fromToken: params.fromToken,
    toToken: params.toToken,
    fromAmount: params.fromAmount,
    fromAddress: params.fromAddress,
    slippage: params.slippage || 0.005, // 0.5% default
    order: 'RECOMMENDED',
  });

  if (!routes.routes || routes.routes.length === 0) {
    throw new Error('No routes available');
  }

  const route = routes.routes[0];
  const estimate = route.estimate;

  const costs = parseLifiQuote(estimate);

  return {
    route,
    costs,
    estimate,
  };
}

// Parse LI.FI quote costs
function parseLifiQuote(estimate: any): QuoteCosts {
  const gasCostUSD = estimate.gasCosts?.reduce(
    (sum: number, g: any) => sum + parseFloat(g.amountUSD || 0),
    0
  ) || 0;

  const bridgeFeeUSD = estimate.feeCosts?.reduce(
    (sum: number, f: any) => sum + parseFloat(f.amountUSD || 0),
    0
  ) || 0;

  const fromUSD = parseFloat(estimate.fromAmountUSD || 0);
  const toUSD = parseFloat(estimate.toAmountUSD || 0);
  
  // Slippage = total value loss - known fees
  const slippageLossUSD = Math.max(0, fromUSD - toUSD - bridgeFeeUSD - gasCostUSD);

  return {
    bridgeFeeUSD,
    gasCostUSD,
    slippageLossUSD,
    totalCostUSD: bridgeFeeUSD + gasCostUSD + slippageLossUSD,
    tool: estimate.toolDetails?.name || 'Unknown',
    executionDuration: estimate.executionDuration || 0,
  };
}

// Execute route (requires user signature)
export async function executeRouteWithSigner(route: any, signer: any) {
  return executeRoute({ route, signer });
}

// Get transaction status
export async function getStatus(txHash: string, bridge?: string, fromChain?: number, toChain?: number) {
  const url = new URL('https://li.quest/v1/status');
  url.searchParams.set('txHash', txHash);
  if (bridge) url.searchParams.set('bridge', bridge);
  if (fromChain) url.searchParams.set('fromChain', String(fromChain));
  if (toChain) url.searchParams.set('toChain', String(toChain));

  const res = await fetch(url.toString());
  return res.json();
}

// Calculate rebalance decision
export function calcRebalanceDecision(params: {
  principal: number;
  apySrc: number;
  apyDst: number;
  holdDays: number;
  costs: QuoteCosts;
}) {
  const { principal, apySrc, apyDst, holdDays, costs } = params;
  const C = costs.totalCostUSD;

  const incomeSrc = principal * apySrc * (holdDays / 365);
  const incomeDst = (principal - C) * apyDst * (holdDays / 365);
  const netGain = incomeDst - incomeSrc - C;

  const dailyDiff = principal * (apyDst - apySrc) / 365;
  const breakevenDays = dailyDiff > 0 ? C / dailyDiff : Infinity;

  let recommendation: 'STRONG_YES' | 'YES' | 'NO' | 'MARGINAL';
  if (netGain > 0 && breakevenDays < holdDays * 0.3) recommendation = 'STRONG_YES';
  else if (netGain > 0 && breakevenDays < holdDays) recommendation = 'YES';
  else if (apyDst - apySrc < 0.005) recommendation = 'MARGINAL';
  else recommendation = 'NO';

  return {
    netGain,
    breakevenDays,
    incomeSrc,
    incomeDst,
    recommendation,
    dailyDiff,
  };
}
