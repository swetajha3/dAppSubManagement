"use client";

import {
  Contract,
  Networks,
  TransactionBuilder,
  Keypair,
  xdr,
  Address,
  nativeToScVal,
  scValToNative,
  rpc,
} from "@stellar/stellar-sdk";
import {
  isConnected,
  getAddress,
  signTransaction,
  setAllowed,
  isAllowed,
  requestAccess,
} from "@stellar/freighter-api";

// ============================================================
// CONSTANTS — Update with your deployed contract address
// ============================================================

export const CONTRACT_ADDRESS = "CDJVMAX34YRCQ5JFC6SIOQOVSUY6XWEFYJOLF3SBCKU7CMI3IAP6HPWN";

export const NETWORK_PASSPHRASE = Networks.TESTNET;
export const RPC_URL = "https://soroban-testnet.stellar.org";
export const HORIZON_URL = "https://horizon-testnet.stellar.org";
export const NETWORK = "TESTNET";

// ============================================================
// RPC Server Instance
// ============================================================

const server = new rpc.Server(RPC_URL);

// ============================================================
// Wallet Helpers
// ============================================================

export async function checkConnection(): Promise<boolean> {
  const result = await isConnected();
  return result.isConnected;
}

export async function connectWallet(): Promise<string> {
  const connResult = await isConnected();
  if (!connResult.isConnected) {
    throw new Error("Freighter extension is not installed or not available.");
  }
  const allowedResult = await isAllowed();
  if (!allowedResult.isAllowed) {
    await setAllowed();
    await requestAccess();
  }
  const { address } = await getAddress();
  if (!address) {
    throw new Error("Could not retrieve wallet address from Freighter.");
  }
  return address;
}

export async function getWalletAddress(): Promise<string | null> {
  try {
    const connResult = await isConnected();
    if (!connResult.isConnected) return null;
    const allowedResult = await isAllowed();
    if (!allowedResult.isAllowed) return null;
    const { address } = await getAddress();
    return address || null;
  } catch {
    return null;
  }
}

// ============================================================
// Contract Interaction Helpers
// ============================================================

export async function callContract(
  method: string,
  params: xdr.ScVal[] = [],
  caller: string,
  sign: boolean = true
) {
  const contract = new Contract(CONTRACT_ADDRESS);
  const account = await server.getAccount(caller);

  const tx = new TransactionBuilder(account, {
    fee: "100",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...params))
    .setTimeout(30)
    .build();

  const simulated = await server.simulateTransaction(tx);

  if (rpc.Api.isSimulationError(simulated)) {
    throw new Error(
      `Simulation failed: ${(simulated as rpc.Api.SimulateTransactionErrorResponse).error}`
    );
  }

  if (!sign) return simulated;

  const prepared = rpc.assembleTransaction(tx, simulated).build();

  const { signedTxXdr } = await signTransaction(prepared.toXDR(), {
    networkPassphrase: NETWORK_PASSPHRASE,
  });

  const txToSubmit = TransactionBuilder.fromXDR(signedTxXdr, NETWORK_PASSPHRASE);
  const result = await server.sendTransaction(txToSubmit);

  if (result.status === "ERROR") {
    throw new Error(`Transaction submission failed: ${result.status}`);
  }

  let getResult = await server.getTransaction(result.hash);
  while (getResult.status === "NOT_FOUND") {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    getResult = await server.getTransaction(result.hash);
  }

  if (getResult.status === "FAILED") {
    throw new Error("Transaction failed on chain.");
  }

  return getResult;
}

export async function readContract(
  method: string,
  params: xdr.ScVal[] = [],
  caller?: string
) {
  const account = caller || Keypair.random().publicKey();
  const sim = await callContract(method, params, account, false);
  if (
    rpc.Api.isSimulationSuccess(sim as rpc.Api.SimulateTransactionResponse) &&
    (sim as rpc.Api.SimulateTransactionSuccessResponse).result
  ) {
    return scValToNative(
      (sim as rpc.Api.SimulateTransactionSuccessResponse).result!.retval
    );
  }
  return null;
}

// ============================================================
// ScVal Conversion Helpers
// ============================================================

