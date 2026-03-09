import { useState, useEffect, useRef } from 'react';
import { useAccount } from 'wagmi';
import { io, Socket } from 'socket.io-client';

interface Message {
  id: string;
  role: 'user' | 'agent';
  content: string;
  timestamp: Date;
  action?: {
    type: 'view_analysis' | 'execute' | 'ignore';
    label: string;
  };
}

interface Recommendation {
  id: string;
  fromPool: any;
  toPool: any;
  costs: any;
  analysis: any;
}

export function Chat() {
  const { address } = useAccount();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (address) {
      // Connect to WebSocket
      const newSocket = io('http://localhost:3001');
      newSocket.on('connect', () => {
        newSocket.emit('join-user', address);
      });
      
      newSocket.on('recommendation:new', (rec: Recommendation) => {
        addAgentMessage(formatRecommendation(rec));
      });
      
      setSocket(newSocket);
      
      // Welcome message
      addAgentMessage(
        "Hi! I'm your StableYield Agent. I monitor yield opportunities 24/7 and will notify you when I find profitable rebalancing opportunities.\n\nTry asking:\n• \"How's my current yield?\"\n• \"Show me opportunities\"\n• \"What's the best APY for USDC?\""
      );
      
      return () => {
        newSocket.close();
      };
    }
  }, [address]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const addAgentMessage = (content: string) => {
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      role: 'agent',
      content,
      timestamp: new Date(),
    }]);
  };

  const addUserMessage = (content: string) => {
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date(),
    }]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    addUserMessage(input);
    setInput('');
    setIsLoading(true);

    try {
      // In production, send to backend API
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: input, address }),
      });
      
      const data = await response.json();
      addAgentMessage(data.response || "I'm processing your request...");
    } catch (error) {
      addAgentMessage("Sorry, I encountered an error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const formatRecommendation = (rec: Recommendation) => {
    const { fromPool, toPool, costs, analysis } = rec;
    return `📊 **Yield Opportunity Detected!**

**Current:**
${fromPool.protocol} / ${fromPool.chain}
APY: ${fromPool.apy}%

**Target:**
${toPool.protocol} / ${toPool.chain}  
APY: ${toPool.apy}%

**Costs:**
• Bridge Fee: $${costs.bridgeFeeUSD?.toFixed(2)}
• Gas: $${costs.gasCostUSD?.toFixed(2)}
• Slippage: $${costs.slippageLossUSD?.toFixed(2)}
• Total: $${costs.totalCostUSD?.toFixed(2)}

**Analysis:**
📅 Breakeven: ${analysis.breakevenDays?.toFixed(1)} days
📈 30-day Net Gain: $${analysis.netGain?.toFixed(2)}
✅ Recommendation: ${analysis.recommendation}

Would you like to execute this rebalance?`;
  };

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)] bg-white dark:bg-gray-800 rounded-lg shadow-lg">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-lg px-4 py-3 ${
                message.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
              }`}
            >
              <p className="whitespace-pre-wrap">{message.content}</p>
              <span className="text-xs opacity-60 mt-2 block">
                {message.timestamp.toLocaleTimeString()}
              </span>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-3">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100" />
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200" />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="border-t border-gray-200 dark:border-gray-700 p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask me about your yields..."
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
