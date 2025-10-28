import React, { useState, useEffect } from 'react';
import { connectWallet, getCurrentAccount, getNetworkInfo } from '../utils/web3Utils';

interface WalletConnectProps {
  onConnected?: (account: string) => void;
}

export const WalletConnect: React.FC<WalletConnectProps> = ({ onConnected }) => {
  const [account, setAccount] = useState<string | null>(null);
  const [isCorrectNetwork, setIsCorrectNetwork] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      const currentAccount = await getCurrentAccount();
      setAccount(currentAccount);

      const networkInfo = await getNetworkInfo();
      setIsCorrectNetwork(networkInfo.isCorrectNetwork);
    };

    init();
  }, []);

  const handleConnect = async () => {
    setLoading(true);
    setError(null);

    try {
      const connectedAccount = await connectWallet();
      setAccount(connectedAccount);

      const networkInfo = await getNetworkInfo();
      setIsCorrectNetwork(networkInfo.isCorrectNetwork);

      if (onConnected) {
        onConnected(connectedAccount);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px' }}>
      <h2>🔗 钱包连接</h2>

      {account ? (
        <div>
          <p>✅ 已连接: {account.substring(0, 6)}...{account.substring(account.length - 4)}</p>
          {isCorrectNetwork ? (
            <p style={{ color: 'green' }}>✅ 已连接到 Sepolia Testnet</p>
          ) : (
            <p style={{ color: 'red' }}>❌ 请切换到 Sepolia Testnet</p>
          )}
        </div>
      ) : (
        <button
          onClick={handleConnect}
          disabled={loading}
          style={{
            padding: '10px 20px',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? '连接中...' : '连接 MetaMask'}
        </button>
      )}

      {error && <p style={{ color: 'red', marginTop: '10px' }}>{error}</p>}
    </div>
  );
};

export default WalletConnect;
