#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, String, Vec};

#[contracttype]
#[derive(Clone)]
pub struct Plan {
    pub creator: Address,
    pub name: String,
    pub price: i128,
    pub interval: u64,
}

#[contracttype]
#[derive(Clone)]
pub struct Subscription {
    pub plan_id: u32,
    pub expiry: u64,
    pub auto_renew: bool,
}

#[contracttype]
#[derive(Clone)]
pub struct SubscriptionStatus {
    pub is_subscribed: bool,
    pub expiry: u64,
}

#[contracttype]
pub enum DataKey {
    Plans,
    Subscriptions(Address, u32),
    UserSubscriptions(Address),
    CreatorPlans(Address),
    PlanSubscriberCount(u32),
}

#[contract]
pub struct SubscriptionContract;

#[contractimpl]
impl SubscriptionContract {
    pub fn create_plan(
        env: Env,
        creator: Address,
        name: String,
        price: i128,
        interval: u64,
    ) -> u32 {
        creator.require_auth();

        let mut plans: Vec<Plan> = env
            .storage()
            .instance()
            .get(&DataKey::Plans)
            .unwrap_or_else(|| Vec::new(&env));

        let plan_id = plans.len();

        let plan = Plan {
            creator: creator.clone(),
            name,
            price,
            interval,
        };
        plans.push_back(plan);
        env.storage().instance().set(&DataKey::Plans, &plans);

        let mut creator_plans: Vec<u32> = env
            .storage()
            .instance()
            .get(&DataKey::CreatorPlans(creator.clone()))
            .unwrap_or_else(|| Vec::new(&env));
        creator_plans.push_back(plan_id);
        env.storage()
            .instance()
            .set(&DataKey::CreatorPlans(creator), &creator_plans);

        env.storage()
            .instance()
            .set(&DataKey::PlanSubscriberCount(plan_id), &0u32);

        plan_id
    }

    pub fn subscribe(env: Env, subscriber: Address, plan_id: u32) {
        subscriber.require_auth();

        let plans: Vec<Plan> = env
            .storage()
            .instance()
            .get(&DataKey::Plans)
            .unwrap_or_else(|| Vec::new(&env));

        let plan = plans.get(plan_id).expect("plan not found");
        let current_time = env.ledger().timestamp();
        let expiry = current_time + plan.interval;

        let subscription = Subscription {
            plan_id,
            expiry,
            auto_renew: true,
        };
        env.storage().instance().set(
            &DataKey::Subscriptions(subscriber.clone(), plan_id),
            &subscription,
        );

        let mut user_subs: Vec<u32> = env
            .storage()
            .instance()
            .get(&DataKey::UserSubscriptions(subscriber.clone()))
            .unwrap_or_else(|| Vec::new(&env));
        if !user_subs.contains(&plan_id) {
            user_subs.push_back(plan_id);
        }
        env.storage()
            .instance()
            .set(&DataKey::UserSubscriptions(subscriber), &user_subs);

        let count: u32 = env
            .storage()
            .instance()
            .get(&DataKey::PlanSubscriberCount(plan_id))
            .unwrap_or(0);
        env.storage()
            .instance()
            .set(&DataKey::PlanSubscriberCount(plan_id), &(count + 1));
    }

    pub fn cancel_subscription(env: Env, subscriber: Address, plan_id: u32) {
        subscriber.require_auth();

        env.storage()
            .instance()
            .remove(&DataKey::Subscriptions(subscriber.clone(), plan_id));

        let mut user_subs: Vec<u32> = env
            .storage()
            .instance()
            .get(&DataKey::UserSubscriptions(subscriber.clone()))
            .unwrap_or_else(|| Vec::new(&env));
        let mut idx_to_remove: Option<u32> = None;
        for i in 0..user_subs.len() {
            if user_subs.get(i).unwrap() == plan_id {
                idx_to_remove = Some(i);
                break;
            }
        }
        if let Some(idx) = idx_to_remove {
            user_subs.remove(idx);
        }
        env.storage()
            .instance()
            .set(&DataKey::UserSubscriptions(subscriber), &user_subs);

        let count: u32 = env
            .storage()
            .instance()
            .get(&DataKey::PlanSubscriberCount(plan_id))
            .unwrap_or(1);
        if count > 0 {
            env.storage()
                .instance()
                .set(&DataKey::PlanSubscriberCount(plan_id), &(count - 1));
        }
    }

