#![cfg(test)]

use super::*;
use campaign_registry::CampaignRegistry;
use soroban_sdk::{testutils::Address as _, Address, Env, String};

fn setup_linked_contracts() -> (Env, Address, Address, Address, Address) {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let contributor = Address::generate(&env);

    let registry_id = env.register(CampaignRegistry, ());
    let registry = campaign_registry::CampaignRegistryClient::new(&env, &registry_id);

    let escrow_id = env.register(EscrowVault, ());
    let escrow = EscrowVaultClient::new(&env, &escrow_id);

    registry.initialize(&admin, &escrow_id);
    escrow.initialize(&admin, &registry_id);

    registry.create_campaign(
        &creator,
        &String::from_str(&env, "Solar Panels"),
        &String::from_str(&env, "Install community solar"),
        &10_000,
    );

    (env, admin, creator, contributor, escrow_id)
}

#[test]
fn test_inter_contract_contribution() {
    let (env, _, _, contributor, escrow_id) = setup_linked_contracts();
    let escrow = EscrowVaultClient::new(&env, &escrow_id);

    let raised = escrow.contribute(&contributor, &1, &3_000);
    assert_eq!(raised, 3_000);
    assert_eq!(escrow.get_total_deposited(), 3_000);
    assert_eq!(escrow.get_campaign_raised(&1), 3_000);
}

#[test]
fn test_multiple_contributions_accumulate() {
    let (env, _, _, contributor, escrow_id) = setup_linked_contracts();
    let escrow = EscrowVaultClient::new(&env, &escrow_id);

    escrow.contribute(&contributor, &1, &2_000);
    let raised = escrow.contribute(&contributor, &1, &1_500);
    assert_eq!(raised, 3_500);
    assert_eq!(escrow.get_total_deposited(), 3_500);
}

#[test]
#[should_panic]
fn test_zero_amount_rejected() {
    let (env, _, _, contributor, escrow_id) = setup_linked_contracts();
    let escrow = EscrowVaultClient::new(&env, &escrow_id);
    escrow.contribute(&contributor, &1, &0);
}
