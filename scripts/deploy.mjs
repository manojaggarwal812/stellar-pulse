#!/usr/bin/env node
/**
 * Deploy StellarPulse contracts to Stellar Testnet and update frontend config.
 *
 * Prerequisites:
 *   - stellar CLI installed and configured (stellar network use testnet)
 *   - Funded testnet identity: stellar keys generate deployer --fund
 *
 * Usage: npm run deploy
 */

import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const configPath = join(root, 'frontend', 'public', 'contracts.json');
const deploymentPath = join(root, 'deployment.json');

function run(cmd) {
  console.log(`> ${cmd}`);
  return execSync(cmd, { cwd: root, encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'] }).trim();
}

function extractContractId(output) {
  const match = output.match(/C[A-Z0-9]{55}/);
  if (!match) throw new Error(`Could not parse contract ID from:\n${output}`);
  return match[0];
}

console.log('Building contracts...');
run('stellar contract build');

console.log('Deploying CampaignRegistry...');
const registryOut = run(
  'stellar contract deploy --wasm target/wasm32v1-none/release/campaign_registry.wasm --source deployer --network testnet',
);
const registryId = extractContractId(registryOut);
console.log(`Registry deployed: ${registryId}`);

console.log('Deploying EscrowVault...');
const escrowOut = run(
  'stellar contract deploy --wasm target/wasm32v1-none/release/escrow_vault.wasm --source deployer --network testnet',
);
const escrowId = extractContractId(escrowOut);
console.log(`Escrow deployed: ${escrowId}`);

console.log('Initializing contracts...');
run(
  `stellar contract invoke --id ${registryId} --source deployer --network testnet -- initialize --admin deployer --escrow ${escrowId}`,
);
run(
  `stellar contract invoke --id ${escrowId} --source deployer --network testnet -- initialize --admin deployer --registry ${registryId}`,
);

console.log('Creating sample campaign...');
const createOut = run(
  `stellar contract invoke --id ${registryId} --source deployer --network testnet -- create_campaign --creator deployer --title "StellarPulse Launch" --description "First campaign on StellarPulse" --goal 5000`,
);
console.log(createOut);

console.log('Recording sample contribution via escrow (inter-contract)...');
const contribOut = run(
  `stellar contract invoke --id ${escrowId} --source deployer --network testnet -- contribute --contributor deployer --campaign_id 1 --amount 500`,
);
console.log(contribOut);

const config = JSON.parse(readFileSync(configPath, 'utf8'));
config.registryContractId = registryId;
config.escrowContractId = escrowId;
writeFileSync(configPath, JSON.stringify(config, null, 2));

const deployment = {
  network: 'testnet',
  deployedAt: new Date().toISOString(),
  registryContractId: registryId,
  escrowContractId: escrowId,
  sampleTxNote: 'Run stellar tx list or check explorer for latest contribute tx hash',
  explorerRegistry: `https://stellar.expert/explorer/testnet/contract/${registryId}`,
  explorerEscrow: `https://stellar.expert/explorer/testnet/contract/${escrowId}`,
};
writeFileSync(deploymentPath, JSON.stringify(deployment, null, 2));

console.log('\nDeployment complete!');
console.log(JSON.stringify(deployment, null, 2));
console.log(`\nUpdated ${configPath}`);
