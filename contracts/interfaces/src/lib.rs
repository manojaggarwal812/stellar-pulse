#![no_std]

use soroban_sdk::{contractclient, contracterror, contracttype, Address, Env, String};

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Campaign {
    pub id: u64,
    pub title: String,
    pub description: String,
    pub goal: i128,
    pub raised: i128,
    pub creator: Address,
    pub active: bool,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
pub enum RegistryError {
    NotInitialized = 1,
    Unauthorized = 2,
    CampaignNotFound = 3,
    CampaignInactive = 4,
    InvalidGoal = 5,
    InvalidAmount = 6,
}

#[contractclient(name = "CampaignRegistryClient")]
pub trait CampaignRegistryInterface {
    fn is_active(env: Env, id: u64) -> Result<bool, RegistryError>;
    fn record_contribution(
        env: Env,
        campaign_id: u64,
        contributor: Address,
        amount: i128,
    ) -> Result<Campaign, RegistryError>;
    fn get_campaign(env: Env, id: u64) -> Result<Campaign, RegistryError>;
}
