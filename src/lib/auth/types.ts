export const ACCOUNT_ROLES = ["consumer", "provider"] as const;
export type AccountRole = (typeof ACCOUNT_ROLES)[number];

export const AUDIENCE_KINDS = ["particulier", "entreprise"] as const;
export type AudienceKind = (typeof AUDIENCE_KINDS)[number];

export const USAGE_FREQUENCIES = ["une_fois", "quelques_fois", "regulierement"] as const;
export type UsageFrequency = (typeof USAGE_FREQUENCIES)[number];

export const ORG_SIZES = ["independant", "moyenne", "grande"] as const;
export type OrgSize = (typeof ORG_SIZES)[number];

export const DISCIPLINES = [
  "drones",
  "lasers",
  "mapping",
  "immersif",
  "robotique",
  "pyrotechnie",
] as const;
export type Discipline = (typeof DISCIPLINES)[number];

export type Viewer = {
  email: string;
  role: AccountRole;
  onboarded: boolean;
  audienceKind: AudienceKind | null;
  usageFrequency: UsageFrequency | null;
  orgSize: OrgSize | null;
  discipline: Discipline | null;
};

export function isAccountRole(value: unknown): value is AccountRole {
  return value === "consumer" || value === "provider";
}
