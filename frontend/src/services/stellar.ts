import {
  BASE_FEE,
  Contract,
  nativeToScVal,
  scValToNative,
  TransactionBuilder,
  xdr,
} from '@stellar/stellar-sdk';
import { Server as SorobanRpcServer, Api as SorobanApi } from '@stellar/stellar-sdk/rpc';
import type { NetworkConfig } from '../config/network';

export interface Campaign {
  id: number;
  title: string;
  description: string;
  goal: number;
  raised: number;
  creator: string;
  active: boolean;
}

export interface ChainEvent {
  id: string;
  type: 'campaign_created' | 'contribution' | 'deposit' | 'campaign_closed';
  message: string;
  timestamp: Date;
  txHash?: string;
}

function getRpc(config: NetworkConfig) {
  return new SorobanRpcServer(config.rpcUrl);
}

function getRegistry(config: NetworkConfig) {
  return new Contract(config.registryContractId);
}

function getEscrow(config: NetworkConfig) {
  return new Contract(config.escrowContractId);
}

async function simulateAndRead<T>(
  config: NetworkConfig,
  contract: Contract,
  method: string,
  ...args: xdr.ScVal[]
): Promise<T> {
  const rpc = getRpc(config);
  const source = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';
  const account = await rpc.getAccount(source).catch(async () => {
    return rpc.getAccount(source);
  });

  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();

  const sim = await rpc.simulateTransaction(tx);
  if (SorobanApi.isSimulationError(sim)) {
    throw new Error(typeof sim.error === 'string' ? sim.error : 'Simulation failed');
  }
  if (!SorobanApi.isSimulationSuccess(sim)) {
    throw new Error('Unexpected simulation response');
  }

  const result = sim.result?.retval;
  if (!result) {
    throw new Error('No return value from contract');
  }
  return scValToNative(result) as T;
}

export async function fetchCampaignCount(config: NetworkConfig): Promise<number> {
  const contract = getRegistry(config);
  return simulateAndRead<number>(config, contract, 'campaign_count');
}

export async function fetchCampaign(
  config: NetworkConfig,
  id: number,
): Promise<Campaign> {
  const contract = getRegistry(config);
  const raw = await simulateAndRead<Record<string, unknown>>(
    config,
    contract,
    'get_campaign',
    nativeToScVal(id, { type: 'u64' }),
  );

  return {
    id: Number(raw.id),
    title: String(raw.title),
    description: String(raw.description),
    goal: Number(raw.goal),
    raised: Number(raw.raised),
    creator: String(raw.creator),
    active: Boolean(raw.active),
  };
}

export async function fetchAllCampaigns(config: NetworkConfig): Promise<Campaign[]> {
  const count = await fetchCampaignCount(config);
  const campaigns: Campaign[] = [];
  for (let i = 1; i <= count; i++) {
    try {
      campaigns.push(await fetchCampaign(config, i));
    } catch {
      // skip missing campaigns
    }
  }
  return campaigns.reverse();
}

export async function buildCreateCampaignTx(
  config: NetworkConfig,
  publicKey: string,
  title: string,
  description: string,
  goal: number,
) {
  const rpc = getRpc(config);
  const account = await rpc.getAccount(publicKey);
  const contract = getRegistry(config);

  return new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(
      contract.call(
        'create_campaign',
        nativeToScVal(publicKey, { type: 'address' }),
        nativeToScVal(title, { type: 'string' }),
        nativeToScVal(description, { type: 'string' }),
        nativeToScVal(goal, { type: 'i128' }),
      ),
    )
    .setTimeout(30)
    .build();
}

export async function buildContributeTx(
  config: NetworkConfig,
  publicKey: string,
  campaignId: number,
  amount: number,
) {
  const rpc = getRpc(config);
  const account = await rpc.getAccount(publicKey);
  const contract = getEscrow(config);

  return new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(
      contract.call(
        'contribute',
        nativeToScVal(publicKey, { type: 'address' }),
        nativeToScVal(campaignId, { type: 'u64' }),
        nativeToScVal(amount, { type: 'i128' }),
      ),
    )
    .setTimeout(30)
    .build();
}

export async function submitTransaction(
  config: NetworkConfig,
  xdrEnvelope: string,
): Promise<string> {
  const rpc = getRpc(config);
  const response = await rpc.sendTransaction(
    TransactionBuilder.fromXDR(xdrEnvelope, config.networkPassphrase),
  );
  if (response.status === 'ERROR') {
    throw new Error(response.errorResult?.toXDR('base64') ?? 'Transaction failed');
  }

  let txResponse = await rpc.getTransaction(response.hash);
  while (txResponse.status === 'NOT_FOUND') {
    await new Promise((r) => setTimeout(r, 1000));
    txResponse = await rpc.getTransaction(response.hash);
  }

  if (txResponse.status !== 'SUCCESS') {
    throw new Error('Transaction was not successful');
  }

  return response.hash;
}

export async function pollContractEvents(
  config: NetworkConfig,
  startLedger: number,
): Promise<{ events: ChainEvent[]; latestLedger: number }> {
  const rpc = getRpc(config);
  const latest = await rpc.getLatestLedger();
  const events: ChainEvent[] = [];

  const response = await rpc.getEvents({
    startLedger,
    filters: [
      {
        type: 'contract',
        contractIds: [config.registryContractId, config.escrowContractId],
      },
    ],
    limit: 50,
  });

  for (const evt of response.events ?? []) {
    const topics = evt.topic?.map((t) => scValToNative(t)) ?? [];
    const data = evt.value ? scValToNative(evt.value) : null;
    const topicKey = topics.join(':');

    let type: ChainEvent['type'] = 'contribution';
    let message = 'On-chain activity detected';

    if (topicKey.includes('camp') && topicKey.includes('created')) {
      type = 'campaign_created';
      message = `New campaign created ${JSON.stringify(data)}`;
    } else if (topicKey.includes('contrib')) {
      type = 'contribution';
      message = `Contribution received ${JSON.stringify(data)}`;
    } else if (topicKey.includes('deposit')) {
      type = 'deposit';
      message = `Deposit made ${JSON.stringify(data)}`;
    } else if (topicKey.includes('closed')) {
      type = 'campaign_closed';
      message = `Campaign closed ${JSON.stringify(data)}`;
    }

    events.push({
      id: evt.id ?? `${evt.ledger}-${topicKey}`,
      type,
      message,
      timestamp: new Date(),
      txHash: evt.txHash,
    });
  }

  return { events, latestLedger: latest.sequence };
}
