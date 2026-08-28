import { User, TokenSettings, TokenTransaction, ReferralRecord, WithdrawalRequest } from '../types';
import { generateReferralCode, formatLEE } from '../utils/formatters';
import { supabaseService } from './supabaseService';

const STORAGE_KEYS = {
  USERS: 'lee_token_users_v3',
  SETTINGS: 'lee_token_settings_v3',
  TRANSACTIONS: 'lee_token_transactions_v3',
  REFERRALS: 'lee_token_referrals_v3',
  CURRENT_USER: 'lee_token_current_user_v3',
  WITHDRAWALS: 'lee_token_withdrawals_v3',
};

const DEFAULT_SETTINGS: TokenSettings = {
  rewardPerReferral: 50, // 50 Tokens LEE per approved referral
  welcomeBonus: 15, // 15 Tokens LEE welcome bonus for the newly approved referred user
  tokenValueBrl: 0.75, // R$ 0,75 per LEE token
  minWithdrawalTokens: 100, // Minimum 100 tokens to withdraw
  systemName: 'LEE Token Affiliate Network',
};

// Clean Initial Users: Only Master Admin is preserved for initial management access
const INITIAL_USERS: User[] = [
  {
    id: 'usr_admin',
    name: 'Administrador Master',
    cpf: '000.000.000-00',
    birthDate: '15/05/1988',
    password: 'Money8120@',
    role: 'admin',
    status: 'approved',
    referralCode: 'LEE-ADMIN',
    tokenBalance: 0,
    pendingTokens: 0,
    createdAt: new Date().toISOString(),
    approvedAt: new Date().toISOString(),
    email: 'admin@lee.app',
  },
];

const INITIAL_TRANSACTIONS: TokenTransaction[] = [];
const INITIAL_WITHDRAWALS: WithdrawalRequest[] = [];

type Listener = () => void;

class StorageService {
  private listeners: Set<Listener> = new Set();
  private isSupabaseSyncing: boolean = false;
  private realtimeUnsubscribe: (() => void) | null = null;

  constructor() {
    this.init();
    this.initSupabaseLink();
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }

