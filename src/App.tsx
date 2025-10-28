import React, { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import './App.css';

const CONTRACT_ADDRESS = "0x218e41E024eEc22d6A34780C388cf640DE31b4FA";

// 正确的 ABI - 基于实际合约
const CONTRACT_ABI = [
  "function createSurvey(string memory _title, string memory _description, string[] memory _options, uint256 _votingDays) public returns (uint256)",
  "function vote(uint256 _surveyId, uint256 _optionId) public",
  "function revealResults(uint256 _surveyId) public",
  "function surveyCount() public view returns (uint256)",
  "function surveys(uint256) public view returns (uint256 id, string title, string description, uint256 createdAt, uint256 votingEndTime, bool active, bool revealed, address creator)",
  "function hasVoted(uint256, address) public view returns (bool)",
  "function getVoteCount(uint256 _surveyId, uint256 _optionId) public view returns (uint256)",
  "event SurveyCreated(uint256 indexed surveyId, string title, uint256 optionCount, uint256 votingEndTime, address indexed creator)",
  "event VoteCasted(uint256 indexed surveyId, address indexed voter, uint256 optionId)",
  "event ResultsRevealed(uint256 indexed surveyId, uint256[] results)"
];

interface Vote {
  id: number;
  title: string;
  description: string;
  options: string[];
  yesCount: number;
  noCount: number;
  totalVotes: number;
  createdAt: number;
  votingEndTime: number;
  status: 'active' | 'closed';
  revealed: boolean;
}

interface WalletState {
  connected: boolean;
  address: string | null;
  balance: string;
  network: string;
}

const App: React.FC = () => {
  const [wallet, setWallet] = useState<WalletState>({
    connected: false,
    address: null,
    balance: '0',
    network: 'Disconnected'
  });

  const [votes, setVotes] = useState<Vote[]>([]);
  const [newVoteTitle, setNewVoteTitle] = useState('');
  const [newVoteDesc, setNewVoteDesc] = useState('');
  const [selectedVoteId, setSelectedVoteId] = useState<number | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // 加载投票列表
  const loadSurveys = useCallback(async () => {
    try {
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

      const count = await contract.surveyCount();
      console.log('投票总数:', count.toString());
      
      const loadedVotes: Vote[] = [];

      for (let i = 0; i < Number(count); i++) {
        try {
          // 直接访问 surveys mapping
          const survey = await contract.surveys(i);
          console.log(`投票 ${i}:`, survey);

          const id = Number(survey.id);
          const title = survey.title;
          const description = survey.description;
          const createdAt = Number(survey.createdAt);
          const votingEndTime = Number(survey.votingEndTime);
          const active = survey.active;
          const revealed = survey.revealed;

          let options: string[] = ['Yes', 'No'];
          let yesCount = 0;
          let noCount = 0;

          // ✅ 直接从合约读取投票计数
          try {
            yesCount = Number(await contract.getVoteCount(i, 0));
            noCount = Number(await contract.getVoteCount(i, 1));
            console.log(`投票 ${i} 的计数: 是=${yesCount}, 否=${noCount}`);
          } catch (e) {
            console.error(`读取投票 ${i} 计数失败:`, e);
          }

          loadedVotes.push({
            id: id,
            title: title,
            description: description,
            options: options,
            yesCount: yesCount,
            noCount: noCount,
            totalVotes: yesCount + noCount,
            createdAt: createdAt,
            votingEndTime: votingEndTime,
            status: active ? 'active' : 'closed',
            revealed: revealed
          });
        } catch (e) {
          console.error(`加载投票 ${i} 失败:`, e);
        }
      }

      setVotes(loadedVotes.reverse());
    } catch (error) {
      console.error('加载投票失败:', error);
      showNotification('error', '加载投票失败');
    }
  }, []);

  // 连接钱包
  const connectWallet = async () => {
    setLoading(true);
    try {
      if (typeof window !== 'undefined' && (window as any).ethereum) {
        const accounts = await (window as any).ethereum.request({
          method: 'eth_requestAccounts'
        });

        const chainId = await (window as any).ethereum.request({
          method: 'eth_chainId'
        });

        const balance = await (window as any).ethereum.request({
          method: 'eth_getBalance',
          params: [accounts[0], 'latest']
        });

        const balanceInEth = parseInt(balance, 16) / 1e18;

        setWallet({
          connected: true,
          address: accounts[0],
          balance: balanceInEth.toFixed(4),
          network: chainId === '0xaa36a7' ? 'Sepolia' : 'Other Network'
        });

        showNotification('success', `钱包已连接: ${accounts[0].slice(0, 6)}...${accounts[0].slice(-4)}`);
        loadSurveys();
      } else {
        showNotification('error', '请安装 MetaMask 钱包');
      }
    } catch (error) {
      showNotification('error', '钱包连接失败');
      console.error('Wallet connection error:', error);
    } finally {
      setLoading(false);
    }
  };

  // 创建投票
  const handleCreateVote = async () => {
    if (!wallet.connected) {
      showNotification('error', '请先连接钱包');
      return;
    }

    if (!newVoteTitle.trim() || !newVoteDesc.trim()) {
      showNotification('error', '请填写投票标题和描述');
      return;
    }

    setLoading(true);
    try {
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      console.log('创建投票:', {
        title: newVoteTitle,
        description: newVoteDesc,
        options: ['Yes', 'No'],
        days: 1
      });

      const tx = await contract.createSurvey(
        newVoteTitle,
        newVoteDesc,
        ['Yes', 'No'],
        1
      );

      console.log('交易哈希:', tx.hash);
      await tx.wait();
      
      showNotification('success', '✅ 投票已创建！');
      setNewVoteTitle('');
      setNewVoteDesc('');
      setShowCreateForm(false);
      
      setTimeout(() => loadSurveys(), 2000);
    } catch (error: any) {
      console.error('创建投票错误:', error);
      showNotification('error', `❌ 创建失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // 投票
  const handleVote = async (surveyId: number, optionId: number) => {
    if (!wallet.connected) {
      showNotification('error', '请先连接钱包');
      return;
    }

    setLoading(true);
    try {
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      console.log(`投票: surveyId=${surveyId}, optionId=${optionId}`);
      
      const tx = await contract.vote(surveyId, optionId);
      console.log('交易哈希:', tx.hash);

      await tx.wait();
      showNotification('success', `✅ 投票成功！您选择了 ${optionId === 0 ? '是' : '否'}`);
      
      setTimeout(() => loadSurveys(), 2000);
    } catch (error: any) {
      console.error('投票错误:', error);
      showNotification('error', `❌ 投票失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const disconnectWallet = () => {
    setWallet({
      connected: false,
      address: null,
      balance: '0',
      network: 'Disconnected'
    });
    setVotes([]);
    showNotification('info', '钱包已断开连接');
  };

  const showNotification = (type: 'success' | 'error' | 'info', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const getVotePercentage = (count: number, total: number) => {
    return total === 0 ? 0 : ((count / total) * 100).toFixed(1);
  };

  const getPieData = (vote: Vote) => {
    return [
      { name: '是', value: vote.yesCount, color: '#00ff88' },
      { name: '否', value: vote.noCount, color: '#ff0088' }
    ].filter(item => item.value > 0);
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="custom-tooltip">
          <p>{payload[0].name}: {payload[0].value}</p>
        </div>
      );
    }
    return null;
  };

  const isVotingActive = (vote: Vote) => {
    return vote.status === 'active' && Date.now() < vote.votingEndTime * 1000;
  };

  useEffect(() => {
    if (wallet.connected) {
      loadSurveys();
      const interval = setInterval(loadSurveys, 10000);
      return () => clearInterval(interval);
    }
  }, [wallet.connected, loadSurveys]);

  return (
    <div className="app-container">
      <div className="background-animation">
        <div className="glow-orb orb-1"></div>
        <div className="glow-orb orb-2"></div>
        <div className="glow-orb orb-3"></div>
      </div>

      <div className="main-content">
        <header className="header">
          <div className="header-left">
            <h1 className="title">🎮 隐私投票系统</h1>
            <p className="subtitle">🔐 FHE 加密投票平台</p>
          </div>
          <div className="header-right">
            {wallet.connected ? (
              <div className="wallet-info">
                <div className="wallet-details">
                  <span className="network-badge">{wallet.network}</span>
                  <span className="address">{wallet.address?.slice(0, 6)}...{wallet.address?.slice(-4)}</span>
                  <span className="balance">💰 {wallet.balance} ETH</span>
                </div>
                <button
                  className="btn btn-disconnect"
                  onClick={disconnectWallet}
                  disabled={loading}
                >
                  断开连接
                </button>
              </div>
            ) : (
              <button
                className="btn btn-connect"
                onClick={connectWallet}
                disabled={loading}
              >
                {loading ? '连接中...' : '🔗 连接钱包'}
              </button>
            )}
          </div>
        </header>

        {notification && (
          <div className={`notification notification-${notification.type}`}>
            <span>{notification.message}</span>
          </div>
        )}

        {wallet.connected && (
          <div className="create-vote-section">
            <button
              className="btn btn-primary btn-create"
              onClick={() => setShowCreateForm(!showCreateForm)}
              disabled={loading}
            >
              ✨ {showCreateForm ? '取消' : '创建新投票'}
            </button>

            {showCreateForm && (
              <div className="create-form">
                <input
                  type="text"
                  placeholder="投票标题"
                  value={newVoteTitle}
                  onChange={(e) => setNewVoteTitle(e.target.value)}
                  className="form-input"
                />
                <textarea
                  placeholder="投票描述"
                  value={newVoteDesc}
                  onChange={(e) => setNewVoteDesc(e.target.value)}
                  className="form-textarea"
                  rows={3}
                />
                <button
                  className="btn btn-primary"
                  onClick={handleCreateVote}
                  disabled={loading}
                >
                  {loading ? '创建中...' : '提交投票'}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="votes-container">
          {votes.length === 0 ? (
            <div className="empty-state">
              <p>暂无投票</p>
              <p className="empty-hint">连接钱包后创建第一个投票吧！</p>
            </div>
          ) : (
            votes.map(vote => (
              <div
                key={vote.id}
                className={`vote-card ${selectedVoteId === vote.id ? 'selected' : ''}`}
                onClick={() => setSelectedVoteId(selectedVoteId === vote.id ? null : vote.id)}
              >
                <div className="vote-header">
                  <div className="vote-title-section">
                    <h2 className="vote-title">{vote.title}</h2>
                    <p className="vote-description">{vote.description}</p>
                  </div>
                  <span className={`status-badge status-${vote.status}`}>
                    {vote.status === 'active' ? '进行中' : '已结束'}
                  </span>
                </div>

                <div className="vote-stats">
                  <div className="stat-item">
                    <span className="stat-label">总投票数</span>
                    <span className="stat-value">{vote.totalVotes}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">是</span>
                    <span className="stat-value yes-color">{vote.yesCount}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">否</span>
                    <span className="stat-value no-color">{vote.noCount}</span>
                  </div>
                </div>

                {selectedVoteId === vote.id && (
                  <div className="vote-details">
                    {vote.totalVotes > 0 && (
                      <div className="chart-container">
                        <ResponsiveContainer width="100%" height={250}>
                          <PieChart>
                            <Pie
                              data={getPieData(vote)}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ name, value }: any) =>
                                `${name}: ${value}`
                              }
                              outerRadius={80}
                              fill="#8884d8"
                              dataKey="value"
                            >
                              {getPieData(vote).map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip content={<CustomTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    )}

                    <div className="vote-percentages">
                      <div className="percentage-item">
                        <div className="percentage-label">
                          <span>是</span>
                          <span className="percentage-value yes-color">
                            {getVotePercentage(vote.yesCount, vote.totalVotes)}%
                          </span>
                        </div>
                        <div className="percentage-bar">
                          <div
                            className="percentage-fill yes-fill"
                            style={{
                              width: `${getVotePercentage(vote.yesCount, vote.totalVotes)}%`
                            }}
                          ></div>
                        </div>
                      </div>

                      <div className="percentage-item">
                        <div className="percentage-label">
                          <span>否</span>
                          <span className="percentage-value no-color">
                            {getVotePercentage(vote.noCount, vote.totalVotes)}%
                          </span>
                        </div>
                        <div className="percentage-bar">
                          <div
                            className="percentage-fill no-fill"
                            style={{
                              width: `${getVotePercentage(vote.noCount, vote.totalVotes)}%`
                            }}
                          ></div>
                        </div>
                      </div>
                    </div>

                    {isVotingActive(vote) && wallet.connected && (
                      <div className="vote-buttons">
                        <button
                          className="btn btn-vote yes-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleVote(vote.id, 0);
                          }}
                          disabled={loading}
                        >
                          {loading ? '投票中...' : '✓ 投票是'}
                        </button>
                        <button
                          className="btn btn-vote no-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleVote(vote.id, 1);
                          }}
                          disabled={loading}
                        >
                          {loading ? '投票中...' : '✗ 投票否'}
                        </button>
                      </div>
                    )}

                    {!isVotingActive(vote) && wallet.connected && (
                      <div className="vote-hint">
                        <p>投票已结束</p>
                      </div>
                    )}

                    {!wallet.connected && (
                      <div className="vote-hint">
                        <p>请连接钱包以参与投票</p>
                      </div>
                    )}

                    {vote.revealed && (
                      <div className="vote-hint" style={{ background: 'rgba(0, 255, 136, 0.1)', borderColor: '#00ff88', color: '#00ff88' }}>
                        <p>✅ 结果已揭示</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default App;
