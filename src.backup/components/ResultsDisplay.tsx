import React, { useState, useEffect } from 'react';

interface ResultsDisplayProps {
  survey: any;
}

export const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ survey }) => {
  const [results, setResults] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadResults = async () => {
      try {
        setLoading(true);
        // TODO: 从合约加载解密后的结果
        // 目前使用模拟数据
        const mockResults = survey.options.map(() => Math.floor(Math.random() * 100));
        setResults(mockResults);
      } catch (err: any) {
        setError(`❌ 加载结果失败: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };

    loadResults();
  }, [survey]);

  if (loading) return <p>加载结果中...</p>;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;

  const totalVotes = results.reduce((a, b) => a + b, 0);

  return (
    <div style={{ padding: '20px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
      <h3>📊 投票结果</h3>
      {survey.options.map((option: string, index: number) => {
        const votes = results[index] || 0;
        const percentage = totalVotes > 0 ? ((votes / totalVotes) * 100).toFixed(1) : 0;

        return (
          <div key={index} style={{ marginBottom: '15px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
              <span>{option}</span>
              <span>{votes} 票 ({percentage}%)</span>
            </div>
            <div style={{
              width: '100%',
              height: '20px',
              backgroundColor: '#ddd',
              borderRadius: '4px',
              overflow: 'hidden',
            }}>
              <div style={{
                width: `${percentage}%`,
                height: '100%',
                backgroundColor: '#007bff',
                transition: 'width 0.3s ease',
              }} />
            </div>
          </div>
        );
      })}
      <p style={{ marginTop: '15px', color: '#666' }}>总投票数: {totalVotes}</p>
    </div>
  );
};

export default ResultsDisplay;
