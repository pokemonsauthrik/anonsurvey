import React, { useState, useEffect } from 'react';
import './App.css';
import { WalletConnect } from './components/WalletConnect';
import { CreateSurvey } from './components/CreateSurvey';
import { VotingInterface } from './components/VotingInterface';
import { ResultsDisplay } from './components/ResultsDisplay';
import { getReadOnlyContract, getCurrentAccount } from './utils/web3Utils';

function App() {
  const [account, setAccount] = useState<string | null>(null);
  const [surveys, setSurveys] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSurveys = async () => {
    try {
      setLoading(true);
      setError(null);

      const contract = await getReadOnlyContract();
      const count = await contract.getSurveyCount();

      const surveyList = [];
      for (let i = 0; i < Number(count); i++) {
        const survey = await contract.getSurvey(i);
        surveyList.push({
          id: i,
          ...survey,
        });
      }

      setSurveys(surveyList);
    } catch (err: any) {
      setError(`❌ 加载调查失败: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      const currentAccount = await getCurrentAccount();
      setAccount(currentAccount);
      await loadSurveys();
    };

    init();
  }, []);

  const handleWalletConnected = (connectedAccount: string) => {
    setAccount(connectedAccount);
    loadSurveys();
  };

  const handleSurveyCreated = () => {
    loadSurveys();
  };

  const handleVoteSubmitted = () => {
    loadSurveys();
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>🗳️ 隐私投票系统</h1>
        <p>基于全同态加密的隐私投票平台</p>
      </header>

      <main className="App-main">
        <section className="section">
          <WalletConnect onConnected={handleWalletConnected} />
        </section>

        {account && (
          <>
            <section className="section">
              <CreateSurvey onSurveyCreated={handleSurveyCreated} />
            </section>

            <section className="section">
              <h2>📋 调查列表</h2>
              {loading && <p>加载中...</p>}
              {error && <p style={{ color: 'red' }}>{error}</p>}
              {surveys.length === 0 && !loading && <p>暂无调查</p>}

              <div className="surveys-grid">
                {surveys.map((survey) => (
                  <div key={survey.id} className="survey-card">
                    <h3>{survey.title}</h3>
                    <p>{survey.description}</p>

                    {!survey.revealed ? (
                      <VotingInterface
                        survey={survey}
                        account={account}
                        onVoteSubmitted={handleVoteSubmitted}
                      />
                    ) : (
                      <ResultsDisplay survey={survey} />
                    )}
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
