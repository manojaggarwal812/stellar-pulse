import { useCallback, useEffect, useState } from 'react';
import { connectWallet, getWalletAddress } from '../services/wallet';

export function useWallet() {
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getWalletAddress()
      .then(setPublicKey)
      .catch(() => setPublicKey(null))
      .finally(() => setLoading(false));
  }, []);

  const connect = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const address = await connectWallet();
      setPublicKey(address);
      return address;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Wallet connection failed';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setPublicKey(null);
  }, []);

  return { publicKey, connected: !!publicKey, loading, error, connect, disconnect };
}
