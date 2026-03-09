# StableYield Agent 🚀

> **Your 24/7 stablecoin yield butler—auto-monitoring, smart recommendations, one-click execution.**

StableYield Agent is an AI-driven cross-chain yield optimization agent for stablecoin holders. It continuously monitors yield opportunities across multiple chains and protocols, calculates net returns after factoring in cross-chain fees, and proactively recommends (or auto-executes) profitable rebalancing strategies.

## Features

- 🕵️ **24/7 Monitoring** - Continuous scanning of 3,700+ pools across 7+ chains
- 💡 **Smart Recommendations** - Net yield calculation including bridge fees, gas, and slippage
- 💬 **Chat Interface** - Natural language interaction with your yield optimizer
- 📊 **Dashboard** - Visual overview of holdings, APYs, and opportunities
- ⚡ **One-Click Execution** - LI.FI integration for seamless cross-chain rebalancing
- 🔔 **Push Notifications** - Telegram/Discord alerts for time-sensitive opportunities
- 🤖 **Auto-Execute Strategies** - Set conditions for automatic rebalancing

## Tech Stack

### Frontend
- React 18 + TypeScript
- Vite 5
- wagmi v2 + RainbowKit (Web3)
- Tailwind CSS + shadcn/ui
- Socket.IO (real-time)

### Backend
- Node.js 20 + Express
- TypeScript
- Prisma ORM
- PostgreSQL
- Redis + BullMQ
- Socket.IO
- LI.FI SDK
- DeFiLlama API

## Quick Start

### Prerequisites
- Node.js >= 20
- pnpm >= 9
- PostgreSQL
- Redis

### Installation

```bash
# Clone and install
cd stableyield-agent
pnpm install

# Copy environment file
cp .env.example .env

# Edit .env with your credentials
# - DATABASE_URL (PostgreSQL connection)
# - REDIS_URL (Redis connection)
# - LIFI_API_KEY (optional, from li.quest)
# - VITE_WALLET_CONNECT_PROJECT_ID (from walletconnect.com)

# Generate Prisma client
pnpm db:generate

# Run migrations
pnpm db:migrate

# Start development servers
pnpm dev
```

This will start:
- Backend API on http://localhost:3001
- Frontend on http://localhost:5173

## Project Structure

```
stableyield-agent/
├── apps/
│   ├── web/              # React frontend
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── config/
│   │   │   ├── App.tsx
│   │   │   └── main.tsx
│   │   └── package.json
│   └── api/              # Express backend
│       ├── src/
│       │   ├── routes/
│       │   ├── services/
│       │   └── index.ts
│       └── package.json
├── packages/
│   ├── contracts/        # ABI definitions
│   └── shared/           # Shared types/utils
├── prisma/
│   └── schema.prisma     # Database schema
├── docker/               # Docker configs
└── docs/                 # Documentation
```

## API Endpoints

### Authentication
- `POST /api/auth/nonce` - Request signing nonce
- `POST /api/auth/verify` - Verify signature and login

### User
- `GET /api/user/profile` - Get user profile
- `PUT /api/user/profile` - Update profile
- `GET /api/user/holdings` - Get holdings history

### Recommendations
- `GET /api/recommendations` - Get active recommendations
- `GET /api/recommendations/history` - Get history
- `POST /api/recommendations/:id/accept` - Accept recommendation
- `POST /api/recommendations/:id/reject` - Reject recommendation

### Strategies
- `GET /api/strategies` - Get user strategies
- `POST /api/strategies` - Create strategy
- `PUT /api/strategies/:id` - Update strategy
- `DELETE /api/strategies/:id` - Delete strategy

### Executions
- `POST /api/executions` - Create execution
- `GET /api/executions/:id` - Get execution status
- `POST /api/executions/quote` - Get LI.FI quote

## Core Algorithms

### Net Yield Calculation

```typescript
// T-day return for current position
Income_src = P × APY_src × (T / 365)

// T-day return after rebalancing (principal reduced by friction costs)
Income_dst = (P - C_total) × APY_dst × (T / 365)

// Net gain (positive = worth rebalancing)
Net_gain = Income_dst - Income_src - C_total

// Breakeven days
Breakeven_days = C_total / (P × (APY_dst - APY_src) / 365)
```

### Decision Rules

| Condition | Recommendation | Color |
|-----------|---------------|-------|
| Breakeven < T×0.3 AND Net_gain > 0 | ✅ STRONG_YES | Green |
| Breakeven < T AND Net_gain > 0 | 🟡 YES | Yellow |
| Net_gain < 0 OR Breakeven > T | ❌ NO | Red |
| APY_diff < 0.5% | ⚠️ MARGINAL | Orange |

## Monitoring Service

The backend runs a continuous monitoring service that:

1. Fetches latest yield data from DeFiLlama every 5 minutes
2. Scans user holdings for optimization opportunities
3. Calculates net returns using LI.FI quotes
4. Creates recommendations for profitable opportunities
5. Pushes notifications via WebSocket

## Security

- **Non-custodial**: Private keys never leave user's wallet
- **Signature-based auth**: SIWE (Sign-In with Ethereum)
- **Pre-approval limits**: Auto-execute only within user-set limits
- **Quote expiry**: Force refresh after 30 seconds
- **Audit logs**: All executions logged and traceable

## Development

```bash
# Run tests
pnpm test

# Build for production
pnpm build

# Start production server
pnpm start

# Database commands
pnpm db:generate   # Generate Prisma client
pnpm db:migrate    # Run migrations
pnpm db:seed       # Seed database
```

## Deployment

### Docker (Coming Soon)

```bash
docker-compose up -d
```

### Environment Variables

See `.env.example` for all required variables.

## Roadmap

### Phase 1 - MVP ✅
- [x] Project scaffold
- [x] Wallet connection
- [x] DeFiLlama integration
- [x] LI.FI quote integration
- [x] Chat interface
- [x] Dashboard
- [ ] Monitoring service
- [ ] WebSocket notifications

### Phase 2 - Enhancement
- [ ] Strategy management
- [ ] Auto-execute
- [ ] Telegram/Discord bots
- [ ] APY history charts
- [ ] Multi-route comparison

### Phase 3 - Advanced
- [ ] Batch rebalancing
- [ ] Safe multi-sig support
- [ ] Mobile PWA
- [ ] Analytics dashboard

## License

MIT

## Contributing

Contributions welcome! Please read our contributing guidelines first.

---

**Built with ❤️ by the StableYield Team**
