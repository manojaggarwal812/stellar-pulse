#![no_std]

use interfaces::{Campaign, RegistryError};
use soroban_sdk::{
    contract, contractimpl, contracttype, symbol_short, Address, Env, String,
};

pub use interfaces::Campaign as CampaignData;

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    EscrowContract,
    CampaignCount,
    Campaign(u64),
}

#[contract]
pub struct CampaignRegistry;

#[contractimpl]
impl CampaignRegistry {
    pub fn initialize(env: Env, admin: Address, escrow: Address) -> Result<(), RegistryError> {
        admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::EscrowContract, &escrow);
        env.storage().instance().set(&DataKey::CampaignCount, &0u64);
        Ok(())
    }

    pub fn create_campaign(
        env: Env,
        creator: Address,
        title: String,
        description: String,
        goal: i128,
    ) -> Result<u64, RegistryError> {
        creator.require_auth();
        if goal <= 0 {
            return Err(RegistryError::InvalidGoal);
        }

        let mut count: u64 = env
            .storage()
            .instance()
            .get(&DataKey::CampaignCount)
            .unwrap_or(0);
        count += 1;

        let campaign = Campaign {
            id: count,
            title: title.clone(),
            description: description.clone(),
            goal,
            raised: 0,
            creator: creator.clone(),
            active: true,
        };

        env.storage()
            .persistent()
            .set(&DataKey::Campaign(count), &campaign);
        env.storage()
            .instance()
            .set(&DataKey::CampaignCount, &count);

        env.events().publish(
            (symbol_short!("camp"), symbol_short!("created")),
            (count, creator, title, goal),
        );

        Ok(count)
    }

    pub fn get_campaign(env: Env, id: u64) -> Result<Campaign, RegistryError> {
        env.storage()
            .persistent()
            .get(&DataKey::Campaign(id))
            .ok_or(RegistryError::CampaignNotFound)
    }

    pub fn campaign_count(env: Env) -> u64 {
        env.storage()
            .instance()
            .get(&DataKey::CampaignCount)
            .unwrap_or(0)
    }

    pub fn is_active(env: Env, id: u64) -> Result<bool, RegistryError> {
        let campaign = Self::get_campaign(env, id)?;
        Ok(campaign.active)
    }

    pub fn record_contribution(
        env: Env,
        campaign_id: u64,
        contributor: Address,
        amount: i128,
    ) -> Result<Campaign, RegistryError> {
        let escrow: Address = env
            .storage()
            .instance()
            .get(&DataKey::EscrowContract)
            .ok_or(RegistryError::NotInitialized)?;
        escrow.require_auth();

        if amount <= 0 {
            return Err(RegistryError::InvalidAmount);
        }

        let mut campaign = Self::get_campaign(env.clone(), campaign_id)?;
        if !campaign.active {
            return Err(RegistryError::CampaignInactive);
        }

        campaign.raised += amount;
        if campaign.raised >= campaign.goal {
            campaign.active = false;
        }

        env.storage()
            .persistent()
            .set(&DataKey::Campaign(campaign_id), &campaign);

        env.events().publish(
            (symbol_short!("contrib"), symbol_short!("recv")),
            (campaign_id, contributor, amount, campaign.raised),
        );

        Ok(campaign)
    }

    pub fn close_campaign(
        env: Env,
        campaign_id: u64,
        caller: Address,
    ) -> Result<(), RegistryError> {
        caller.require_auth();
        let admin: Address = env
            .storage()
            .instance()
            .get(&DataKey::Admin)
            .ok_or(RegistryError::NotInitialized)?;

        let mut campaign = Self::get_campaign(env.clone(), campaign_id)?;
        if caller != campaign.creator && caller != admin {
            return Err(RegistryError::Unauthorized);
        }

        campaign.active = false;
        env.storage()
            .persistent()
            .set(&DataKey::Campaign(campaign_id), &campaign);

        env.events().publish(
            (symbol_short!("camp"), symbol_short!("closed")),
            (campaign_id, caller),
        );

        Ok(())
    }
}

mod test;
