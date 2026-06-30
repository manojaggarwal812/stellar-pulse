export interface NetworkConfig {
  networkPassphrase: string;
  rpcUrl: string;
  horizonUrl: string;
  registryContractId: string;
  escrowContractId: string;
  explorerUrl: string;
}

let cachedConfig: NetworkConfig | null = null;

export async function loadNetworkConfig(): Promise<NetworkConfig> {
  if (cachedConfig) return cachedConfig;
  const response = await fetch('/contracts.json');
  if (!response.ok) {
    throw new Error('Failed to load network configuration');
  }
  cachedConfig = (await response.json()) as NetworkConfig;
  return cachedConfig;
}

export function isConfigured(config: NetworkConfig): boolean {
  return (
    !config.registryContractId.includes('REPLACE') &&
    !config.escrowContractId.includes('REPLACE')
  );
}
