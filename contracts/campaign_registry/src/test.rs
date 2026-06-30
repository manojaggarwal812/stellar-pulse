#![cfg(test)]

use super::*;
use soroban_sdk::{testutils::Address as _, Address, Env, String};

fn setup_env() -> (Env, Address, Address, Address, Address) {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let escrow = Address::generate(&env);
    let creator = Address::generate(&env);
    let contributor = Address::generate(&env);

    (env, admin, escrow, creator, contributor)
}

#[test]
fn test_initialize_and_create_campaign() {
    let (env, admin, escrow, creator, _) = setup_env();
    let registry_id = env.register(CampaignRegistry, ());
    let client = CampaignRegistryClient::new(&env, &registry_id);

    client.initialize(&admin, &escrow);
    assert_eq!(client.campaign_count(), 0);

    let id = client.create_campaign(
        &creator,
        &String::from_str(&env, "Save the Reef"),
        &String::from_str(&env, "Ocean conservation initiative"),
        &10_000,
    );

    assert_eq!(id, 1);
    assert_eq!(client.campaign_count(), 1);

    let campaign = client.get_campaign(&1);
    assert_eq!(campaign.title, String::from_str(&env, "Save the Reef"));
    assert_eq!(campaign.goal, 10_000);
    assert_eq!(campaign.raised, 0);
    assert!(campaign.active);
}

#[test]
fn test_record_contribution_via_escrow() {
    let (env, admin, escrow, creator, contributor) = setup_env();
    let registry_id = env.register(CampaignRegistry, ());
    let registry = CampaignRegistryClient::new(&env, &registry_id);

    registry.initialize(&admin, &escrow);
    registry.create_campaign(
        &creator,
        &String::from_str(&env, "Community Garden"),
        &String::from_str(&env, "Build a local garden"),
        &5_000,
    );

    let updated = registry.record_contribution(&1, &contributor, &2_500);
    assert_eq!(updated.raised, 2_500);
    assert!(updated.active);

    let completed = registry.record_contribution(&1, &contributor, &2_500);
    assert_eq!(completed.raised, 5_000);
    assert!(!completed.active);
}

#[test]
#[should_panic]
fn test_invalid_goal_rejected() {
    let (env, admin, escrow, creator, _) = setup_env();
    let registry_id = env.register(CampaignRegistry, ());
    let client = CampaignRegistryClient::new(&env, &registry_id);

    client.initialize(&admin, &escrow);
    client.create_campaign(
        &creator,
        &String::from_str(&env, "Bad Goal"),
        &String::from_str(&env, "Should fail"),
        &0,
    );
}

#[test]
fn test_close_campaign_by_creator() {
    let (env, admin, escrow, creator, _) = setup_env();
    let registry_id = env.register(CampaignRegistry, ());
    let client = CampaignRegistryClient::new(&env, &registry_id);

    client.initialize(&admin, &escrow);
    client.create_campaign(
        &creator,
        &String::from_str(&env, "Art Fund"),
        &String::from_str(&env, "Support local artists"),
        &3_000,
    );

    client.close_campaign(&1, &creator);
    let campaign = client.get_campaign(&1);
    assert!(!campaign.active);
}