  private initSupabaseLink() {
    // Attempt auto load from Supabase if connected
    const config = supabaseService.getConfig();
    if (config.isConnected) {
      this.importFromSupabase();
    }

    // Subscribe to supabase config updates
    supabaseService.subscribe((newConfig) => {
      if (newConfig.isConnected) {
        this.importFromSupabase();
        if (!this.realtimeUnsubscribe) {
          this.realtimeUnsubscribe = supabaseService.setupRealtimeSubscription(() => {
            this.importFromSupabase();
          });
        }
      } else if (this.realtimeUnsubscribe) {
        this.realtimeUnsubscribe();
        this.realtimeUnsubscribe = null;
      }
    });

    if (config.isConnected && !this.realtimeUnsubscribe) {
      this.realtimeUnsubscribe = supabaseService.setupRealtimeSubscription(() => {
        this.importFromSupabase();
      });
    }

    // Cross-browser synchronization: periodic sync & tab focus sync
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', () => {
        if (supabaseService.getConfig().isConnected) {
          this.importFromSupabase();
        }
      });

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && supabaseService.getConfig().isConnected) {
          this.importFromSupabase();
        }
      });

      // Periodic background sync every 12 seconds
      setInterval(() => {
        if (supabaseService.getConfig().isConnected) {
          this.importFromSupabase();
        }
      }, 12000);
    }
  }

  private init() {
    // Clean up any legacy dummy mock users and sync master admin password
    try {
      const storedUsers = localStorage.getItem(STORAGE_KEYS.USERS);
      if (storedUsers) {
        let parsed: User[] = JSON.parse(storedUsers);
        
        // Ensure master admin has password Money8120@
        const adminIndex = parsed.findIndex((u) => u.id === 'usr_admin' || u.role === 'admin');
        if (adminIndex !== -1) {
          parsed[adminIndex].password = 'Money8120@';
        } else {
          parsed.unshift(INITIAL_USERS[0]);
        }

        // If it contains legacy mock IDs, clean them out
        const hasMockData = parsed.some(
          (u) => u.id === 'usr_top_affiliate' || u.id === 'usr_approved_1' || u.id === 'usr_pending_1' || u.id === 'usr_pending_2'
        );
        if (hasMockData) {
          parsed = parsed.filter(
            (u) => u.id !== 'usr_top_affiliate' && u.id !== 'usr_approved_1' && u.id !== 'usr_pending_1' && u.id !== 'usr_pending_2'
          );
        }
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(parsed));
      } else {
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
      }

      const storedWds = localStorage.getItem(STORAGE_KEYS.WITHDRAWALS);
      if (storedWds) {
        const parsedWds: WithdrawalRequest[] = JSON.parse(storedWds);
        const hasMockWds = parsedWds.some((w) => w.id.startsWith('wd_demo_'));
        if (hasMockWds) {
          const filteredWds = parsedWds.filter((w) => !w.id.startsWith('wd_demo_'));
          localStorage.setItem(STORAGE_KEYS.WITHDRAWALS, JSON.stringify(filteredWds));
        }
      } else {
        localStorage.setItem(STORAGE_KEYS.WITHDRAWALS, JSON.stringify(INITIAL_WITHDRAWALS));
      }

      const storedTxs = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      if (storedTxs) {
        const parsedTxs: TokenTransaction[] = JSON.parse(storedTxs);
        const hasMockTxs = parsedTxs.some((t) => t.id === 'tx_1' || t.id === 'tx_2' || t.id === 'tx_3');
        if (hasMockTxs) {
          const filteredTxs = parsedTxs.filter((t) => t.id !== 'tx_1' && t.id !== 'tx_2' && t.id !== 'tx_3');
          localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(filteredTxs));
        }
      } else {
        localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(INITIAL_TRANSACTIONS));
      }

      if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
      }
    } catch (e) {
      console.warn('Init storage reset error', e);
    }
  }

  // --- USERS ---
  public getUsers(): User[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.USERS);
      return data ? JSON.parse(data) : INITIAL_USERS;
    } catch {
      return INITIAL_USERS;
    }
  }

  public getUserById(id: string): User | undefined {
    return this.getUsers().find((u) => u.id === id);
  }

  public getUserByCpf(cpf: string): User | undefined {
    const clean = cpf.replace(/\D/g, '');
    return this.getUsers().find((u) => u.cpf.replace(/\D/g, '') === clean);
  }

  public getUserByReferralCode(code: string): User | undefined {
    if (!code) return undefined;
    const cleanCode = code.trim().toUpperCase();
    return this.getUsers().find((u) => u.referralCode.toUpperCase() === cleanCode);
  }

  public saveUsers(users: User[]) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    this.notify();
  }

  // --- AUTH & SESSION ---
  public getCurrentUser(): User | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      if (!data) return null;
      const parsed = JSON.parse(data);
      const fresh = this.getUserById(parsed.id);
      return fresh || parsed;
    } catch {
      return null;
    }
  }

  public setCurrentUser(user: User | null) {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
    this.notify();
  }

  public register(data: {
    name: string;
    cpf: string;
    birthDate: string;
    password: string;
    referralCodeInput?: string;
    email?: string;
    phone?: string;
  }): { success: boolean; error?: string; user?: User } {
    const cleanCPF = data.cpf.replace(/\D/g, '');
    const existing = this.getUserByCpf(cleanCPF);
    if (existing) {
      return { success: false, error: 'Este CPF já está cadastrado no sistema.' };
    }

    let referredBy: User | undefined = undefined;
    if (data.referralCodeInput && data.referralCodeInput.trim() !== '') {
      referredBy = this.getUserByReferralCode(data.referralCodeInput);
      if (!referredBy) {
        return {
          success: false,
          error: `Código de indicação "${data.referralCodeInput.toUpperCase()}" não foi encontrado.`,
        };
      }
    }

    const settings = this.getSettings();
    let uniqueCode = generateReferralCode();
    while (this.getUserByReferralCode(uniqueCode)) {
      uniqueCode = generateReferralCode();
    }

    const newUser: User = {
      id: `usr_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      name: data.name.trim(),
      cpf: data.cpf,
      birthDate: data.birthDate,
      password: data.password,
      role: 'user',
      status: 'pending', // Starts pending admin approval
      referralCode: uniqueCode,
      referredByCode: referredBy ? referredBy.referralCode : undefined,
      referredByUserId: referredBy ? referredBy.id : undefined,
      referredByUserName: referredBy ? referredBy.name : undefined,
      tokenBalance: 0,
      pendingTokens: 0,
      createdAt: new Date().toISOString(),
      email: data.email,
      phone: data.phone,
    };

    const users = this.getUsers();
    users.unshift(newUser);

    if (referredBy) {
      const referrerIdx = users.findIndex((u) => u.id === referredBy!.id);
      if (referrerIdx !== -1) {
        users[referrerIdx].pendingTokens = (users[referrerIdx].pendingTokens || 0) + settings.rewardPerReferral;
      }
    }

    this.saveUsers(users);
    this.setCurrentUser(newUser);

    // Sync to Supabase in real-time
    supabaseService.upsertUser(newUser);
    if (referredBy) {
      const updatedReferrer = users.find((u) => u.id === referredBy!.id);
      if (updatedReferrer) {
        supabaseService.upsertUser(updatedReferrer);
      }
    }

    return { success: true, user: newUser };
  }

  public login(loginKey: string, pass: string): { success: boolean; error?: string; user?: User } {
    const users = this.getUsers();
    const cleanKey = loginKey.trim();
    const cleanCPF = cleanKey.replace(/\D/g, '');

    const user = users.find(
      (u) =>
        (cleanCPF.length === 11 && u.cpf.replace(/\D/g, '') === cleanCPF) ||
        u.cpf === cleanKey ||
        u.referralCode.toUpperCase() === cleanKey.toUpperCase() ||
        (u.email && u.email.toLowerCase() === cleanKey.toLowerCase()) ||
        (cleanKey.toLowerCase() === 'admin' && u.role === 'admin'),
    );

    if (!user) {
      return { success: false, error: 'Usuário ou CPF não encontrado.' };
    }

    if (user.role === 'admin') {
      if (pass !== 'Money8120@' && pass !== user.password) {
        return { success: false, error: 'Senha incorreta para o Administrador Master.' };
      }
    } else {
      if (user.password !== pass) {
        return { success: false, error: 'Senha incorreta. Tente novamente.' };
      }
    }

    this.setCurrentUser(user);
    return { success: true, user };
  }

  public logout() {
    this.setCurrentUser(null);
  }

  // --- ADMIN SETTINGS ---
  public getSettings(): TokenSettings {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return data ? JSON.parse(data) : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  }

  public async updateSettings(newSettings: Partial<TokenSettings>): Promise<TokenSettings> {
    const current = this.getSettings();
    const updated: TokenSettings = {
      ...current,
      ...newSettings,
      rewardPerReferral: newSettings.rewardPerReferral !== undefined ? Number(newSettings.rewardPerReferral) : current.rewardPerReferral,
      welcomeBonus: newSettings.welcomeBonus !== undefined ? Number(newSettings.welcomeBonus) : current.welcomeBonus,
      tokenValueBrl: newSettings.tokenValueBrl !== undefined ? Number(newSettings.tokenValueBrl) : current.tokenValueBrl,
      minWithdrawalTokens: newSettings.minWithdrawalTokens !== undefined ? Number(newSettings.minWithdrawalTokens) : current.minWithdrawalTokens,
      systemName: newSettings.systemName ?? current.systemName,
    };

    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
    this.notify();

    if (supabaseService.getConfig().isConnected && supabaseService.getClient()) {
      await supabaseService.upsertSettings(updated);
    }

    return updated;
  }

  // --- ADMIN APPROVAL ACTIONS FOR REGISTRATIONS ---
  public approveUser(userId: string): { success: boolean; error?: string; rewardGiven?: number; referrerName?: string } {
    const users = this.getUsers();
    const userIndex = users.findIndex((u) => u.id === userId);
    if (userIndex === -1) return { success: false, error: 'Usuário não encontrado' };

    const targetUser = users[userIndex];
    if (targetUser.status === 'approved') {
      return { success: false, error: 'Este usuário já está aprovado.' };
    }

    const settings = this.getSettings();
    const reward = settings.rewardPerReferral;
    const welcome = settings.welcomeBonus;

    targetUser.status = 'approved';
    targetUser.approvedAt = new Date().toISOString();
    delete targetUser.rejectionReason;

    let referrerName = '';

    if (targetUser.referredByUserId) {
      const referrerIndex = users.findIndex((u) => u.id === targetUser.referredByUserId);
      if (referrerIndex !== -1) {
        const referrer = users[referrerIndex];
        referrerName = referrer.name;

        referrer.tokenBalance = (referrer.tokenBalance || 0) + reward;
        referrer.pendingTokens = Math.max(0, (referrer.pendingTokens || 0) - reward);

        const refTx = this.addTransaction({
          userId: referrer.id,
          userName: referrer.name,
          type: 'referral_reward',
          amount: reward,
          description: `Recompensa por indicação aprovada de ${targetUser.name} (${targetUser.cpf})`,
          createdAt: new Date().toISOString(),
          status: 'completed',
          relatedUserId: targetUser.id,
          relatedUserName: targetUser.name,
        });

        supabaseService.upsertUser(referrer);
        supabaseService.insertTransaction(refTx);
      }

      if (welcome > 0) {
        targetUser.tokenBalance = (targetUser.tokenBalance || 0) + welcome;
        const welcomeTx = this.addTransaction({
          userId: targetUser.id,
          userName: targetUser.name,
          type: 'welcome_bonus',
          amount: welcome,
          description: `Bônus de boas-vindas pelo código ${targetUser.referredByCode}`,
          createdAt: new Date().toISOString(),
          status: 'completed',
        });
        supabaseService.insertTransaction(welcomeTx);
      }
    }

    this.saveUsers(users);
    supabaseService.upsertUser(targetUser);
    return { success: true, rewardGiven: reward, referrerName };
  }

  public rejectUser(userId: string, reason: string): { success: boolean; error?: string } {
    const users = this.getUsers();
    const userIndex = users.findIndex((u) => u.id === userId);
    if (userIndex === -1) return { success: false, error: 'Usuário não encontrado' };

    const targetUser = users[userIndex];
    const settings = this.getSettings();

    targetUser.status = 'rejected';
    targetUser.rejectionReason = reason || 'Documentação ou dados divergentes na verificação.';

    if (targetUser.referredByUserId) {
      const referrerIndex = users.findIndex((u) => u.id === targetUser.referredByUserId);
      if (referrerIndex !== -1) {
        users[referrerIndex].pendingTokens = Math.max(
          0,
          (users[referrerIndex].pendingTokens || 0) - settings.rewardPerReferral,
        );
        supabaseService.upsertUser(users[referrerIndex]);
      }
    }

    this.saveUsers(users);
    supabaseService.upsertUser(targetUser);
    return { success: true };
  }

  public adjustUserTokens(
    userId: string,
    amount: number,
    description: string,
  ): { success: boolean; error?: string } {
    const users = this.getUsers();
    const userIndex = users.findIndex((u) => u.id === userId);
    if (userIndex === -1) return { success: false, error: 'Usuário não encontrado' };

    const user = users[userIndex];
    user.tokenBalance = Math.max(0, (user.tokenBalance || 0) + amount);

    const tx = this.addTransaction({
      userId: user.id,
      userName: user.name,
      type: 'admin_adjustment',
      amount,
      description: description || 'Ajuste manual administrativo de Tokens LEE',
      createdAt: new Date().toISOString(),
      status: 'completed',
    });

    this.saveUsers(users);
    supabaseService.upsertUser(user);
    supabaseService.insertTransaction(tx);
    return { success: true };
  }

  // --- TRANSACTIONS ---
  public getTransactions(userId?: string): TokenTransaction[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      const list: TokenTransaction[] = data ? JSON.parse(data) : INITIAL_TRANSACTIONS;
      if (userId) {
        return list.filter((t) => t.userId === userId);
      }
      return list;
    } catch {
      return [];
    }
  }

  public addTransaction(tx: Omit<TokenTransaction, 'id'>): TokenTransaction {
    const transactions = this.getTransactions();
    const newTx: TokenTransaction = {
      ...tx,
      id: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    };
    transactions.unshift(newTx);
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
    this.notify();
    supabaseService.insertTransaction(newTx);
    return newTx;
  }

  // --- WITHDRAWALS (SAQUES DE TOKENS LEE) ---
  public getWithdrawals(userId?: string): WithdrawalRequest[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.WITHDRAWALS);
      const list: WithdrawalRequest[] = data ? JSON.parse(data) : INITIAL_WITHDRAWALS;
      if (userId) {
        return list.filter((w) => w.userId === userId);
      }
      return list;
    } catch {
      return [];
    }
  }

  public saveWithdrawals(withdrawals: WithdrawalRequest[]) {
    localStorage.setItem(STORAGE_KEYS.WITHDRAWALS, JSON.stringify(withdrawals));
    this.notify();
  }

  public async requestWithdrawal(params: {
    userId: string;
    tokenAmount: number;
    walletAddress: string;
    walletProvider: 'metamask' | 'trustwallet';
    network?: 'polygon';
  }): Promise<{ success: boolean; error?: string; withdrawal?: WithdrawalRequest }> {
    const user = this.getUserById(params.userId);
    if (!user) return { success: false, error: 'Usuário não encontrado.' };

    const settings = this.getSettings();
    if (params.tokenAmount < settings.minWithdrawalTokens - 0.000000001) {
      return {
        success: false,
        error: `O saque mínimo permitido é de ${formatLEE(settings.minWithdrawalTokens)} Tokens LEE.`,
      };
    }

    if (user.tokenBalance < params.tokenAmount - 0.000000001) {
      return { success: false, error: 'Saldo insuficiente de Tokens LEE.' };
    }

    const cleanAddress = params.walletAddress.trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(cleanAddress)) {
      return {
        success: false,
        error: 'Endereço de carteira Polygon inválido. Deve começar com 0x e conter 42 caracteres hexadecimais.',
      };
    }

    const normalizedTokenAmount = parseFloat(Number(params.tokenAmount).toFixed(8));
    const brlAmount = parseFloat((normalizedTokenAmount * settings.tokenValueBrl).toFixed(8));

    const users = this.getUsers();
    const userIdx = users.findIndex((u) => u.id === params.userId);
    if (userIdx !== -1) {
      users[userIdx].tokenBalance = Math.max(0, parseFloat((users[userIdx].tokenBalance - normalizedTokenAmount).toFixed(8)));
      this.saveUsers(users);

      const userPersisted = await supabaseService.upsertUser(users[userIdx]);
      if (!userPersisted) {
        const fullSync = await supabaseService.syncAllToSupabase({
          users: this.getUsers(),
          settings: this.getSettings(),
          withdrawals: this.getWithdrawals(),
          transactions: this.getTransactions(),
        });

        if (!fullSync.success) {
          return {
            success: false,
            error: 'Não foi possível sincronizar o usuário e a solicitação ao banco. Verifique a conexão do Supabase e a tabela public.users.',
          };
        }
      }
    }

    const withdrawals = this.getWithdrawals();
    const newWithdrawal: WithdrawalRequest = {
      id: `wd_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      userId: user.id,
      userName: user.name,
      userCpf: user.cpf,
      userEmail: user.email,
      walletAddress: cleanAddress,
      walletProvider: params.walletProvider,
      network: 'polygon',
      tokenAmount: normalizedTokenAmount,
      tokenRateBrl: settings.tokenValueBrl,
      brlAmount,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    withdrawals.unshift(newWithdrawal);
    this.saveWithdrawals(withdrawals);

    const saved = await supabaseService.upsertWithdrawal(newWithdrawal);
    if (!saved) {
      const fullSync = await supabaseService.syncAllToSupabase({
        users: this.getUsers(),
        settings: this.getSettings(),
        withdrawals: this.getWithdrawals(),
        transactions: this.getTransactions(),
      });

      if (!fullSync.success) {
        return {
          success: false,
          error: 'A solicitação foi salva localmente, mas não foi enviada para a tabela withdrawals do Supabase. Verifique a conexão com o banco e a estrutura da tabela public.withdrawals.',
          withdrawal: newWithdrawal,
        };
      }
    }

    const providerLabel = params.walletProvider === 'metamask' ? 'MetaMask' : 'Trust Wallet';
    const tx = this.addTransaction({
      userId: user.id,
      userName: user.name,
      type: 'redemption',
      amount: -params.tokenAmount,
      description: `Solicitação de Saque (${providerLabel} - Rede Polygon): ${params.tokenAmount} LEE para ${cleanAddress.slice(0, 6)}...${cleanAddress.slice(-4)}`,
      createdAt: new Date().toISOString(),
      status: 'pending',
    });
    await supabaseService.insertTransaction(tx);

    return { success: true, withdrawal: newWithdrawal };
  }

  public async approveWithdrawal(
    withdrawalId: string,
    proofOfPayment?: string,
    adminNotes?: string,
  ): Promise<{ success: boolean; error?: string; withdrawal?: WithdrawalRequest }> {
    const withdrawals = this.getWithdrawals();
    const item = withdrawals.find((w) => w.id === withdrawalId);
    if (!item) return { success: false, error: 'Solicitação de saque não encontrada.' };

    if (item.status === 'approved') {
      return { success: false, error: 'Este saque já foi aprovado e liquidado na rede Polygon.' };
    }

    item.status = 'approved';
    item.processedAt = new Date().toISOString();
    item.processedBy = 'Administrador Master';
    item.proofOfPayment = proofOfPayment || `0x${Array.from({length: 64}, () => Math.floor(Math.random()*16).toString(16)).join('')}`;
    item.txHash = item.proofOfPayment;
    item.adminNotes = adminNotes || 'Transferência realizada com sucesso na rede Polygon PoS.';

    this.saveWithdrawals(withdrawals);
    const saved = await supabaseService.upsertWithdrawal(item);
    if (!saved) {
      return { success: false, error: 'Não foi possível registrar a aprovação do saque no Supabase.' };
    }

    const transactions = this.getTransactions();
    const tx = transactions.find(
      (t) => t.userId === item.userId && t.type === 'redemption' && t.status === 'pending',
    );
    if (tx) {
      tx.status = 'completed';
      tx.description = `${tx.description} [LIQUIDADO POLYGON]`;
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
      await supabaseService.insertTransaction(tx);
    }

    return { success: true, withdrawal: item };
  }

  public async rejectWithdrawal(
    withdrawalId: string,
    rejectionReason: string,
    adminNotes?: string,
  ): Promise<{ success: boolean; error?: string }> {
    const withdrawals = this.getWithdrawals();
    const item = withdrawals.find((w) => w.id === withdrawalId);
    if (!item) return { success: false, error: 'Solicitação de saque não encontrada.' };

    if (item.status !== 'pending') {
      return { success: false, error: 'Apenas saques pendentes podem ser recusados.' };
    }

    item.status = 'rejected';
    item.processedAt = new Date().toISOString();
    item.processedBy = 'Administrador Master';
    item.rejectionReason = rejectionReason || 'Dados bancários ou chave PIX incorreta.';
    item.adminNotes = adminNotes;

    const users = this.getUsers();
    const userIdx = users.findIndex((u) => u.id === item.userId);
    if (userIdx !== -1) {
      users[userIdx].tokenBalance += item.tokenAmount;
      this.saveUsers(users);
      await supabaseService.upsertUser(users[userIdx]);
    }

    const refundTx = this.addTransaction({
      userId: item.userId,
      userName: item.userName,
      type: 'withdrawal_refund',
      amount: item.tokenAmount,
      description: `Estorno de Saque PIX recusado (+${item.tokenAmount} LEE): ${item.rejectionReason}`,
      createdAt: new Date().toISOString(),
      status: 'completed',
    });

    this.saveWithdrawals(withdrawals);
    const saved = await supabaseService.upsertWithdrawal(item);
    if (!saved) {
      return { success: false, error: 'Não foi possível registrar a recusa do saque no Supabase.' };
    }
    await supabaseService.insertTransaction(refundTx);
    return { success: true };
  }

  // --- SUPABASE MANUAL SYNC ACTIONS ---
  public async syncWithSupabase(): Promise<{ success: boolean; message: string; count?: number }> {
    const res = await supabaseService.syncAllToSupabase({
      users: this.getUsers(),
      settings: this.getSettings(),
      withdrawals: this.getWithdrawals(),
      transactions: this.getTransactions(),
    });

    if (res.success) {
      return { success: true, message: `Sincronização concluída com sucesso! (${res.count} registros salvos)` };
    }
    return { success: false, message: res.error || 'Falha ao sincronizar com o Supabase' };
  }

  public async importFromSupabase(): Promise<{ success: boolean; message: string }> {
    const res = await supabaseService.fetchAllFromSupabase();
    if (res.success && res.data) {
      this.saveUsers(res.data.users);
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(res.data.settings));
      this.saveWithdrawals(res.data.withdrawals);
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(res.data.transactions));

      // Synchronize active session if user is logged in
      const current = this.getCurrentUser();
      if (current) {
        const updatedCurrent = res.data.users.find((u) => u.id === current.id);
        if (updatedCurrent) {
          localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(updatedCurrent));
        }
      }

      this.notify();
      return { success: true, message: 'Dados importados do Supabase com sucesso!' };
    }
    return { success: false, message: res.error || 'Falha ao carregar dados do Supabase' };
  }

  // --- RESET DEMO DATA ---
  public resetToDefaults() {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(INITIAL_TRANSACTIONS));
    localStorage.setItem(STORAGE_KEYS.WITHDRAWALS, JSON.stringify(INITIAL_WITHDRAWALS));
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    this.notify();
  }
}

export const storageService = new StorageService();
