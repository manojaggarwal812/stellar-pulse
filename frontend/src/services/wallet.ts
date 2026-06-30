import {
  isConnected,
  getAddress,
  setAllowed,
  signTransaction,
} from '@stellar/freighter-api';

export async function connectWallet(): Promise<string> {
  await setAllowed();
  const connected = await isConnected();
  if (!connected) {
    throw new Error('Freighter wallet not connected. Install Freighter and try again.');
  }
  const result = await getAddress();
  if (result.error || !result.address) {
    throw new Error(result.error?.message ?? 'Could not retrieve wallet address');
  }
  return result.address;
}

export async function getWalletAddress(): Promise<string | null> {
  const connected = await isConnected();
  if (!connected) return null;
  const result = await getAddress();
  if (result.error || !result.address) return null;
  return result.address;
}

export async function signAndReturn(xdr: string, networkPassphrase: string): Promise<string> {
  const address = await getWalletAddress();
  const signed = await signTransaction(xdr, {
    networkPassphrase,
    address: address ?? undefined,
  });
  if (signed.error || !signed.signedTxXdr) {
    throw new Error(signed.error?.message ?? 'Transaction signing failed');
  }
  return signed.signedTxXdr;
}
