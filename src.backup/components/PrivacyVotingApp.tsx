import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from 'recharts';
import './PrivacyVotingApp.css';

const CONTRACT_ADDRESS = "0x218e41E024eEc22d6A34780C388cf640DE31b4FA";
const CONTRACT_ABI = [
  "function createSurvey(string memory _title, string memory _description, string[] memory _options, uint256 _votingDays) public returns (uint256)",
  "function vote(uint256 _surveyId, uint256 _optionId) public",
  "function revealResults(uint256 _surveyId) public",
  "function getSurvey(uint256 _surveyId) public view returns (uint256 id, string memory title, string memory description, string[] memory options, uint256 createdAt, uint256 votingEndTime, bool active, bool revealed, uint256[] memory results)",
  "function getSurveyCount() public view returns (uint256)",
  "event SurveyCreated(uint256 indexed surveyId, string title, uint256 optionCount, uint256 votingEndTime, address indexed creator)",
  "event VoteCasted(uint256 indexed surveyId, address indexed voter, uint256 optionId)",
  "event ResultsRevealed(uint256 indexed surveyId, uint256[] results)"
];

const COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2'];

interface Survey {
  id: number;
  title: string;
  description: string;
  options: string[];
  createdAt: number;
  votingEndTime: number;
  active: boolean;
  revealed: boolean;
  results: number[];
}

export default function PrivacyVotingApp() {
  const [account, setAccount] = useState<string>('');
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [selectedSurveyId, setSelectedSurveyId] = useState<number | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    option1: '',
    option2: '',
    votingDays: 1
  });

  useEffect(() => {
    connectWallet();
  }, []);

  useEffect(() => {
    if (account) {
      loadSurveys();
      const interval = setInterval(loadSurveys, 5000);
      return () => clearInterval(interval);
    }
  }, [account]);

  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        alert('❌ 请安装 MetaMask');
        return;
      }

      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });

      setAccount(accounts[0]);
    } catch (error) {
      console.error('连接失败:', error);
    }
  };

  const loadSurveys = async () => {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

      const count = await contract.getSurveyCount();
      const loadedSurveys: Survey[] = [];

      for (let i = 0; i < Number(count); i++) {
        try {
          const survey = await contract.getSurvey(i);
          loadedSurveys.push({
            id: i,
            title: survey.title,
            description: survey.description,
            options: survey.options,
            createdAt: Number(survey.createdAt),
            votingEndTime: Number(survey.votingEndTime),
            active: survey.active,
            revealed: survey.revealed,
            results: survey.results.map((r: any) => Number(r))
          });
        } catch (e) {
          console.error(`加载调查 ${i} 失败:`, e);
        }
      }

      setSurveys(loadedSurveys);
    } catch (error) {
      console.error('加载调查失败:', error);
    }
  };

  const handleCreateSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) {
      alert('❌ 请先连接钱包');
      return;
    }

    if (!formData.title || !formData.option1 || !formData.option2) {
      alert('❌ 请填写所有必填项');
      return;
    }

    setLoading(true);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      const options = [formData.option1, formData.option2].filter(o => o.trim());

      const tx = await contract.createSurvey(
        formData.title,
        formData.description,
        options,
        formData.votingDays
      );

      await tx.wait();
      alert('✅ 投票已创建！');
      setFormData({ title: '', description: '', option1: '', option2: '', votingDays: 1 });
      setShowCreateForm(false);
      loadSurveys();
    } catch (error: any) {
      alert('❌ 创建失败: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (surveyId: number, optionId: number) => {
    if (!account) {
      alert('❌ 请先连接钱包');
      return;
    }

    setLoading(true);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      const tx = await contract.vote(surveyId, optionId);
      await tx.wait();
      alert('✅ 投票成功！');
      loadSurveys();
    } catch (error: any) {
      alert('❌ 投票失败: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRevealResults = async (surveyId: number) => {
    if (!account) {
      alert('❌ 请先连接钱包');
      return;
    }

    setLoading(true);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      const tx = await contract.revealResults(surveyId);
      await tx.wait();
      alert('✅ 结果已揭示！');
      loadSurveys();
    } catch (error: any) {
      alert('❌ 揭示失败: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleString('zh-CN');
  };

  const isVotingActive = (survey: Survey) => {
    return survey.active && Date.now() < survey.votingEndTime * 1000;
  };

  const getTotalVotes = (survey: Survey) => {
    return survey.results.reduce((a, b) => a + b, 0);
  };

  const getPieData = (survey: Survey) => {
    const total = getTotalVotes(survey);
    return survey.options.map((option, idx) => ({
      name: option,
      value: total > 0 ? (survey.results[idx] / total * 100).toFixed(1) : 0
    }));
  };

  const selectedSurvey = surveys.find(s => s.id === selectedSurveyId);

  return (
    <div className="privacy-voting-app">
      <header className="app-header">
        <h1>🔐 隐私投票系统</h1>
        <div className="header-info">
          <span className="network-badge">Sepolia Testnet</span>
          {account && <span className="account-badge">📍 {account.slice(0, 6)}...{account.slice(-4)}</span>}
          {!account && <button onClick={connectWallet} className="btn-connect">连接钱包</button>}
        </div>
      </header>

      <main className="app-main">
        <div className="surveys-list">
          <div className="list-header">
            <h2>📋 投票列表 ({surveys.length})</h2>
            <button 
              className="btn-create"
              onClick={() => setShowCreateForm(!showCreateForm)}
              disabled={loading}
            >
              ➕ 创建投票
            </button>
          </div>

          {showCreateForm && (
            <form className="create-survey-form" onSubmit={handleCreateSurvey}>
              <input
                type="text"
                placeholder="投票标题"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="投票描述 (可选)"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
              <input
                type="text"
                placeholder="选项 1"
                value={formData.option1}
                onChange={(e) => setFormData({ ...formData, option1: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="选项 2"
                value={formData.option2}
                onChange={(e) => setFormData({ ...formData, option2: e.target.value })}
                required
              />
              <input
                type="number"
                min="1"
                max="30"
                placeholder="投票天数"
                value={formData.votingDays}
                onChange={(e) => setFormData({ ...formData, votingDays: Number(e.target.value) })}
                required
              />
              <button type="submit" disabled={loading}>
                {loading ? '创建中...' : '✅ 创建投票'}
              </button>
            </form>
          )}

          <div className="survey-cards">
            {surveys.map((survey) => (
              <div key={survey.id} className="survey-card">
                <h3>{survey.title}</h3>
                <p>{survey.description}</p>
                <p>创建时间: {formatTime(survey.createdAt)}</p>
                <p>投票截止: {formatTime(survey.votingEndTime)}</p>
                {!survey.revealed && isVotingActive(survey) ? (
                  <div className="vote-options">
                    {survey.options.map((option, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleVote(survey.id, idx)}
                        disabled={loading}
                      >
                        {option} ({survey.results[idx]})
                      </button>
                    ))}
                    <button
                      onClick={() => handleRevealResults(survey.id)}
                      disabled={loading}
                    >
                      🔓 揭示结果
                    </button>
                  </div>
                ) : (
                  <div className="results-chart">
                    <h4>投票结果</h4>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={getPieData(survey)}
                          dataKey="value"
                          nameKey="name"
                          outerRadius={80}
                          label
                        >
                          {survey.options.map((_, idx) => (
                            <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                    <p>总票数: {getTotalVotes(survey)}</p>
                  </div>
                )}
              </div>
            ))}
            {surveys.length === 0 && <p>暂无投票</p>}
          </div>
        </div>
      </main>
    </div>
  );
}

