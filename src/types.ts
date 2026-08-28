export type UserRole = 'admin' | 'user';

export type UserStatus = 'pending' | 'approved' | 'rejected' | 'blocked';

export interface User {
  id: string;
  name: string;
  cpf: string; // Formatted as 000.000.000-00
  birthDate: string; // DD/MM/YYYY
  password: string;
  role: UserRole;
  status: UserStatus;
  referralCode: string; // e.g. LEE-9K82A
  referredByCode?: string;
  referredByUserId?: string;
  referredByUserName?: string;
  rejectionReason?: string;
  tokenBalance: number; // Approved LEE tokens
  pendingTokens: number; // Tokens waiting for referred users' approval
  createdAt: string;
  approvedAt?: string;
  email?: string;
  phone?: string;
}

export interface TokenSettings {
  rewardPerReferral: number; // Amount of LEE tokens for the referrer upon approval
  welcomeBonus: number; // Amount of LEE tokens for the referred user upon approval
  tokenValueBrl: number; // Estimated value in BRL (e.g. R$ 1.50)
  minWithdrawalTokens: number; // Minimum tokens required to request withdrawal
  systemName: string;
}

export interface TokenTransaction {
  id: string;
  userId: string;
  userName: string;
  type: 'referral_reward' | 'welcome_bonus' | 'admin_adjustment' | 'redemption' | 'referral_pending' | 'withdrawal_refund';
  amount: number;
  description: string;
  createdAt: string;
  status: 'completed' | 'pending' | 'cancelled';
  relatedUserId?: string;
  relatedUserName?: string;
}

export interface ReferralRecord {
  id: string;
  referrerId: string;
  referrerName: string;
  referrerCode: string;
  referredUserId: string;
  referredUserName: string;
  referredUserCpf: string;
  referredUserBirthDate: string;
  status: UserStatus;
  tokenReward: number;
  welcomeBonus: number;
  createdAt: string;
  approvedAt?: string;
  rejectionReason?: string;
}

export type WalletProvider = 'metamask' | 'trustwallet';

export interface WithdrawalRequest {
  id: string;
  userId: string;
  userName: string;
  userCpf: string;
  userEmail?: string;
  walletAddress: string; // Polygon (EVM) 0x... 42-char address
  walletProvider: WalletProvider; // 'metamask' | 'trustwallet'
  network: 'polygon'; // Polygon PoS Network (Chain ID 137)
  tokenAmount: number;
  tokenRateBrl?: number;
  brlAmount: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  processedAt?: string;
  processedBy?: string;
  proofOfPayment?: string; // Polygon TxHash or receipt
  txHash?: string; // PolygonScan Transaction Hash
  adminNotes?: string;
  rejectionReason?: string;
  // Legacy / fallback fields
  pixKey?: string;
  pixKeyType?: string;
  pixHolderName?: string;
}
