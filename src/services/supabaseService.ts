import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { User, TokenSettings, TokenTransaction, WithdrawalRequest } from '../types';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  isConnected: boolean;
  autoSync: boolean;
  lastSyncedAt?: string;
  error?: string;
}

const SUPABASE_CONFIG_KEY = 'lee_supabase_config_v1';

const DEFAULT_SUPABASE_URL = 'https://tdbzudzvbdgpaylhapea.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRkYnp1ZHp2YmRncGF5bGhhcGVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc5MTMyODksImV4cCI6MjEwMzQ4OTI4OX0.A4uDd1pxQCLGgNlXAJiQCyPda8o4zSygIjEJEed4lgI';

export function isValidSupabaseUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

// Check env variables first, then fallback to local stored config or default constants
const getInitialConfig = (): SupabaseConfig => {
  const envUrl = ((import.meta as any).env?.VITE_SUPABASE_URL || '').trim();
  const envKey = ((import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '').trim();

  const fallbackUrl = envUrl || DEFAULT_SUPABASE_URL;
  const fallbackKey = envKey || DEFAULT_SUPABASE_ANON_KEY;

  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(SUPABASE_CONFIG_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        const savedUrl = (envUrl || parsed.url || fallbackUrl).trim();
        const savedKey = (envKey || (parsed.anonKey && parsed.anonKey.length > 15 ? parsed.anonKey : fallbackKey)).trim();
        const isValid = isValidSupabaseUrl(savedUrl) && savedKey.length > 10;
        return {
          url: savedUrl || fallbackUrl,
          anonKey: savedKey || fallbackKey,
          isConnected: isValid,
          autoSync: parsed.autoSync ?? true,
          lastSyncedAt: parsed.lastSyncedAt,
        };
      }
    } catch (e) {
      console.warn('Error reading stored Supabase config', e);
    }
  }

  const isValid = isValidSupabaseUrl(fallbackUrl) && fallbackKey.length > 10;
  return {
    url: fallbackUrl,
    anonKey: fallbackKey,
    isConnected: isValid,
    autoSync: true,
  };
};

class SupabaseService {
  private client: SupabaseClient | null = null;
  private config: SupabaseConfig;
  private listeners: Set<(config: SupabaseConfig) => void> = new Set();

  constructor() {
    this.config = getInitialConfig();
    if (isValidSupabaseUrl(this.config.url) && this.config.anonKey && this.config.anonKey.trim().length > 10) {
      this.initClient(this.config.url, this.config.anonKey);
    }
  }

  public subscribe(listener: (config: SupabaseConfig) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((l) => l({ ...this.config }));
  }

