import { useEffect, useState } from 'react';
import { CampaignCard } from './components/CampaignCard';
import { ContributeModal } from './components/ContributeModal';
import { CreateCampaignModal } from './components/CreateCampaignModal';
import { ErrorBanner } from './components/ErrorBanner';
import { EventFeed } from './components/EventFeed';
import { LoadingSpinner } from './components/LoadingSpinner';
import { loadNetworkConfig, isConfigured, type NetworkConfig } from './config/network';
import { useCampaigns } from './hooks/useCampaigns';
import { useWallet } from './hooks/useWallet';
import {
  buildContributeTx,
  buildCreateCampaignTx,
  submitTransaction,
} from './services/stellar';
import { signAndReturn } from './services/wallet';
import './App.css';

function truncateKey(key: string) {
  return `${key.slice(0, 4)}...${key.slice(-4)}`;
}

export default function App() {
  const [config, setConfig] = useState<NetworkConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [txPending, setTxPending] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [contributeId, setContributeId] = useState<number | null>(null);

  const { publicKey, connected, loading: walletLoading, error: walletError, connect, disconnect } =
    useWallet();
  const { campaigns, events, loading, error, refresh, setError } = useCampaigns(config);

  useEffect(() => {
    loadNetworkConfig()
      .then(setConfig)
      .catch((err) => setConfigError(err instanceof Error ? err.message : 'Config load failed'));
  }, []);

  const handleCreate = async (title: string, description: string, goal: number) => {
    if (!config || !publicKey) return;
    setTxPending(true);
    setError(null);
    try {
      const tx = await buildCreateCampaignTx(config, publicKey, title, description, goal);
      const signed = await signAndReturn(tx.toXDR(), config.networkPassphrase);
      const hash = await submitTransaction(config, signed);
      setTxHash(hash);
      setShowCreate(false);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create campaign');
    } finally {
      setTxPending(false);
    }
  };

  const handleContribute = async (amount: number) => {
    if (!config || !publicKey || contributeId === null) return;
    setTxPending(true);
    setError(null);
    try {
      const tx = await buildContributeTx(config, publicKey, contributeId, amount);
      const signed = await signAndReturn(tx.toXDR(), config.networkPassphrase);
      const hash = await submitTransaction(config, signed);
      setTxHash(hash);
      setContributeId(null);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to contribute');
    } finally {
      setTxPending(false);
    }
  };

  const selectedCampaign = campaigns.find((c) => c.id === contributeId);
  const configured = config ? isConfigured(config) : false;

  return (
    <div className="app">
      <header className="header">
        <div className="header-brand">
          <span className="logo">⚡</span>
          <div>
            <h1>StellarPulse</h1>
            <p className="tagline">Decentralized crowdfunding on Stellar</p>
          </div>
        </div>
        <div className="header-actions">
          {connected && publicKey ? (
            <>
              <span className="wallet-chip">{truncateKey(publicKey)}</span>
              <button type="button" className="btn btn-ghost" onClick={disconnect}>
                Disconnect
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => connect()}
              disabled={walletLoading}
            >
              {walletLoading ? 'Connecting...' : 'Connect Freighter'}
            </button>
          )}
        </div>
      </header>

      {(configError || walletError || error) && (
        <ErrorBanner
          message={configError ?? walletError ?? error ?? ''}
          onDismiss={() => {
            setConfigError(null);
            setError(null);
          }}
        />
      )}

      {!configured && config && (
        <div className="banner banner-info">
          Contracts not deployed yet. Deploy with <code>npm run deploy</code> then update{' '}
          <code>frontend/public/contracts.json</code>.
        </div>
      )}

      {txHash && (
        <div className="banner banner-success">
          Transaction submitted:{' '}
          <a
            href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
            target="_blank"
            rel="noreferrer"
          >
            {txHash.slice(0, 12)}...
          </a>
        </div>
      )}

      <main className="main-grid">
        <section className="campaigns-section">
          <div className="section-header">
            <h2>Campaigns</h2>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowCreate(true)}
              disabled={!connected || !configured || txPending}
            >
              + New Campaign
            </button>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading campaigns from Stellar..." />
          ) : campaigns.length === 0 ? (
            <div className="empty-state">
              <p>No campaigns yet. Connect your wallet and create the first one!</p>
            </div>
          ) : (
            <div className="campaign-grid">
              {campaigns.map((campaign) => (
                <CampaignCard
                  key={campaign.id}
                  campaign={campaign}
                  onContribute={setContributeId}
                  disabled={!connected || txPending}
                />
              ))}
            </div>
          )}
        </section>

        <EventFeed events={events} />
      </main>

      <footer className="footer">
        <p>
          Stellar Testnet · Inter-contract: EscrowVault → CampaignRegistry · Orange Belt Level 3
        </p>
      </footer>

      {showCreate && (
        <CreateCampaignModal
          onSubmit={handleCreate}
          onClose={() => setShowCreate(false)}
          loading={txPending}
        />
      )}

      {selectedCampaign && (
        <ContributeModal
          campaignTitle={selectedCampaign.title}
          onSubmit={handleContribute}
          onClose={() => setContributeId(null)}
          loading={txPending}
        />
      )}
    </div>
  );
}
