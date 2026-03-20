"use client";

import { useState, useCallback, useEffect } from "react";
import {
  getAllPlans,
  getUserSubscriptions,
  getCreatorPlans,
  createPlan,
  subscribe,
  charge,
  cancelSubscription,
  isSubscribed,
  getPlan,
  getSubscriberCount,
  Plan,
  Subscription,
  SubscriptionStatus,
  CONTRACT_ADDRESS,
} from "@/hooks/contract";
import { AnimatedCard } from "@/components/ui/animated-card";
import { Spotlight } from "@/components/ui/spotlight";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// ── Icons ────────────────────────────────────────────────────

function SpinnerIcon() {
  return (
    <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function CreditCardIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="14" x="2" y="5" rx="2" />
      <line x1="2" y1="10" x2="22" y2="10" />
    </svg>
  );
}

function ZapIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

// ── Styled Input ─────────────────────────────────────────────

function Input({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-2">
      <label className="block text-[11px] font-medium uppercase tracking-wider text-white/30">
        {label}
      </label>
      <div className="group rounded-xl border border-white/[0.06] bg-white/[0.02] p-px transition-all focus-within:border-[#7c6cf0]/30 focus-within:shadow-[0_0_20px_rgba(124,108,240,0.08)]">
        <input
          {...props}
          className="w-full rounded-[11px] bg-transparent px-4 py-3 font-mono text-sm text-white/90 placeholder:text-white/15 outline-none"
        />
      </div>
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────

function formatInterval(secondsStr: string): string {
  const secs = Number(secondsStr);
  if (secs >= 86400 * 30) return `${Math.round(secs / (86400 * 30))} month${secs >= 86400 * 60 ? "s" : ""}`;
  if (secs >= 86400) return `${Math.round(secs / 86400)} day${secs >= 172800 ? "s" : ""}`;
  if (secs >= 3600) return `${Math.round(secs / 3600)} hour${secs >= 7200 ? "s" : ""}`;
  return `${secs}s`;
}

function formatPrice(priceStr: string): string {
  const price = Number(priceStr);
  const stroops = 10_000_000;
  if (price >= stroops) return `${(price / stroops).toFixed(2)} XLM`;
  return `${price} stroops`;
}

function formatExpiry(expiryStr: string): string {
  const expiry = Number(expiryStr);
  if (!expiry || expiry === 0) return "Inactive";
  const now = Math.floor(Date.now() / 1000);
  if (expiry < now) return "Expired";
  const diff = expiry - now;
  if (diff >= 86400 * 30) return `~${Math.round(diff / (86400 * 30))} month${diff >= 5184000 ? "s" : ""} left`;
  if (diff >= 86400) return `~${Math.round(diff / 86400)} day${diff >= 172800 ? "s" : ""} left`;
  if (diff >= 3600) return `~${Math.round(diff / 3600)} hour${diff >= 7200 ? "s" : ""} left`;
  return `~${diff}s left`;
}

function truncate(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

// ── Main Component ───────────────────────────────────────────

type Tab = "browse" | "create" | "myplans" | "mysubs";

interface ContractUIProps {
  walletAddress: string | null;
  onConnect: () => void;
  isConnecting: boolean;
}

export default function ContractUI({ walletAddress, onConnect, isConnecting }: ContractUIProps) {
  const [activeTab, setActiveTab] = useState<Tab>("browse");
  const [error, setError] = useState<string | null>(null);
  const [txStatus, setTxStatus] = useState<string | null>(null);

  // Browse state
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subStatus, setSubStatus] = useState<Record<number, SubscriptionStatus>>({});
  const [subCounts, setSubCounts] = useState<Record<number, number>>({});
  const [isLoadingPlans, setIsLoadingPlans] = useState(false);
  const [subscribing, setSubscribing] = useState<number | null>(null);

  // Create plan state
  const [createName, setCreateName] = useState("");
  const [createPrice, setCreatePrice] = useState("");
  const [createInterval, setCreateInterval] = useState("30");
  const [isCreating, setIsCreating] = useState(false);

  // My subs state
  const [mySubs, setMySubs] = useState<(Subscription & { plan?: Plan })[]>([]);
  const [isLoadingSubs, setIsLoadingSubs] = useState(false);
  const [cancelling, setCancelling] = useState<number | null>(null);
  const [charging, setCharging] = useState<number | null>(null);

  // My plans state
  const [myPlans, setMyPlans] = useState<Plan[]>([]);
  const [isLoadingMyPlans, setIsLoadingMyPlans] = useState(false);

  // Load plans
  const loadPlans = useCallback(async () => {
    setIsLoadingPlans(true);
    try {
      const allPlans = await getAllPlans(walletAddress || undefined);
      setPlans(allPlans);

      const statuses: Record<number, SubscriptionStatus> = {};
      const counts: Record<number, number> = {};
      await Promise.all(
        allPlans.map(async (p, i) => {
          const [status, count] = await Promise.all([
            walletAddress ? isSubscribed(walletAddress, i, walletAddress) : Promise.resolve(null),
            getSubscriberCount(i, walletAddress || undefined),
          ]);
          if (status) statuses[i] = status;
          counts[i] = count;
        })
      );
      setSubStatus(statuses);
      setSubCounts(counts);
    } catch {
      // ignore
    } finally {
      setIsLoadingPlans(false);
    }
  }, [walletAddress]);

  // Load my subscriptions
  const loadMySubs = useCallback(async () => {
    if (!walletAddress) return;
    setIsLoadingSubs(true);
    try {
      const subs = await getUserSubscriptions(walletAddress, walletAddress);
      const allPlans = await getAllPlans(walletAddress);
      const enriched = await Promise.all(
        subs.map(async (s) => {
          const plan = allPlans[s.plan_id] || (await getPlan(s.plan_id, walletAddress));
          return { ...s, plan: plan || undefined };
        })
      );
      setMySubs(enriched);
    } catch {
      // ignore
    } finally {
      setIsLoadingSubs(false);
    }
  }, [walletAddress]);

  // Load my plans — filter all plans by creator address
  const loadMyPlans = useCallback(async () => {
    if (!walletAddress) return;
    setIsLoadingMyPlans(true);
    try {
      const allPlans = await getAllPlans(walletAddress);
      const mine = allPlans.filter((p) => String(p.creator) === walletAddress);
      setMyPlans(mine);
    } catch {
      // ignore
    } finally {
      setIsLoadingMyPlans(false);
    }
  }, [walletAddress]);

  // Auto-load on tab switch
  useEffect(() => {
    if (activeTab === "browse") loadPlans();
    if (activeTab === "myplans") loadMyPlans();
    if (activeTab === "mysubs") loadMySubs();
  }, [activeTab, loadPlans, loadMyPlans, loadMySubs]);

  // ── Handlers ──────────────────────────────────────────────

  const handleCreatePlan = useCallback(async () => {
    if (!walletAddress) return setError("Connect wallet first");
    if (!createName.trim()) return setError("Plan name is required");
    const price = parseFloat(createPrice);
    if (isNaN(price) || price <= 0) return setError("Enter a valid price");
    const interval = parseInt(createInterval);
    if (isNaN(interval) || interval <= 0) return setError("Enter a valid interval");

    setError(null);
    setIsCreating(true);
    setTxStatus("Creating plan...");

    try {
      const priceInStroops = BigInt(Math.round(price * 10_000_000));
      await createPlan(walletAddress, createName.trim(), priceInStroops, interval);
      setTxStatus("Plan created on-chain!");
      setCreateName("");
      setCreatePrice("");
      setCreateInterval("30");
      setTimeout(() => setTxStatus(null), 4000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Transaction failed");
      setTxStatus(null);
    } finally {
      setIsCreating(false);
    }
  }, [walletAddress, createName, createPrice, createInterval]);

  const handleSubscribe = useCallback(async (planId: number) => {
    if (!walletAddress) return setError("Connect wallet first");
    setError(null);
    setSubscribing(planId);
    try {
      await subscribe(walletAddress, planId);
      setTxStatus("Subscribed successfully!");
      await loadPlans();
      setTimeout(() => setTxStatus(null), 4000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Transaction failed");
    } finally {
      setSubscribing(null);
    }
  }, [walletAddress, loadPlans]);

  const handleCancel = useCallback(async (planId: number) => {
    if (!walletAddress) return;
    setCancelling(planId);
    try {
      await cancelSubscription(walletAddress, planId);
      setTxStatus("Subscription cancelled.");
      await loadMySubs();
      setTimeout(() => setTxStatus(null), 4000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to cancel");
    } finally {
      setCancelling(null);
    }
  }, [walletAddress, loadMySubs]);

  const handleCharge = useCallback(async (planId: number) => {
    if (!walletAddress) return;
    setCharging(planId);
    try {
      await charge(walletAddress, planId);
      setTxStatus("Subscriber charged — subscription renewed!");
      await loadMySubs();
      await loadPlans();
      setTimeout(() => setTxStatus(null), 4000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to charge — subscriber must approve");
    } finally {
      setCharging(null);
    }
  }, [walletAddress, loadMySubs, loadPlans]);

  // ── Tabs ──────────────────────────────────────────────────

  const tabs: { key: Tab; label: string; icon: React.ReactNode; color: string }[] = [
    { key: "browse", label: "Browse Plans", icon: <ListIcon />, color: "#4fc3f7" },
    { key: "create", label: "Create Plan", icon: <PlusIcon />, color: "#7c6cf0" },
    { key: "myplans", label: "My Plans", icon: <ZapIcon />, color: "#fbbf24" },
    { key: "mysubs", label: "My Subscriptions", icon: <UsersIcon />, color: "#34d399" },
  ];

  return (
    <div className="w-full max-w-2xl animate-fade-in-up-delayed">
      {/* Error toast */}
      {error && (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-[#f87171]/15 bg-[#f87171]/[0.05] px-4 py-3 backdrop-blur-sm animate-slide-down">
          <span className="mt-0.5 text-[#f87171]"><AlertIcon /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#f87171]/90">Error</p>
            <p className="text-xs text-[#f87171]/50 mt-0.5 break-all">{error}</p>
          </div>
          <button onClick={() => setError(null)} className="shrink-0 text-[#f87171]/30 hover:text-[#f87171]/70 text-lg leading-none">&times;</button>
        </div>
      )}

      {/* Success toast */}
      {txStatus && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-[#34d399]/15 bg-[#34d399]/[0.05] px-4 py-3 backdrop-blur-sm shadow-[0_0_30px_rgba(52,211,153,0.05)] animate-slide-down">
          <span className="text-[#34d399]">
            {txStatus.includes("on-chain") || txStatus.includes("success") || txStatus.includes("Subscribed") || txStatus.includes("cancelled") || txStatus.includes("renewed") || txStatus.includes("Plan created") || txStatus.includes("Subscriber charged") || txStatus.includes("Subscription renewed") ? <CheckIcon /> : <SpinnerIcon />}
          </span>
          <span className="text-sm text-[#34d399]/90">{txStatus}</span>
        </div>
      )}

      {/* Main Card */}
      <Spotlight className="rounded-2xl">
        <AnimatedCard className="p-0" containerClassName="rounded-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#7c6cf0]/20 to-[#4fc3f7]/20 border border-white/[0.06]">
                <CreditCardIcon />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white/90">SubscriptionHub</h3>
                <p className="text-[10px] text-white/25 font-mono mt-0.5">{truncate(CONTRACT_ADDRESS)}</p>
              </div>
            </div>
            <Badge variant="info" className="text-[10px]">Soroban</Badge>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-white/[0.06] px-2 overflow-x-auto">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => { setActiveTab(t.key); setError(null); }}
                className={cn(
                  "relative flex items-center gap-2 px-4 py-3.5 text-sm font-medium transition-all whitespace-nowrap",
                  activeTab === t.key ? "text-white/90" : "text-white/35 hover:text-white/55"
                )}
              >
                <span style={activeTab === t.key ? { color: t.color } : undefined}>{t.icon}</span>
                {t.label}
                {activeTab === t.key && (
                  <span
                    className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full transition-all"
                    style={{ background: `linear-gradient(to right, ${t.color}, ${t.color}66)` }}
                  />
                )}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="p-6">

            {/* ── Browse Plans ── */}
            {activeTab === "browse" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-white/25">
                    Available Plans
                  </span>
                  <button
                    onClick={loadPlans}
                    className="text-white/25 hover:text-white/50 transition-colors"
                  >
                    <RefreshIcon />
                  </button>
                </div>

                {isLoadingPlans ? (
                  <div className="flex items-center justify-center py-8">
                    <SpinnerIcon />
                    <span className="ml-2 text-sm text-white/40">Loading plans...</span>
                  </div>
                ) : plans.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-sm text-white/30">No plans yet.</p>
                    <p className="text-xs text-white/20 mt-1">Be the first to create one!</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {plans.map((plan, i) => {
                      const status = subStatus[i];
                      const isActive = status?.is_subscribed;
                      const count = subCounts[i] ?? 0;
                      return (
                        <div
                          key={i}
                          className={cn(
                            "rounded-xl border p-4 transition-all animate-fade-in-up",
                            isActive
                              ? "border-[#34d399]/20 bg-[#34d399]/[0.03]"
                              : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.1]"
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="text-sm font-medium text-white/90 truncate">{String(plan.name)}</h4>
                                {isActive && (
                                  <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-medium text-[#34d399] bg-[#34d399]/10 border border-[#34d399]/20 rounded-full px-2 py-0.5">
                                    <span className="h-1 w-1 rounded-full bg-[#34d399]" />
                                    Active
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-white/30 font-mono">
                                by {truncate(String(plan.creator))}
                              </p>
                              <div className="flex items-center gap-4 mt-2">
                                <span className="text-xs font-mono text-white/50">
                                  <span className="text-white/30">⚡</span> {formatPrice(String(plan.price))}
                                </span>
                                <span className="text-xs font-mono text-white/50">
                                  <span className="text-white/30">⏱</span> {formatInterval(String(plan.interval))}
                                </span>
                                <span className="text-xs font-mono text-white/50">
                                  <span className="text-white/30">👥</span> {count}
                                </span>
                              </div>
                              {isActive && status && (
                                <p className="text-[10px] text-[#34d399]/60 mt-1 font-mono">
                                  {formatExpiry(String(status.expiry))}
                                </p>
                              )}
                            </div>

                            {walletAddress ? (
                              <ShimmerButton
                                onClick={() => handleSubscribe(i)}
                                disabled={subscribing === i || isActive}
                                shimmerColor={isActive ? "#34d399" : "#4fc3f7"}
                                className="shrink-0 text-xs px-4 py-2"
                              >
                                {subscribing === i ? (
                                  <><SpinnerIcon /> Subscribing...</>
                                ) : isActive ? (
                                  <><CheckIcon /> Subscribed</>
                                ) : (
                                  <><CreditCardIcon /> Subscribe</>
                                )}
                              </ShimmerButton>
                            ) : (
                              <button
                                onClick={onConnect}
                                disabled={isConnecting}
                                className="shrink-0 text-xs px-4 py-2 rounded-xl border border-dashed border-[#4fc3f7]/20 bg-[#4fc3f7]/[0.03] text-[#4fc3f7]/60 hover:border-[#4fc3f7]/30 transition-all disabled:opacity-50"
                              >
                                Connect
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ── Create Plan ── */}
            {activeTab === "create" && (
              <div className="space-y-5">
                <div className="rounded-xl border border-white/[0.04] bg-white/[0.02] px-4 py-3 font-mono text-xs text-white/40 space-y-1">
                  <p><span className="text-[#7c6cf0]">fn</span> create_plan(creator: Address, name: String, price: i128, interval: u64)</p>
                </div>
                <Input
                  label="Plan Name"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="e.g. Premium Tier, Monthly Pro"
                />
                <Input
                  label="Price (XLM)"
                  type="number"
                  min="0"
                  step="0.01"
                  value={createPrice}
                  onChange={(e) => setCreatePrice(e.target.value)}
                  placeholder="e.g. 1.00"
                />

                <div className="space-y-2">
                  <label className="block text-[11px] font-medium uppercase tracking-wider text-white/30">
                    Billing Interval (days)
                  </label>
                  <div className="flex gap-2 flex-wrap">
                    {["7", "14", "30", "90", "365"].map((d) => (
                      <button
                        key={d}
                        onClick={() => setCreateInterval(d)}
                        className={cn(
                          "rounded-lg border px-3 py-2 text-xs font-medium transition-all active:scale-95",
                          createInterval === d
                            ? "border-[#7c6cf0]/40 bg-[#7c6cf0]/10 text-[#7c6cf0]"
                            : "border-white/[0.06] bg-white/[0.02] text-white/35 hover:text-white/55 hover:border-white/[0.1]"
                        )}
                      >
                        {d === "365" ? "1 year" : `${d} days`}
                      </button>
                    ))}
                  </div>
                </div>

                {walletAddress ? (
                  <ShimmerButton onClick={handleCreatePlan} disabled={isCreating} shimmerColor="#7c6cf0" className="w-full">
                    {isCreating ? <><SpinnerIcon /> Creating...</> : <><PlusIcon /> Create Plan</>}
                  </ShimmerButton>
                ) : (
                  <button
                    onClick={onConnect}
                    disabled={isConnecting}
                    className="w-full rounded-xl border border-dashed border-[#7c6cf0]/20 bg-[#7c6cf0]/[0.03] py-4 text-sm text-[#7c6cf0]/60 hover:border-[#7c6cf0]/30 hover:text-[#7c6cf0]/80 active:scale-[0.99] transition-all disabled:opacity-50"
                  >
                    Connect wallet to create a plan
                  </button>
                )}
              </div>
            )}

            {/* ── My Plans ── */}
            {activeTab === "myplans" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-white/25">
                    Plans You Created
                  </span>
                  <button onClick={loadMyPlans} className="text-white/25 hover:text-white/50 transition-colors">
                    <RefreshIcon />
                  </button>
                </div>

                {isLoadingMyPlans ? (
                  <div className="flex items-center justify-center py-8">
                    <SpinnerIcon />
                    <span className="ml-2 text-sm text-white/40">Loading...</span>
                  </div>
                ) : !walletAddress ? (
                  <div className="text-center py-8">
                    <p className="text-sm text-white/30">Connect wallet to view your plans</p>
                  </div>
                ) : myPlans.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-sm text-white/30">You haven&apos;t created any plans yet.</p>
                    <button
                      onClick={() => setActiveTab("create")}
                      className="mt-2 text-xs text-[#7c6cf0]/60 hover:text-[#7c6cf0] transition-colors"
                    >
                      Create your first plan →
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {myPlans.map((plan, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-[#fbbf24]/10 bg-[#fbbf24]/[0.02] p-4 animate-fade-in-up"
                      >
                        <h4 className="text-sm font-medium text-white/90 mb-1">{String(plan.name)}</h4>
                        <div className="flex items-center gap-4">
                          <span className="text-xs font-mono text-white/50">
                            {formatPrice(String(plan.price))} / {formatInterval(String(plan.interval))}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#fbbf24]/40 mt-2">
                          Plan #{plans.findIndex((p) => p.creator === walletAddress && p.name === plan.name)} in registry
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── My Subscriptions ── */}
            {activeTab === "mysubs" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-white/25">
                    Your Active Subscriptions
                  </span>
                  <button onClick={loadMySubs} className="text-white/25 hover:text-white/50 transition-colors">
                    <RefreshIcon />
                  </button>
                </div>

                {isLoadingSubs ? (
                  <div className="flex items-center justify-center py-8">
                    <SpinnerIcon />
                    <span className="ml-2 text-sm text-white/40">Loading...</span>
                  </div>
                ) : !walletAddress ? (
                  <div className="text-center py-8">
                    <p className="text-sm text-white/30">Connect wallet to view subscriptions</p>
                  </div>
                ) : mySubs.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-sm text-white/30">No active subscriptions.</p>
                    <button
                      onClick={() => setActiveTab("browse")}
                      className="mt-2 text-xs text-[#4fc3f7]/60 hover:text-[#4fc3f7] transition-colors"
                    >
                      Browse plans →
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {mySubs.map((sub) => (
                      <div
                        key={sub.plan_id}
                        className="rounded-xl border border-[#34d399]/10 bg-[#34d399]/[0.02] p-4 animate-fade-in-up"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h4 className="text-sm font-medium text-white/90">
                              {sub.plan ? String(sub.plan.name) : `Plan #${sub.plan_id}`}
                            </h4>
                            {sub.plan && (
                              <p className="text-[11px] text-white/30 font-mono mt-0.5">
                                by {truncate(String(sub.plan.creator))}
                              </p>
                            )}
                            <p className="text-[11px] text-[#34d399]/60 font-mono mt-1">
                              {formatExpiry(String(sub.expiry))}
                            </p>
                            {sub.plan && (
                              <p className="text-[10px] text-white/25 font-mono mt-0.5">
                                {formatPrice(String(sub.plan.price))} / {formatInterval(String(sub.plan.interval))}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col gap-2">
                            {walletAddress === (sub.plan ? String(sub.plan.creator) : null) && (
                              <button
                                onClick={() => handleCharge(sub.plan_id)}
                                disabled={charging === sub.plan_id}
                                className="shrink-0 flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-[#fbbf24]/10 border border-[#fbbf24]/20 text-[#fbbf24]/80 hover:text-[#fbbf24] hover:border-[#fbbf24]/30 transition-all disabled:opacity-50"
                              >
                                {charging === sub.plan_id ? <SpinnerIcon /> : <ZapIcon />}
                                Charge
                              </button>
                            )}
                            <button
                              onClick={() => handleCancel(sub.plan_id)}
                              disabled={cancelling === sub.plan_id}
                              className="shrink-0 flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-[#f87171]/10 border border-[#f87171]/20 text-[#f87171]/80 hover:text-[#f87171] hover:border-[#f87171]/30 transition-all disabled:opacity-50"
                            >
                              {cancelling === sub.plan_id ? <SpinnerIcon /> : <XIcon />}
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-white/[0.04] px-6 py-3 flex items-center justify-between">
            <p className="text-[10px] text-white/15">SubscriptionHub &middot; Soroban</p>
            <div className="flex items-center gap-2">
              {["Create", "Subscribe", "Charge"].map((s, i) => (
                <span key={s} className="flex items-center gap-1.5">
                  <span className={`h-1 w-1 rounded-full ${
                    i === 0 ? "bg-[#7c6cf0]/50" : i === 1 ? "bg-[#4fc3f7]/50" : "bg-[#fbbf24]/50"
                  }`} />
                  <span className="font-mono text-[9px] text-white/15">{s}</span>
                  {i < 2 && <span className="text-white/10 text-[8px]">&rarr;</span>}
                </span>
              ))}
            </div>
          </div>
        </AnimatedCard>
      </Spotlight>
    </div>
  );
}
