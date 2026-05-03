export const PLAN_LIMITS = {
  free: {
    monthly_message_limit: 50,
    max_rules: 3,
    max_team_members: 1,
  },
  starter: {
    monthly_message_limit: 1000,
    max_rules: 20,
    max_team_members: 3,
  },
  pro: {
    monthly_message_limit: 5000,
    max_rules: -1, // unlimited
    max_team_members: -1, // unlimited
  },
} as const;

export type Plan = keyof typeof PLAN_LIMITS;

export function getBillingMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export const STRIPE_PRICE_IDS: Record<string, string> = {
  starter: process.env["STRIPE_PRICE_STARTER"] ?? "",
  pro: process.env["STRIPE_PRICE_PRO"] ?? "",
};
