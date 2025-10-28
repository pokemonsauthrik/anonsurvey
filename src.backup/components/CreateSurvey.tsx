import React, { useState } from 'react';
import { getContract } from '../utils/web3Utils';

interface CreateSurveyProps {
  onSurveyCreated?: () => void;
}

export const CreateSurvey: React.FC<CreateSurveyProps> = ({ onSurveyCreated }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [votingDays, setVotingDays] = useState(7);
  const [revealDays, setRevealDays] = useState(1);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleAddOption = () => {
    setOptions([...options, '']);
  };

  const handleRemoveOption = (index: number) => {
    setOptions(options.filter((_, i) => i !== index));
  };

  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleCreate = async () => {
    setError(null);
    setSuccess(null);

    if (!title.trim()) {
      setError('请输入调查标题');
      return;
    }

    if (options.some(opt => !opt.trim())) {
      setError('请填写所有选项');
      return;
    }

    setIsCreating(true);

    try {
      const contract = await getContract();
      const tx = await contract.createSurvey(
        title,
        description,
        options,
        votingDays,
        revealDays
      );

      await tx.wait();

      setSuccess('✅ 调查创建成功！');
      setTitle('');
      setDescription('');
      setOptions(['', '']);
      setVotingDays(7);
      setRevealDays(1);

      if (onSurveyCreated) {
        onSurveyCreated();
      }
    } catch (err: any) {
      setError(`❌ 创建失败: ${err.message}`);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px' }}>
      <h2>📝 创建调查</h2>

      <div style={{ marginBottom: '15px' }}>
        <label>
          标题：
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="输入调查标题"
            disabled={isCreating}
            style={{ width: '100%', padding: '8px', marginTop: '5px' }}
          />
        </label>
      </div>

      <div style={{ marginBottom: '15px' }}>
        <label>
          描述：
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="输入调查描述"
            disabled={isCreating}
            style={{ width: '100%', padding: '8px', marginTop: '5px', minHeight: '80px' }}
          />
        </label>
      </div>

      <div style={{ marginBottom: '15px' }}>
        <label>选项：</label>
        {options.map((option, index) => (
          <div key={index} style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
            <input
              type="text"
              value={option}
              onChange={(e) => handleOptionChange(index, e.target.value)}
              placeholder={`选项 ${index + 1}`}
              disabled={isCreating}
              style={{ flex: 1, padding: '8px' }}
            />
            {options.length > 2 && (
              <button
                onClick={() => handleRemoveOption(index)}
                disabled={isCreating}
                style={{
                  padding: '8px 12px',
                  backgroundColor: '#dc3545',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: isCreating ? 'not-allowed' : 'pointer',
                }}
              >
                删除
              </button>
            )}
          </div>
        ))}
        <button
          onClick={handleAddOption}
          disabled={isCreating}
          style={{
            marginTop: '10px',
            padding: '8px 12px',
            backgroundColor: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: isCreating ? 'not-allowed' : 'pointer',
          }}
        >
          + 添加选项
        </button>
      </div>

      <div style={{ display: 'flex', gap: '20px', marginBottom: '15px' }}>
        <label>
          投票天数：
          <input
            type="number"
            value={votingDays}
            onChange={(e) => setVotingDays(Number(e.target.value))}
            min="1"
            disabled={isCreating}
            style={{ width: '80px', padding: '8px', marginLeft: '5px' }}
          />
        </label>
        <label>
          揭示天数：
          <input
            type="number"
            value={revealDays}
            onChange={(e) => setRevealDays(Number(e.target.value))}
            min="1"
            disabled={isCreating}
            style={{ width: '80px', padding: '8px', marginLeft: '5px' }}
          />
        </label>
      </div>

      {error && <p style={{ color: 'red' }}>{error}</p>}
      {success && <p style={{ color: 'green' }}>{success}</p>}

      <button
        onClick={handleCreate}
        disabled={isCreating}
        style={{
          padding: '10px 20px',
          backgroundColor: isCreating ? '#ccc' : '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: isCreating ? 'not-allowed' : 'pointer',
        }}
      >
        {isCreating ? '创建中...' : '创建调查'}
      </button>
    </div>
  );
};

export default CreateSurvey;
