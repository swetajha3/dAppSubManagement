#![cfg(test)]
use super::*;
use soroban_sdk::{testutils::Address as _, testutils::Ledger, Address, Env, String};

// ============ Test: Create Plan — Permissionless (anyone can create) ============

#[test]
fn test_create_plan_permissionless() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(SubscriptionContract, ());
    let client = SubscriptionContractClient::new(&env, &contract_id);

    let alice = Address::generate(&env);
    let bob = Address::generate(&env);

    // Alice creates a plan
    let plan_id_0 = client.create_plan(
        &alice,
        &String::from_str(&env, "Premium Plan"),
        &1_000_0000i128, // 1 XLM (7 decimals)
        &86400u64,       // 1 day interval
    );
    assert_eq!(plan_id_0, 0);

    // Bob creates a different plan
    let plan_id_1 = client.create_plan(
        &bob,
        &String::from_str(&env, "Basic Plan"),
        &500_0000i128,
        &3600u64,
    );
    assert_eq!(plan_id_1, 1);

    // Verify plan 0
    let plan0 = client.get_plan(&0);
    assert_eq!(plan0.creator, alice);
    assert_eq!(plan0.name, String::from_str(&env, "Premium Plan"));
    assert_eq!(plan0.price, 1_000_0000i128);
    assert_eq!(plan0.interval, 86400u64);

    // Verify plan 1
    let plan1 = client.get_plan(&1);
    assert_eq!(plan1.creator, bob);
    assert_eq!(plan1.name, String::from_str(&env, "Basic Plan"));
}

// ============ Test: Subscribe to Plan — Permissionless (anyone can subscribe) ============

#[test]
fn test_subscribe_permissionless() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(SubscriptionContract, ());
    let client = SubscriptionContractClient::new(&env, &contract_id);

    let creator = Address::generate(&env);
    let subscriber = Address::generate(&env);

    client.create_plan(
        &creator,
        &String::from_str(&env, "Monthly Plan"),
        &1_000_0000i128,
        &2592000u64, // 30 days
    );

    client.subscribe(&subscriber, &0);

    let status = client.is_subscribed(&subscriber, &0);
    assert!(status.is_subscribed);
    let now = env.ledger().timestamp();
    assert!(status.expiry > now);
    assert!(status.expiry <= now + 2592000u64 + 1);
}

// ============ Test: Auto-renewal on Charge — Subscriber must approve ============

#[test]
fn test_charge_renews_subscription() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(SubscriptionContract, ());
    let client = SubscriptionContractClient::new(&env, &contract_id);

    let creator = Address::generate(&env);
    let subscriber = Address::generate(&env);

    client.create_plan(
        &creator,
        &String::from_str(&env, "Weekly Plan"),
        &500_0000i128,
        &604800u64, // 7 days
    );

    // Subscribe
    client.subscribe(&subscriber, &0);
    let status_before = client.is_subscribed(&subscriber, &0);
    let expiry_before = status_before.expiry;

    // Advance time
    env.ledger().set_timestamp(expiry_before - 100);

    // Creator charges subscriber — subscriber's require_auth() means they approve
    client.charge(&subscriber, &0);

    let status_after = client.is_subscribed(&subscriber, &0);
    assert!(status_after.is_subscribed);
    // Expiry should be extended by interval (7 days = 604800 seconds)
    assert!(status_after.expiry >= expiry_before + 604800u64 - 101);
}

// ============ Test: Subscriber can Cancel Anytime ============

#[test]
fn test_cancel_subscription() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(SubscriptionContract, ());
    let client = SubscriptionContractClient::new(&env, &contract_id);

    let creator = Address::generate(&env);
    let subscriber = Address::generate(&env);

    client.create_plan(
        &creator,
        &String::from_str(&env, "Cancelable Plan"),
        &1000i128,
        &86400u64,
    );
    client.subscribe(&subscriber, &0);
    assert!(client.is_subscribed(&subscriber, &0).is_subscribed);

    client.cancel_subscription(&subscriber, &0);
    assert!(!client.is_subscribed(&subscriber, &0).is_subscribed);
}

// ============ Test: Get All Plans ============

#[test]
fn test_get_all_plans() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(SubscriptionContract, ());
    let client = SubscriptionContractClient::new(&env, &contract_id);

    let a = Address::generate(&env);
    let b = Address::generate(&env);
    let c = Address::generate(&env);

    client.create_plan(&a, &String::from_str(&env, "Plan A"), &100i128, &3600u64);
    client.create_plan(&b, &String::from_str(&env, "Plan B"), &200i128, &7200u64);
    client.create_plan(&c, &String::from_str(&env, "Plan C"), &300i128, &10800u64);

    let plans = client.get_all_plans();
    assert_eq!(plans.len(), 3);
}

// ============ Test: Get User Subscriptions ============