export function toScValString(value: string): xdr.ScVal {
  return nativeToScVal(value, { type: "string" });
}

export function toScValU32(value: number): xdr.ScVal {
  return nativeToScVal(value, { type: "u32" });
}

export function toScValU64(value: bigint): xdr.ScVal {
  return nativeToScVal(value, { type: "u64" });
}

export function toScValI128(value: bigint): xdr.ScVal {
  return nativeToScVal(value, { type: "i128" });
}

export function toScValAddress(address: string): xdr.ScVal {
  return new Address(address).toScVal();
}

export function toScValBool(value: boolean): xdr.ScVal {
  return nativeToScVal(value, { type: "bool" });
}

// ============================================================
// SubscriptionContract — Contract Methods
// ============================================================

export interface Plan {
  creator: string;
  name: string;
  price: string;
  interval: string;
}

export interface Subscription {
  plan_id: number;
  subscriber: string;
  expiry: string;
}

export interface SubscriptionStatus {
  is_subscribed: boolean;
  expiry: string;
}

/** Create a new subscription plan — PERMISSIONLESS: anyone can create */
export async function createPlan(
  caller: string,
  name: string,
  price: bigint,
  intervalDays: number
) {
  const intervalSeconds = BigInt(intervalDays * 24 * 60 * 60);
  return callContract(
    "create_plan",
    [
      toScValAddress(caller),
      toScValString(name),
      toScValI128(price),
      toScValU64(intervalSeconds),
    ],
    caller,
    true
  );
}

/** Subscribe to a plan — PERMISSIONLESS: anyone can subscribe */
export async function subscribe(caller: string, planId: number) {
  return callContract(
    "subscribe",
    [toScValAddress(caller), toScValU32(planId)],
    caller,
    true
  );
}

/** Charge a subscriber — Plan creator charges a subscriber (subscriber approves) */
export async function charge(caller: string, planId: number) {
  return callContract(
    "charge",
    [toScValAddress(caller), toScValU32(planId)],
    caller,
    true
  );
}

/** Cancel subscription — Subscriber can cancel anytime */
export async function cancelSubscription(caller: string, planId: number) {
  return callContract(
    "cancel_subscription",
    [toScValAddress(caller), toScValU32(planId)],
    caller,
    true
  );
}

/** Get a plan by ID */
export async function getPlan(planId: number, caller?: string): Promise<Plan | null> {
  const result = await readContract("get_plan", [toScValU32(planId)], caller);
  if (result && typeof result === "object") {
    return result as unknown as Plan;
  }
  return null;
}

/** Get all plans */
export async function getAllPlans(caller?: string): Promise<Plan[]> {
  const result = await readContract("get_all_plans", [], caller);
  if (Array.isArray(result)) return result as unknown as Plan[];
  return [];
}

/** Get plans created by a specific creator */
export async function getCreatorPlans(creator: string, caller?: string): Promise<Plan[]> {
  const result = await readContract("get_creator_plans", [toScValAddress(creator)], caller);
  if (Array.isArray(result)) return result as unknown as Plan[];
  return [];
}

/** Get all subscriptions for a user */
export async function getUserSubscriptions(
  subscriber: string,
  caller?: string
): Promise<Subscription[]> {
  const result = await readContract("get_user_subscriptions", [toScValAddress(subscriber)], caller);
  if (Array.isArray(result)) return result as unknown as Subscription[];
  return [];
}

/** Check if a user is subscribed to a plan */
export async function isSubscribed(
  subscriber: string,
  planId: number,
  caller?: string
): Promise<SubscriptionStatus | null> {
  const result = await readContract(
    "is_subscribed",
    [toScValAddress(subscriber), toScValU32(planId)],
    caller
  );
  if (result && typeof result === "object") {
    return result as unknown as SubscriptionStatus;
  }
  return null;
}

/** Get subscriber count for a plan */
export async function getSubscriberCount(planId: number, caller?: string): Promise<number> {
  const result = await readContract("get_subscriber_count", [toScValU32(planId)], caller);
  return typeof result === "number" ? result : 0;
}

export { nativeToScVal, scValToNative, Address, xdr };
