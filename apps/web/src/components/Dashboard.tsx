import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';

interface Holding {
  id: string;
  chainId: number;
  tokenAddress: string;
  protocol: string;
  amountUsd: number;
  apy: number;
  timestamp: Date;
}

interface Recommendation {
  id: string;
  fromPool: any;
  toPool: any;
  analysis: any;
  status: string;
  createdAt: Date;
}

export function Dashboard() {
  const { address } = useAccount();
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (address) {
      loadData();
    }
  }, [address]);

  const loadData = async () => {
    try {
      // In production, fetch from API
      // const [holdingsRes, recsRes] = await Promise.all([
      //   fetch('/api/user/holdings'),
      //   fetch('/api/recommendations'),
      // ]);
      
      // Mock data for now
      setHoldings([
        {
          id: '1',
          chainId: 137,
          tokenAddress: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',
          protocol: 'compound-v3',
          amountUsd: 8000,
          apy: 3.2,
          timestamp: new Date(),
        },
        {
          id: '2',
          chainId: 1,
          tokenAddress: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
          protocol: 'aave-v3',
          amountUsd: 2250,
          apy: 4.1,
          timestamp: new Date(),
        },
      ]);
      
      setRecommendations([]);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalValue = holdings.reduce((sum, h) => sum + h.amountUsd, 0);
  const weightedApy = holdings.length > 0 
    ? holdings.reduce((sum, h) => sum + (h.amountUsd / totalValue) * h.apy, 0)
    : 0;

  const chainNames: Record<number, string> = {
    1: 'Ethereum',
    137: 'Polygon',
    42161: 'Arbitrum',
    10: 'Optimism',
    8453: 'Base',
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Value</h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
            ${totalValue.toLocaleString()}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Weighted APY</h3>
          <p className="text-2xl font-bold text-green-600 mt-2">
            {weightedApy.toFixed(2)}%
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Annual Yield</h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
            ${(totalValue * weightedApy / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </p>
        </div>
      </div>

      {/* Holdings Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Your Holdings</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Protocol
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Chain
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Value
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  APY
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {holdings.map((holding) => (
                <tr key={holding.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                    {holding.protocol}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {chainNames[holding.chainId] || holding.chainId}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    ${holding.amountUsd.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">
                    {holding.apy}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Active Recommendations */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Active Recommendations</h2>
        </div>
        <div className="p-6">
          {recommendations.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400 text-center py-8">
              No active recommendations. The agent is monitoring for opportunities!
            </p>
          ) : (
            <div className="space-y-4">
              {recommendations.map((rec) => (
                <div key={rec.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {rec.fromPool.protocol} → {rec.toPool.protocol}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {rec.fromPool.chain} → {rec.toPool.chain}
                      </p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      rec.analysis.recommendation === 'STRONG_YES' 
                        ? 'bg-green-100 text-green-700'
                        : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {rec.analysis.recommendation}
                    </span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700">
                      View Analysis
                    </button>
                    <button className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md text-sm font-medium hover:bg-gray-300 dark:hover:bg-gray-600">
                      Ignore
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
