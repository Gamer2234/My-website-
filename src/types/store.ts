export type ThemeAccent =
  | 'amber'
  | 'crimson'
  | 'emerald'
  | 'cobalt'
  | 'violet'
  | 'obsidian';

export type ThreeDQuality = 'high' | 'balanced' | 'off';

export type MinecraftEdition = 'Java' | 'Bedrock';

export type OrderStatus = 'pending_verification' | 'verified' | 'rejected';

export interface RankItem {
  id: string;
  order: number;
  name: string;
  priceInr: number;
  tagline: string;
  accentHex: string;
  kitCooldown: string;
  perks: string[];
  kitItems: string[];
}

export interface ServerConfig {
  serverIp: string;
  serverPort: string;
  seasonLabel: string;
  discordInvite: string;
  upiId: string;
  upiPayee: string;
  paymentNotice: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  authProvider?: 'password' | 'google';
  minecraftIgn: string;
  minecraftEdition: MinecraftEdition;
  discordUsername: string;
  themeAccent: ThemeAccent;
  reducedMotion: boolean;
  threeDQuality: ThreeDQuality;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RankOrder {
  orderId: string;
  userId: string;
  userEmail: string;
  minecraftIgn: string;
  minecraftEdition: MinecraftEdition;
  discordUsername: string;
  rankId: string;
  rankName: string;
  amountInr: number;
  upiIdUsed: string;
  utrNumber: string;
  playerNote: string;
  status: OrderStatus;
  adminNote: string;
  reviewedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminAuditLog {
  logId: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}
