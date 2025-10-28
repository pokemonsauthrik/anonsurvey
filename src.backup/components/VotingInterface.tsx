import React, { useState } from 'react';
import { getContract } from '../utils/web3Utils';
import { encryptVote } from '../utils/fheUtils';

interface VotingInterfaceProps {
  survey: any;
  account: string;
  onVoteSubmitted?: () => void;
}

export const VotingInterface: React.FC<VotingInterfaceProps> = ({ survey, account, onVoteSubmitted }) => {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isVoting, setIsVoting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleVote = async () => {
    if (selectedOption === null) {
      setError('请选择一个选项');
      return;
    }

    setIsVoting(true);
    setError(null);
    setSuccess(null);

    try {
      // 加密投票
      const encryptedVote = await encryptVote(selectedOption);
      
      // 获取合约实例
      const contract = await getContract();
      
      // 提交加密投票
      const tx = await contract.castEncryptedVote(
        survey.id,
        selectedOption,
        encryptedVote,
        '0x' // inputProof - 简化版本
      );

      // 等待交易确认
      await tx.wait();
      
      setSuccess('✅ 投票已提交！');
      setSelectedOption(null);
      
      if (onVoteSubmitted) {
        onVoteSubmitted();
      }
    } catch (err: any) {
      setError(`❌ 投票失败: ${err.message}`);
    } finally {
      setIsVoting(false);
    }
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px' }}>
      <h3>{survey.title}</h3>
      <p>{survey.description}</p>

      <div style={{ margin: '20px 0' }}>
        <h4>选择一个选项：</h4>
        {survey.options && survey.options.map((option: string, index: number) => (
          <label key={index} style={{ display: 'block', margin: '10px 0' }}>
            <input
              type="radio"
              name={`vote-${survey.id}`}
              value={index}
              checked={selectedOption === index}
              onChange={() => setSelectedOption(index)}
              disabled={isVoting}
            />
            {option}
          </label>
        ))}
      </div>

      {error && <div style={{ color: 'red', margin: '10px 0' }}>{error}</div>}
      {success && <div style={{ color: 'green', margin: '10px 0' }}>{success}</div>}

      <button
        onClick={handleVote}
        disabled={isVoting || selectedOption === null}
        style={{
          padding: '10px 20px',
          backgroundColor: isVoting ? '#ccc' : '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: isVoting ? 'not-allowed' : 'pointer',
        }}
      >
        {isVoting ? '投票中...' : '提交投票'}
      </button>
    </div>
  );
};

export default VotingInterface;