    pub fn charge(env: Env, subscriber: Address, plan_id: u32) {
        subscriber.require_auth();

        let plans: Vec<Plan> = env
            .storage()
            .instance()
            .get(&DataKey::Plans)
            .unwrap_or_else(|| Vec::new(&env));

        let plan = plans.get(plan_id).expect("plan not found");

        let mut sub: Subscription = env
            .storage()
            .instance()
            .get(&DataKey::Subscriptions(subscriber.clone(), plan_id))
            .unwrap_or(Subscription {
                plan_id,
                expiry: 0,
                auto_renew: true,
            });

        let current_time = env.ledger().timestamp();
        let new_expiry = if sub.expiry > current_time {
            sub.expiry + plan.interval
        } else {
            current_time + plan.interval
        };

        sub.expiry = new_expiry;
        env.storage()
            .instance()
            .set(&DataKey::Subscriptions(subscriber, plan_id), &sub);
    }

    pub fn get_plan(env: Env, plan_id: u32) -> Plan {
        let plans: Vec<Plan> = env
            .storage()
            .instance()
            .get(&DataKey::Plans)
            .unwrap_or_else(|| Vec::new(&env));
        plans.get(plan_id).expect("plan not found")
    }

    pub fn is_subscribed(env: Env, subscriber: Address, plan_id: u32) -> SubscriptionStatus {
        let current_time = env.ledger().timestamp();
        if let Some(sub) = env
            .storage()
            .instance()
            .get::<_, Subscription>(&DataKey::Subscriptions(subscriber, plan_id))
        {
            if sub.expiry > current_time {
                return SubscriptionStatus {
                    is_subscribed: true,
                    expiry: sub.expiry,
                };
            }
        }
        SubscriptionStatus {
            is_subscribed: false,
            expiry: 0,
        }
    }

    pub fn get_all_plans(env: Env) -> Vec<Plan> {
        env.storage()
            .instance()
            .get(&DataKey::Plans)
            .unwrap_or_else(|| Vec::new(&env))
    }

    pub fn get_user_subscriptions(env: Env, user: Address) -> Vec<Subscription> {
        let plan_ids: Vec<u32> = env
            .storage()
            .instance()
            .get(&DataKey::UserSubscriptions(user.clone()))
            .unwrap_or_else(|| Vec::new(&env));

        let mut subs = Vec::new(&env);
        for plan_id in plan_ids.iter() {
            if let Some(sub) = env
                .storage()
                .instance()
                .get::<_, Subscription>(&DataKey::Subscriptions(user.clone(), plan_id))
            {
                subs.push_back(sub);
            }
        }
        subs
    }

    pub fn get_creator_plans(env: Env, creator: Address) -> Vec<Plan> {
        let plan_ids: Vec<u32> = env
            .storage()
            .instance()
            .get(&DataKey::CreatorPlans(creator))
            .unwrap_or_else(|| Vec::new(&env));

        let all_plans: Vec<Plan> = env
            .storage()
            .instance()
            .get(&DataKey::Plans)
            .unwrap_or_else(|| Vec::new(&env));

        let mut plans = Vec::new(&env);
        for id in plan_ids.iter() {
            if let Some(plan) = all_plans.get(id) {
                plans.push_back(plan);
            }
        }
        plans
    }

    pub fn get_subscriber_count(env: Env, plan_id: u32) -> u32 {
        env.storage()
            .instance()
            .get(&DataKey::PlanSubscriberCount(plan_id))
            .unwrap_or(0)
    }
}

mod test;
