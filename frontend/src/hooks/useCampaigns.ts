import { useCallback, useEffect, useRef, useState } from 'react';
import type { NetworkConfig } from '../config/network';
import { isConfigured } from '../config/network';
import {
  fetchAllCampaigns,
  pollContractEvents,
  type Campaign,
  type ChainEvent,
} from '../services/stellar';

export function useCampaigns(config: NetworkConfig | null) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [events, setEvents] = useState<ChainEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ledgerRef = useRef(0);

  const refresh = useCallback(async () => {
    if (!config || !isConfigured(config)) {
      setCampaigns([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAllCampaigns(config);
      setCampaigns(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load campaigns');
    } finally {
      setLoading(false);
    }
  }, [config]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!config || !isConfigured(config)) return;

    const poll = async () => {
      try {
        const start = ledgerRef.current || Math.max(1, (await fetchLatest(config)) - 100);
        const { events: newEvents, latestLedger } = await pollContractEvents(config, start);
        ledgerRef.current = latestLedger;
        if (newEvents.length > 0) {
          setEvents((prev) => [...newEvents, ...prev].slice(0, 50));
          refresh();
        }
      } catch {
        // silent poll failure — keep UI responsive
      }
    };

    poll();
    const interval = setInterval(poll, 8000);
    return () => clearInterval(interval);
  }, [config, refresh]);

  return { campaigns, events, loading, error, refresh, setError };
}

async function fetchLatest(config: NetworkConfig) {
  const { Server } = await import('@stellar/stellar-sdk/rpc');
  const rpc = new Server(config.rpcUrl);
  const latest = await rpc.getLatestLedger();
  return latest.sequence;
}
