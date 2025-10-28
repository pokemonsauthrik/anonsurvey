import { ethers } from 'ethers';
import { CURRENT_NETWORK, CONTRACT_ADDRESS, PRIVACY_VOTING_ABI } from '../config/fhevmConfig';

let provider: ethers.BrowserProvider | null = null;
let signer: ethers.Signer | null = null;

export async function connectWallet(): Promise<string> {
  if (!window.ethereum) {
    throw new Error('❌ MetaMask 未安装，请先安装 MetaMask 钱包');
  }

  try {
    const accounts = await window.ethereum.request({
      method: 'eth_requestAccounts'
    });

    provider = new ethers.BrowserProvider(window.ethereum);
    signer = await provider.getSigner();

    // 切换到 Sepolia 网络
    await switchToSepolia();
    return accounts[0];
  } catch (error: any) {
    throw new Error(`❌ 连接钱包失败: ${error.message}`);
  }
}

export async function switchToSepolia(): Promise<void> {
  if (!window.ethereum) {
    throw new Error('❌ MetaMask 未安装');
  }

  try {
    console.log('🔄 切换到 Sepolia 网络...');
    
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: CURRENT_NETWORK.chainIdHex }]
    });
    
    console.log('✅ 已切换到 Sepolia 网络');
  } catch (err: any) {
    if (err.code === 4902) {
      console.log('📝 添加 Sepolia 网络...');
      try {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: CURRENT_NETWORK.chainIdHex,
            chainName: CURRENT_NETWORK.name,
            rpcUrls: [CURRENT_NETWORK.rpcUrl],
            blockExplorerUrls: [CURRENT_NETWORK.blockExplorerUrl],
            nativeCurrency: {
              name: "Ethereum",
              symbol: "ETH",
              decimals: 18,
            },
          }]
        });
        
        console.log('✅ Sepolia 网络已添加');
      } catch (addError) {
        throw new Error('❌ 添加 Sepolia 网络失败');
      }
    } else {
      throw err;
    }
  }
}

export async function getContract() {
  if (!signer) {
    throw new Error('❌ 钱包未连接，请先连接钱包');
  }

  if (!ethers.isAddress(CONTRACT_ADDRESS)) {
    throw new Error('❌ 合约地址无效');
  }

  return new ethers.Contract(CONTRACT_ADDRESS, PRIVACY_VOTING_ABI, signer);
}

export async function getReadOnlyContract() {
  if (!provider) {
    provider = new ethers.BrowserProvider(window.ethereum);
  }

  if (!ethers.isAddress(CONTRACT_ADDRESS)) {
    throw new Error('❌ 合约地址无效');
  }

  return new ethers.Contract(CONTRACT_ADDRESS, PRIVACY_VOTING_ABI, provider);
}

export async function getCurrentAccount(): Promise<string | null> {
  if (!window.ethereum) return null;

  try {
    const accounts = await window.ethereum.request({
      method: 'eth_accounts'
    });
    return accounts[0] || null;
  } catch (error) {
    return null;
  }
}

export async function getNetworkInfo() {
  if (!provider) {
    provider = new ethers.BrowserProvider(window.ethereum);
  }

  const network = await provider.getNetwork();
  return {
    chainId: Number(network.chainId),
    name: network.name,
    isCorrectNetwork: Number(network.chainId) === 11155111
  };
}

export function onAccountsChanged(callback: (accounts: string[]) => void) {
  if (window.ethereum) {
    window.ethereum.on('accountsChanged', callback);
  }
}

export function onChainChanged(callback: (chainId: string) => void) {
  if (window.ethereum) {
    window.ethereum.on('chainChanged', callback);
  }
}

declare global {
  interface Window {
    ethereum?: any;
  }
}