#[test]
fn test_get_user_subscriptions() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(SubscriptionContract, ());
    let client = SubscriptionContractClient::new(&env, &contract_id);

    let c1 = Address::generate(&env);
    let c2 = Address::generate(&env);
    let sub = Address::generate(&env);

    client.create_plan(&c1, &String::from_str(&env, "Plan 1"), &100i128, &3600u64);
    client.create_plan(&c2, &String::from_str(&env, "Plan 2"), &200i128, &7200u64);

    client.subscribe(&sub, &0);
    client.subscribe(&sub, &1);

    let subs = client.get_user_subscriptions(&sub);
    assert_eq!(subs.len(), 2);
}

// ============ Test: Get Creator Plans ============

#[test]
fn test_get_creator_plans() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(SubscriptionContract, ());
    let client = SubscriptionContractClient::new(&env, &contract_id);

    let alice = Address::generate(&env);
    let bob = Address::generate(&env);

    client.create_plan(
        &alice,
        &String::from_str(&env, "Alice Plan 1"),
        &100i128,
        &3600u64,
    );
    client.create_plan(
        &alice,
        &String::from_str(&env, "Alice Plan 2"),
        &200i128,
        &7200u64,
    );
    client.create_plan(
        &bob,
        &String::from_str(&env, "Bob Plan"),
        &300i128,
        &10800u64,
    );

    let alice_plans = client.get_creator_plans(&alice);
    assert_eq!(alice_plans.len(), 2);

    let bob_plans = client.get_creator_plans(&bob);
    assert_eq!(bob_plans.len(), 1);
}

// ============ Test: Re-subscribe After Expiry ============

#[test]
fn test_resubscribe_after_expiry() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(SubscriptionContract, ());
    let client = SubscriptionContractClient::new(&env, &contract_id);

    let creator = Address::generate(&env);
    let subscriber = Address::generate(&env);

    client.create_plan(
        &creator,
        &String::from_str(&env, "Short Plan"),
        &100i128,
        &1u64, // 1 second
    );

    client.subscribe(&subscriber, &0);
    assert!(client.is_subscribed(&subscriber, &0).is_subscribed);

    // Expire
    env.ledger().set_timestamp(1_000_000);

    assert!(!client.is_subscribed(&subscriber, &0).is_subscribed);

    // Re-subscribe
    client.subscribe(&subscriber, &0);
    assert!(client.is_subscribed(&subscriber, &0).is_subscribed);
}

// ============ Test: Multiple Subscribers Same Plan ============

#[test]
fn test_multiple_subscribers_same_plan() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(SubscriptionContract, ());
    let client = SubscriptionContractClient::new(&env, &contract_id);

    let creator = Address::generate(&env);
    let s1 = Address::generate(&env);
    let s2 = Address::generate(&env);
    let s3 = Address::generate(&env);

    client.create_plan(
        &creator,
        &String::from_str(&env, "Popular Plan"),
        &500i128,
        &86400u64,
    );

    client.subscribe(&s1, &0);
    client.subscribe(&s2, &0);
    client.subscribe(&s3, &0);

    assert!(client.is_subscribed(&s1, &0).is_subscribed);
    assert!(client.is_subscribed(&s2, &0).is_subscribed);
    assert!(client.is_subscribed(&s3, &0).is_subscribed);
}

// ============ Test: Plan Not Found Panic ============

#[test]
#[should_panic(expected = "plan not found")]
fn test_plan_not_found() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(SubscriptionContract, ());
    let client = SubscriptionContractClient::new(&env, &contract_id);
    client.get_plan(&999);
}

// ============ Test: Subscriber Count ============

#[test]
fn test_subscriber_count() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(SubscriptionContract, ());
    let client = SubscriptionContractClient::new(&env, &contract_id);

    let creator = Address::generate(&env);
    let s1 = Address::generate(&env);
    let s2 = Address::generate(&env);

    client.create_plan(
        &creator,
        &String::from_str(&env, "Community Plan"),
        &100i128,
        &3600u64,
    );

    assert_eq!(client.get_subscriber_count(&0), 0);

    client.subscribe(&s1, &0);
    assert_eq!(client.get_subscriber_count(&0), 1);

    client.subscribe(&s2, &0);
    assert_eq!(client.get_subscriber_count(&0), 2);

    client.cancel_subscription(&s1, &0);
    assert_eq!(client.get_subscriber_count(&0), 1);
}

// ============ Test: Subscriber Can Have Multiple Subscriptions ============

#[test]
fn test_subscriber_multiple_plan_subscriptions() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(SubscriptionContract, ());
    let client = SubscriptionContractClient::new(&env, &contract_id);

    let c1 = Address::generate(&env);
    let c2 = Address::generate(&env);
    let subscriber = Address::generate(&env);

    client.create_plan(
        &c1,
        &String::from_str(&env, "Streaming"),
        &1000i128,
        &86400u64,
    );
    client.create_plan(&c2, &String::from_str(&env, "Storage"), &500i128, &86400u64);

    client.subscribe(&subscriber, &0);
    client.subscribe(&subscriber, &1);

    assert!(client.is_subscribed(&subscriber, &0).is_subscribed);
    assert!(client.is_subscribed(&subscriber, &1).is_subscribed);
}
