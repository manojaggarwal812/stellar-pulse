import { describe, it, expect } from 'vitest';
import { isConfigured } from '../config/network';
import type { NetworkConfig } from '../config/network';

const mockConfig = (overrides: Partial<NetworkConfig> = {}): NetworkConfig => ({
  networkPassphrase: 'Test SDF Network ; September 2015',
  rpcUrl: 'https://soroban-testnet.stellar.org',
  horizonUrl: 'https://horizon-testnet.stellar.org',
  registryContractId: 'CABC123',
  escrowContractId: 'CDEF456',
  explorerUrl: 'https://stellar.expert/explorer/testnet',
  ...overrides,
});

describe('network config', () => {
  it('detects configured contracts', () => {
    expect(isConfigured(mockConfig())).toBe(true);
  });

  it('detects unconfigured placeholder contracts', () => {
    expect(
      isConfigured(
        mockConfig({
          registryContractId: 'REPLACE_AFTER_DEPLOYMENT',
        }),
      ),
    ).toBe(false);
  });
});

describe('campaign progress calculation', () => {
  it('calculates funding percentage correctly', () => {
    const raised = 2500;
    const goal = 10000;
    const progress = Math.min(100, Math.round((raised / goal) * 100));
    expect(progress).toBe(25);
  });

  it('caps progress at 100%', () => {
    const raised = 12000;
    const goal = 10000;
    const progress = Math.min(100, Math.round((raised / goal) * 100));
    expect(progress).toBe(100);
  });
});

describe('wallet address formatting', () => {
  it('truncates long stellar addresses', () => {
    const key = 'GABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890ABCDEF';
    const truncated = `${key.slice(0, 4)}...${key.slice(-4)}`;
    expect(truncated).toBe('GABC...CDEF');
    expect(truncated.length).toBeLessThan(key.length);
  });
});