  private saveConfig(config: SupabaseConfig) {
    this.config = config;
    if (typeof window !== 'undefined') {
      localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(config));
    }
    this.notify();
  }

  public getConfig(): SupabaseConfig {
    return { ...this.config };
  }

  public initClient(url: string, anonKey: string): boolean {
    try {
      const cleanUrl = (url || '').trim();
      const cleanKey = (anonKey || '').trim();

      if (!cleanUrl || !cleanKey || !isValidSupabaseUrl(cleanUrl)) {
        this.client = null;
        this.saveConfig({
          ...this.config,
          url: cleanUrl,
          anonKey: cleanKey,
          isConnected: false,
          error: cleanUrl && !isValidSupabaseUrl(cleanUrl) ? 'URL do Supabase inválida. Deve iniciar com https://' : undefined,
        });
        return false;
      }

      this.client = createClient(cleanUrl, cleanKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        },
        global: {
          fetch: (input: RequestInfo | URL, init?: RequestInit) => window.fetch(input, init),
        },
      });

      return true;
    } catch (error: any) {
      console.error('Failed to init Supabase client:', error);
      this.client = null;
      this.saveConfig({
        ...this.config,
        url: (url || '').trim(),
        anonKey: (anonKey || '').trim(),
        isConnected: false,
        error: error?.message || 'Erro ao inicializar cliente Supabase',
      });
      return false;
    }
  }

  public getClient(): SupabaseClient | null {
    return this.client;
  }

  public async testConnection(url?: string, anonKey?: string): Promise<{ success: boolean; message: string }> {
    const targetUrl = (url || this.config.url || '').trim();
    const targetKey = (anonKey || this.config.anonKey || '').trim();

    if (!targetUrl || !targetKey) {
      this.saveConfig({
        ...this.config,
        url: targetUrl,
        anonKey: targetKey,
        isConnected: false,
        error: 'URL e Anon Key do Supabase são obrigatórios',
      });
      return { success: false, message: 'Informe a URL e a Chave Pública (Anon Key) do seu projeto Supabase.' };
    }

    if (!isValidSupabaseUrl(targetUrl)) {
      const msg = 'URL do Supabase inválida. Deve ser uma URL completa (ex: https://xyzcompany.supabase.co)';
      this.saveConfig({
        ...this.config,
        url: targetUrl,
        anonKey: targetKey,
        isConnected: false,
        error: msg,
      });
      return { success: false, message: msg };
    }

    try {
      const testClient = createClient(targetUrl, targetKey, {
        global: {
          fetch: (input: RequestInfo | URL, init?: RequestInit) => window.fetch(input, init),
        },
      });
      
      // Test basic connection by querying token_settings or auth
      const { error } = await testClient.from('token_settings').select('id').limit(1);

      // Even if table doesn't exist yet (PGRST204 or 42P01), if it returns from Supabase API, connection is valid!
      if (error && error.code !== 'PGRST116' && error.code !== '42P01' && error.code !== 'PGRST204' && !error.message?.includes('relation "token_settings" does not exist')) {
        if (error.message?.includes('Invalid API key') || error.message?.includes('JWT')) {
          this.saveConfig({
            ...this.config,
            url: targetUrl,
            anonKey: targetKey,
            isConnected: false,
            error: 'Chave Anon Key do Supabase é inválida',
          });
          return { success: false, message: 'Chave Anon Key inválida. Verifique em Project Settings > API no Supabase.' };
        }
      }

      this.initClient(targetUrl, targetKey);
      this.saveConfig({
        ...this.config,
        url: targetUrl,
        anonKey: targetKey,
        isConnected: true,
        lastSyncedAt: new Date().toISOString(),
        error: undefined,
      });

      return {
        success: true,
        message: 'Conexão com o Supabase estabelecida com sucesso!',
      };
    } catch (err: any) {
      const msg = err.message || 'Falha de comunicação com o Supabase';
      this.saveConfig({
        ...this.config,
        url: targetUrl,
        anonKey: targetKey,
        isConnected: false,
        error: msg,
      });
      return { success: false, message: msg };
    }
  }

  // --- DATABASE SCHEMA SQL GENERATOR FOR SUPABASE ---
  public getSupabaseSqlSchema(): string {
    return `-- ========================================================
-- LEE TOKEN AFFILIATES & WITHDRAWALS DATABASE SCHEMA (SUPABASE)
-- Copie e cole este script completo no SQL Editor do seu painel Supabase
-- ========================================================

-- 1. TABELA DE CONFIGURAÇÕES DE TOKENS E REGRAS
CREATE TABLE IF NOT EXISTS public.token_settings (
  id TEXT PRIMARY KEY DEFAULT 'main_settings',
  reward_per_referral NUMERIC(20, 8) NOT NULL DEFAULT 50,
  welcome_bonus NUMERIC(20, 8) NOT NULL DEFAULT 15,
  token_value_brl NUMERIC(20, 8) NOT NULL DEFAULT 0.75,
  min_withdrawal_tokens NUMERIC(20, 8) NOT NULL DEFAULT 100,
  system_name TEXT NOT NULL DEFAULT 'LEE Token Affiliate Network',
  updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW())
);

-- 2. TABELA DE USUÁRIOS E AFILIADOS
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  cpf TEXT NOT NULL UNIQUE,
  birth_date TEXT NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user', -- 'admin' ou 'user'
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  referral_code TEXT NOT NULL UNIQUE,
  referred_by_code TEXT,
  referred_by_user_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  referred_by_user_name TEXT,
  rejection_reason TEXT,
  token_balance NUMERIC(20, 8) NOT NULL DEFAULT 0,
  pending_tokens NUMERIC(20, 8) NOT NULL DEFAULT 0,
  email TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()),
  approved_at TIMESTAMPTZ
);

-- 3. TABELA DE SAQUES DE TOKENS LEE (METAMASK / TRUST WALLET - REDE POLYGON)
CREATE TABLE IF NOT EXISTS public.withdrawals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_cpf TEXT NOT NULL,
  user_email TEXT,
  wallet_address TEXT NOT NULL, -- Endereço 0x... EVM na rede Polygon
  wallet_provider TEXT NOT NULL DEFAULT 'metamask', -- 'metamask' ou 'trustwallet'
  network TEXT NOT NULL DEFAULT 'polygon', -- 'polygon'
  token_amount NUMERIC(20, 8) NOT NULL,
  token_rate_brl NUMERIC(20, 8) NOT NULL DEFAULT 0.75,
  brl_amount NUMERIC(20, 8) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()),
  processed_at TIMESTAMPTZ,
  processed_by TEXT,
  proof_of_payment TEXT, -- Hash da Transação Polygon / PolygonScan
  tx_hash TEXT,
  admin_notes TEXT,
  rejection_reason TEXT,
  -- Campos de compatibilidade PIX
  pix_key TEXT,
  pix_key_type TEXT,
  pix_holder_name TEXT
);

-- 4. TABELA DE EXTRATO E TRANSAÇÕES DE TOKENS
CREATE TABLE IF NOT EXISTS public.token_transactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  type TEXT NOT NULL, -- 'referral_reward', 'welcome_bonus', 'admin_adjustment', 'redemption', 'withdrawal_refund'
  amount NUMERIC(20, 8) NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()),
  status TEXT NOT NULL DEFAULT 'completed',
  related_user_id TEXT,
  related_user_name TEXT
);

-- 5. HABILITAR ROW LEVEL SECURITY (RLS)
ALTER TABLE public.token_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.token_transactions ENABLE ROW LEVEL SECURITY;

-- 6. POLÍTICAS DE ACESSO (Leitura e Gravação para Anon/Authenticated)
DROP POLICY IF EXISTS "Permitir acesso total a token_settings" ON public.token_settings;
CREATE POLICY "Permitir acesso total a token_settings" ON public.token_settings FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir acesso total a users" ON public.users;
CREATE POLICY "Permitir acesso total a users" ON public.users FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir acesso total a withdrawals" ON public.withdrawals;
CREATE POLICY "Permitir acesso total a withdrawals" ON public.withdrawals FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir acesso total a token_transactions" ON public.token_transactions;
CREATE POLICY "Permitir acesso total a token_transactions" ON public.token_transactions FOR ALL USING (true) WITH CHECK (true);

-- 7. HABILITAR REALTIME NO SUPABASE
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.token_settings, public.users, public.withdrawals, public.token_transactions;
  EXCEPTION
    WHEN duplicate_object THEN NULL;
    WHEN others THEN NULL;
  END;
END $$;

-- 8. DADOS INICIAIS (Configurações e Administrador Master)
INSERT INTO public.token_settings (id, reward_per_referral, welcome_bonus, token_value_brl, min_withdrawal_tokens, system_name)
VALUES ('main_settings', 50, 15, 0.75, 100, 'LEE Token Affiliate Network')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.users (
  id,
  name,
  cpf,
  birth_date,
  password,
  role,
  status,
  referral_code,
  token_balance,
  pending_tokens,
  email,
  created_at,
  approved_at
) VALUES (
  'usr_admin',
  'Administrador Master',
  '000.000.000-00',
  '15/05/1988',
  'Money8120@',
  'admin',
  'approved',
  'LEE-ADMIN',
  0,
  0,
  'admin@lee.app',
  NOW(),
  NOW()
) ON CONFLICT (id) DO UPDATE SET password = 'Money8120@', role = 'admin', status = 'approved';
`;
  }

  public setupRealtimeSubscription(onDataChange: () => void): (() => void) | null {
    if (!this.client || !this.config.isConnected) return null;

    try {
      const channel = this.client
        .channel('lee_realtime_sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, () => {
          onDataChange();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'withdrawals' }, () => {
          onDataChange();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'token_transactions' }, () => {
          onDataChange();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'token_settings' }, () => {
          onDataChange();
        })
        .subscribe();

      return () => {
        if (this.client) {
          this.client.removeChannel(channel);
        }
      };
    } catch (err) {
      console.warn('Realtime subscription could not be established:', err);
      return null;
    }
  }

  // Direct Table Operations for Users
  public async upsertUser(u: User): Promise<boolean> {
    if (!this.client || !this.config.isConnected) return false;
    try {
      const { error } = await this.client.from('users').upsert({
        id: u.id,
        name: u.name,
        cpf: u.cpf,
        birth_date: u.birthDate,
        password: u.password,
        role: u.role,
        status: u.status,
        referral_code: u.referralCode,
        referred_by_code: u.referredByCode || null,
        referred_by_user_id: u.referredByUserId || null,
        referred_by_user_name: u.referredByUserName || null,
        rejection_reason: u.rejectionReason || null,
        token_balance: u.tokenBalance,
        pending_tokens: u.pendingTokens,
        email: u.email || null,
        phone: u.phone || null,
        created_at: u.createdAt,
        approved_at: u.approvedAt || null,
      });
      return !error;
    } catch (err) {
      console.warn('Supabase upsertUser error:', err);
      return false;
    }
  }

  // Direct Table Operations for Settings
  public async upsertSettings(settings: TokenSettings): Promise<boolean> {
    if (!this.client || !this.config.isConnected) return false;
    try {
      const { error } = await this.client.from('token_settings').upsert({
        id: 'main_settings',
        reward_per_referral: settings.rewardPerReferral,
        welcome_bonus: settings.welcomeBonus,
        token_value_brl: settings.tokenValueBrl,
        min_withdrawal_tokens: settings.minWithdrawalTokens,
        system_name: settings.systemName,
        updated_at: new Date().toISOString(),
      });
      return !error;
    } catch (err) {
      console.warn('Supabase upsertSettings error:', err);
      return false;
    }
  }

  // Direct Table Operations for Withdrawals
  public async upsertWithdrawal(w: WithdrawalRequest): Promise<boolean> {
    if (!this.client || !this.config.isConnected) return false;
    try {
      const { error } = await this.client.from('withdrawals').upsert({
        id: w.id,
        user_id: w.userId,
        user_name: w.userName,
        user_cpf: w.userCpf,
        user_email: w.userEmail || null,
        wallet_address: w.walletAddress || w.pixKey || '',
        wallet_provider: w.walletProvider || 'metamask',
        network: w.network || 'polygon',
        token_amount: w.tokenAmount,
        token_rate_brl: w.tokenRateBrl || 0.75,
        brl_amount: w.brlAmount,
        status: w.status,
        created_at: w.createdAt,
        processed_at: w.processedAt || null,
        processed_by: w.processedBy || null,
        proof_of_payment: w.proofOfPayment || w.txHash || null,
        tx_hash: w.txHash || w.proofOfPayment || null,
        admin_notes: w.adminNotes || null,
        rejection_reason: w.rejectionReason || null,
        pix_key: w.pixKey || w.walletAddress || null,
        pix_key_type: w.pixKeyType || null,
        pix_holder_name: w.pixHolderName || null,
      });
      return !error;
    } catch (err) {
      console.warn('Supabase upsertWithdrawal error:', err);
      return false;
    }
  }

  // Direct Table Operations for Transactions
  public async insertTransaction(t: TokenTransaction): Promise<boolean> {
    if (!this.client || !this.config.isConnected) return false;
    try {
      const { error } = await this.client.from('token_transactions').upsert({
        id: t.id,
        user_id: t.userId,
        user_name: t.userName,
        type: t.type,
        amount: t.amount,
        description: t.description,
        created_at: t.createdAt,
        status: t.status,
        related_user_id: t.relatedUserId || null,
        related_user_name: t.relatedUserName || null,
      });
      return !error;
    } catch (err) {
      console.warn('Supabase insertTransaction error:', err);
      return false;
    }
  }

  // --- SUPABASE DATA SYNC METHODS ---

  public async syncAllToSupabase(data: {
    users: User[];
    settings: TokenSettings;
    withdrawals: WithdrawalRequest[];
    transactions: TokenTransaction[];
  }): Promise<{ success: boolean; error?: string; count?: number }> {
    if (!this.client || !this.config.isConnected) {
      return { success: false, error: 'Supabase não está conectado.' };
    }

    try {
      // 1. Sync Settings
      await this.client.from('token_settings').upsert({
        id: 'main_settings',
        reward_per_referral: data.settings.rewardPerReferral,
        welcome_bonus: data.settings.welcomeBonus,
        token_value_brl: data.settings.tokenValueBrl,
        min_withdrawal_tokens: data.settings.minWithdrawalTokens,
        system_name: data.settings.systemName,
        updated_at: new Date().toISOString(),
      });

      // 2. Sync Users
      if (data.users && data.users.length > 0) {
        const mappedUsers = data.users.map((u) => ({
          id: u.id,
          name: u.name,
          cpf: u.cpf,
          birth_date: u.birthDate,
          password: u.password,
          role: u.role,
          status: u.status,
          referral_code: u.referralCode,
          referred_by_code: u.referredByCode || null,
          referred_by_user_id: u.referredByUserId || null,
          referred_by_user_name: u.referredByUserName || null,
          rejection_reason: u.rejectionReason || null,
          token_balance: u.tokenBalance,
          pending_tokens: u.pendingTokens,
          email: u.email || null,
          phone: u.phone || null,
          created_at: u.createdAt,
          approved_at: u.approvedAt || null,
        }));

        await this.client.from('users').upsert(mappedUsers);
      }

      // 3. Sync Withdrawals
      if (data.withdrawals && data.withdrawals.length > 0) {
        const mappedWds = data.withdrawals.map((w) => ({
          id: w.id,
          user_id: w.userId,
          user_name: w.userName,
          user_cpf: w.userCpf,
          user_email: w.userEmail || null,
          wallet_address: w.walletAddress || w.pixKey || '',
          wallet_provider: w.walletProvider || 'metamask',
          network: w.network || 'polygon',
          token_amount: w.tokenAmount,
          token_rate_brl: w.tokenRateBrl || 0.75,
          brl_amount: w.brlAmount,
          status: w.status,
          created_at: w.createdAt,
          processed_at: w.processedAt || null,
          processed_by: w.processedBy || null,
          proof_of_payment: w.proofOfPayment || w.txHash || null,
          tx_hash: w.txHash || w.proofOfPayment || null,
          admin_notes: w.adminNotes || null,
          rejection_reason: w.rejectionReason || null,
          pix_key: w.pixKey || w.walletAddress || null,
          pix_key_type: w.pixKeyType || null,
          pix_holder_name: w.pixHolderName || null,
        }));

        await this.client.from('withdrawals').upsert(mappedWds);
      }

      // 4. Sync Transactions
      if (data.transactions && data.transactions.length > 0) {
        const mappedTxs = data.transactions.map((t) => ({
          id: t.id,
          user_id: t.userId,
          user_name: t.userName,
          type: t.type,
          amount: t.amount,
          description: t.description,
          created_at: t.createdAt,
          status: t.status,
          related_user_id: t.relatedUserId || null,
          related_user_name: t.relatedUserName || null,
        }));

        await this.client.from('token_transactions').upsert(mappedTxs);
      }

      this.saveConfig({
        ...this.config,
        lastSyncedAt: new Date().toISOString(),
      });

      return { success: true, count: data.users.length + data.withdrawals.length };
    } catch (err: any) {
      console.error('Sync error:', err);
      return { success: false, error: err.message || 'Erro durante a sincronização com o Supabase.' };
    }
  }

  public async fetchAllFromSupabase(): Promise<{
    success: boolean;
    data?: {
      users: User[];
      settings: TokenSettings;
      withdrawals: WithdrawalRequest[];
      transactions: TokenTransaction[];
    };
    error?: string;
  }> {
    if (!this.client || !this.config.isConnected) {
      return { success: false, error: 'Supabase não está conectado.' };
    }

    try {
      // 1. Settings
      const { data: rawSettings } = await this.client
        .from('token_settings')
        .select('*')
        .eq('id', 'main_settings')
        .maybeSingle();

      let settings: TokenSettings = {
        rewardPerReferral: rawSettings?.reward_per_referral ?? 50,
        welcomeBonus: rawSettings?.welcome_bonus ?? 15,
        tokenValueBrl: rawSettings?.token_value_brl ?? 0.75,
        minWithdrawalTokens: rawSettings?.min_withdrawal_tokens ?? 100,
        systemName: rawSettings?.system_name ?? 'LEE Token Affiliate Network',
      };

      // 2. Users
      const { data: rawUsers, error: usersErr } = await this.client.from('users').select('*');
      if (usersErr) throw usersErr;

      const users: User[] = (rawUsers || []).map((u: any) => ({
        id: u.id,
        name: u.name,
        cpf: u.cpf,
        birthDate: u.birth_date,
        password: u.password,
        role: u.role,
        status: u.status,
        referralCode: u.referral_code,
        referredByCode: u.referred_by_code || undefined,
        referredByUserId: u.referred_by_user_id || undefined,
        referredByUserName: u.referred_by_user_name || undefined,
        rejectionReason: u.rejection_reason || undefined,
        tokenBalance: Number(u.token_balance) || 0,
        pendingTokens: Number(u.pending_tokens) || 0,
        createdAt: u.created_at,
        approvedAt: u.approved_at || undefined,
        email: u.email || undefined,
        phone: u.phone || undefined,
      }));

      // 3. Withdrawals
      const { data: rawWds, error: wdsErr } = await this.client
        .from('withdrawals')
        .select('*')
        .order('created_at', { ascending: false });
      if (wdsErr) throw wdsErr;

      const withdrawals: WithdrawalRequest[] = (rawWds || []).map((w: any) => ({
        id: w.id,
        userId: w.user_id,
        userName: w.user_name,
        userCpf: w.user_cpf,
        userEmail: w.user_email || undefined,
        walletAddress: w.wallet_address || w.pix_key || '',
        walletProvider: (w.wallet_provider === 'trustwallet' ? 'trustwallet' : 'metamask') as 'metamask' | 'trustwallet',
        network: 'polygon',
        tokenAmount: Number(w.token_amount),
        tokenRateBrl: Number(w.token_rate_brl) || 0.75,
        brlAmount: Number(w.brl_amount),
        status: w.status,
        createdAt: w.created_at,
        processedAt: w.processed_at || undefined,
        processedBy: w.processed_by || undefined,
        proofOfPayment: w.proof_of_payment || w.tx_hash || undefined,
        txHash: w.tx_hash || w.proof_of_payment || undefined,
        adminNotes: w.admin_notes || undefined,
        rejectionReason: w.rejection_reason || undefined,
        pixKey: w.pix_key || undefined,
        pixKeyType: w.pix_key_type || undefined,
        pixHolderName: w.pix_holder_name || undefined,
      }));

      // 4. Transactions
      const { data: rawTxs, error: txsErr } = await this.client
        .from('token_transactions')
        .select('*')
        .order('created_at', { ascending: false });
      if (txsErr) throw txsErr;

      const transactions: TokenTransaction[] = (rawTxs || []).map((t: any) => ({
        id: t.id,
        userId: t.user_id,
        userName: t.user_name,
        type: t.type,
        amount: Number(t.amount),
        description: t.description,
        createdAt: t.created_at,
        status: t.status,
        relatedUserId: t.related_user_id || undefined,
        relatedUserName: t.related_user_name || undefined,
      }));

      return {
        success: true,
        data: {
          users,
          settings,
          withdrawals,
          transactions,
        },
      };
    } catch (err: any) {
      console.error('Fetch error from Supabase:', err);
      return { success: false, error: err.message || 'Erro ao carregar dados do Supabase.' };
    }
  }
}

export const supabaseService = new SupabaseService();
