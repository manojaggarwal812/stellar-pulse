#![no_std]

use interfaces::CampaignRegistryClient;
use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, symbol_short, Address, Env,
};

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Registry,
    Admin,
    TotalDeposited,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
pub enum Error {
    NotInitialized = 1,
    InvalidAmount = 2,
    CampaignInactive = 3,
    RegistryError = 4,
}

#[contract]
pub struct EscrowVault;

#[contractimpl]
impl EscrowVault {
    pub fn initialize(env: Env, admin: Address, registry: Address) -> Result<(), Error> {
        admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Registry, &registry);
        env.storage().instance().set(&DataKey::TotalDeposited, &0i128);
        Ok(())
    }

    pub fn contribute(
        env: Env,
        contributor: Address,
        campaign_id: u64,
        amount: i128,
    ) -> Result<i128, Error> {
        contributor.require_auth();

        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }

        let registry: Address = env
            .storage()
            .instance()
            .get(&DataKey::Registry)
            .ok_or(Error::NotInitialized)?;

        let registry_client = CampaignRegistryClient::new(&env, &registry);

        let active = registry_client
            .try_is_active(&campaign_id)
            .map_err(|_| Error::RegistryError)?
            .map_err(|_| Error::CampaignInactive)?;
        if !active {
            return Err(Error::CampaignInactive);
        }

        let updated = registry_client
            .try_record_contribution(&campaign_id, &contributor, &amount)
            .map_err(|_| Error::RegistryError)?
            .map_err(|_| Error::RegistryError)?;

        let total: i128 = env
            .storage()
            .instance()
            .get(&DataKey::TotalDeposited)
            .unwrap_or(0);
        env.storage()
            .instance()
            .set(&DataKey::TotalDeposited, &(total + amount));

        env.events().publish(
            (symbol_short!("deposit"), symbol_short!("made")),
            (campaign_id, contributor, amount, updated.raised),
        );

        Ok(updated.raised)
    }

    pub fn get_total_deposited(env: Env) -> i128 {
        env.storage()
            .instance()
            .get(&DataKey::TotalDeposited)
            .unwrap_or(0)
    }

    pub fn get_registry(env: Env) -> Result<Address, Error> {
        env.storage()
            .instance()
            .get(&DataKey::Registry)
            .ok_or(Error::NotInitialized)
    }

    pub fn get_campaign_raised(env: Env, campaign_id: u64) -> Result<i128, Error> {
        let registry: Address = env
            .storage()
            .instance()
            .get(&DataKey::Registry)
            .ok_or(Error::NotInitialized)?;

        let registry_client = CampaignRegistryClient::new(&env, &registry);
        let campaign = registry_client
            .try_get_campaign(&campaign_id)
            .map_err(|_| Error::RegistryError)?
            .map_err(|_| Error::RegistryError)?;
        Ok(campaign.raised)
    }
}

mod test;
