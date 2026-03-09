import { http, createConfig } from 'wagmi';
import { mainnet, arbitrum, optimism, polygon, base } from 'wagmi/chains';
import { metaMask, walletConnect } from 'wagmi/connectors';

export const config = createConfig({
  chains: [mainnet, arbitrum, optimism, polygon, base],
  connectors: [
    metaMask(),
    walletConnect({ projectId: import.meta.env.VITE_WALLET_CONNECT_PROJECT_ID || 'default' }),
  ],
  transports: {
    [mainnet.id]: http(),
    [arbitrum.id]: http(),
    [optimism.id]: http(),
    [polygon.id]: http(),
    [base.id]: http(),
  },
});
