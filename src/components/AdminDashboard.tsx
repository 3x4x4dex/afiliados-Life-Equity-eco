import React, { useState } from 'react';
import { User, TokenSettings } from '../types';
import { storageService } from '../services/storageService';
import { formatBRL, formatLEE, formatDate, formatDateShort, isValidBirthDate } from '../utils/formatters';
import { LeeTokenIcon } from './LeeTokenIcon';
import { AdminWithdrawalsManager } from './AdminWithdrawalsManager';
import {
  ShieldAlert,
  Users,
  CheckCircle2,
  XCircle,
  Sliders,
  Sparkles,
  Search,
  Filter,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Clock,
  ArrowRight,
  Gift,
  Plus,
  Minus,
  Save,
  Check,
  Award,
  CreditCard,
  Calendar,
  X,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { useToast } from './Toast';
import confetti from 'canvas-confetti';

interface AdminDashboardProps {
  currentUser: User;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = () => {
  const { showToast } = useToast();
  const settings = storageService.getSettings();
  const allUsers = storageService.getUsers();
  const allTransactions = storageService.getTransactions();
  const allWithdrawals = storageService.getWithdrawals();

  const [activeTab, setActiveTab] = useState<'pending' | 'withdrawals' | 'settings' | 'users' | 'ranking'>('pending');

  // Token Settings Form State
  const [rewardPerReferral, setRewardPerReferral] = useState<number>(settings.rewardPerReferral);
  const [welcomeBonus, setWelcomeBonus] = useState<number>(settings.welcomeBonus);
  const [tokenValueBrl, setTokenValueBrl] = useState<number>(settings.tokenValueBrl);
  const [minWithdrawalTokens, setMinWithdrawalTokens] = useState<number>(settings.minWithdrawalTokens);

  // User Filter & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  // Modal States
  const [rejectingUser, setRejectingUser] = useState<User | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [adjustingUser, setAdjustingUser] = useState<User | null>(null);
  const [adjustmentAmount, setAdjustmentAmount] = useState<number>(50);
  const [adjustmentReason, setAdjustmentReason] = useState('');

  // Pending users & withdrawals
  const pendingUsers = allUsers.filter((u) => u.status === 'pending');
  const approvedUsers = allUsers.filter((u) => u.status === 'approved');
  const pendingWithdrawals = allWithdrawals.filter((w) => w.status === 'pending');

  // Top Referrers ranking
  const affiliatesRanking = allUsers
    .filter((u) => u.role !== 'admin')
    .map((u) => {
      const referrals = allUsers.filter((ref) => ref.referredByUserId === u.id);
      const approvedCount = referrals.filter((ref) => ref.status === 'approved').length;
      const pendingCount = referrals.filter((ref) => ref.status === 'pending').length;
      return {
        user: u,
        approvedCount,
        pendingCount,
        totalTokensEarned: approvedCount * settings.rewardPerReferral,
      };
    })
    .sort((a, b) => b.approvedCount - a.approvedCount || b.user.tokenBalance - a.user.tokenBalance);

  // Handle Approving a user
  const handleApproveUser = (user: User) => {
    const res = storageService.approveUser(user.id);
    if (res.success) {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10B981', '#F59E0B', '#6366F1'],
      });

      if (res.referrerName) {
        showToast(
          'Cadastro Aprovado!',
          `Usuário ${user.name} aprovado. +${res.rewardGiven} Tokens LEE creditados para ${res.referrerName}!`,
          'success',
        );
      } else {
        showToast(
          'Cadastro Aprovado!',
          `Usuário ${user.name} aprovado com sucesso!`,
          'success',
        );
      }
    } else {
      showToast('Erro ao aprovar', res.error, 'error');
    }
  };

  // Handle Rejecting a user
  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingUser) return;

    const res = storageService.rejectUser(rejectingUser.id, rejectionReason);
    if (res.success) {
      showToast('Cadastro Recusado', `O cadastro de ${rejectingUser.name} foi recusado.`, 'info');
      setRejectingUser(null);
      setRejectionReason('');
    } else {
      showToast('Erro ao recusar', res.error, 'error');
    }
  };

  // Handle Token Settings Save
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await storageService.updateSettings({
        rewardPerReferral: Number(rewardPerReferral),
        welcomeBonus: Number(welcomeBonus),
        tokenValueBrl: Number(tokenValueBrl),
        minWithdrawalTokens: Number(minWithdrawalTokens),
      });

      showToast(
        'Configurações Salvas!',
        `Recompensa por indicação atualizada para ${rewardPerReferral} Tokens LEE.`,
        'success',
      );
    } catch (error) {
      showToast('Erro ao salvar', 'Não foi possível atualizar as regras de token e afiliado.', 'error');
    }
  };

  // Handle Manual Token Adjustment
  const handleConfirmTokenAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingUser) return;

    const res = storageService.adjustUserTokens(
      adjustingUser.id,
      adjustmentAmount,
      adjustmentReason || 'Ajuste manual administrativo',
    );

    if (res.success) {
      showToast(
        'Saldo Atualizado!',
        `${adjustmentAmount > 0 ? '+' : ''}${adjustmentAmount} LEE ajustados para ${adjustingUser.name}.`,
        'success',
      );
      setAdjustingUser(null);
      setAdjustmentAmount(50);
      setAdjustmentReason('');
    } else {
      showToast('Erro ao ajustar', res.error, 'error');
    }
  };

  // Total tokens in circulation
  const totalTokensDistributed = allUsers.reduce((sum, u) => sum + (u.tokenBalance || 0), 0);

  // Filtered users list
  const filteredUsers = allUsers.filter((u) => {
    const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
    const matchesSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.cpf.includes(searchTerm) ||
      u.referralCode.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header Banner */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-indigo-950/80 via-slate-900 to-slate-900 border border-indigo-500/30 shadow-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-100">Painel de Controle do Administrador</h2>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 uppercase font-mono font-bold">
                Gestão Master
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Aprovação de cadastros, liquidação de saques via carteiras MetaMask/Trust Wallet na rede Polygon e gestão de tokens.
            </p>
          </div>
        </div>

        {/* Header Right: Quick Values */}
        <div className="flex flex-wrap items-center gap-2 self-stretch lg:self-auto">
          <div className="p-2.5 px-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
            <div className="text-[9px] uppercase font-bold text-slate-400">Tokens / Indicação</div>
            <div className="text-xs font-black text-amber-300 font-mono">
              {settings.rewardPerReferral} LEE
            </div>
          </div>

          <div className="p-2.5 px-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
            <div className="text-[9px] uppercase font-bold text-slate-400">Cotação</div>
            <div className="text-xs font-black text-emerald-400 font-mono">
              1 LEE = {formatBRL(settings.tokenValueBrl)}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Top Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {/* Pending Approvals Card */}
        <div
          onClick={() => setActiveTab('pending')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            pendingUsers.length > 0
              ? 'bg-amber-500/15 border-amber-500/40 shadow-lg shadow-amber-950/30 hover:border-amber-400'
              : 'bg-slate-900 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
              Fila de Cadastros
            </span>
            {pendingUsers.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            )}
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-300 font-mono">
            {pendingUsers.length}
          </div>
          <div className="text-[10px] text-amber-200/80 mt-1">
            {pendingUsers.length === 1 ? '1 cadastro pendente' : `${pendingUsers.length} cadastros pendentes`}
          </div>
        </div>

        {/* Pending Withdrawals Card */}
        <div
          onClick={() => setActiveTab('withdrawals')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            pendingWithdrawals.length > 0
              ? 'bg-emerald-500/15 border-emerald-500/40 shadow-lg shadow-emerald-950/30 hover:border-emerald-400'
              : 'bg-slate-900 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-purple-400 animate-pulse" />
              Saques Polygon Pendentes
            </span>
            {pendingWithdrawals.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-purple-500 text-white font-bold text-[9px]">
                {pendingWithdrawals.length}
              </span>
            )}
          </div>
          <div className="text-2xl sm:text-3xl font-black text-purple-300 font-mono">
            {formatLEE(pendingWithdrawals.reduce((acc, w) => acc + w.tokenAmount, 0))} LEE
          </div>
          <div className="text-[10px] text-purple-200/80 mt-1">
            {pendingWithdrawals.length} solicitações na rede Polygon
          </div>
        </div>

        {/* Total Users */}
        <div
          onClick={() => setActiveTab('users')}
          className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-1.5 text-slate-400 text-xs font-semibold mb-1">
            <Users className="w-4 h-4 text-blue-400" />
            Usuários Cadastrados
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-100 font-mono">
            {allUsers.length}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">
            {approvedUsers.length} aprovados
          </div>
        </div>

        {/* Total LEE Distributed */}
        <div
          onClick={() => setActiveTab('settings')}
          className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-1.5 text-slate-400 text-xs font-semibold mb-1">
            <LeeTokenIcon size={16} />
            Tokens em Circulação
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-300 font-mono">
            {formatLEE(totalTokensDistributed)}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">
            ≈ {formatBRL(totalTokensDistributed * settings.tokenValueBrl)}
          </div>
        </div>
      </div>

      {/* 3. Navigation Tabs */}
      <div className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden shadow-2xl">
        <div className="flex flex-wrap items-center border-b border-slate-800 px-4 sm:px-6 pt-3 gap-2 sm:gap-6 bg-slate-950/40">
          <button
            onClick={() => setActiveTab('pending')}
            className={`pb-3 text-xs sm:text-sm font-bold transition-all relative flex items-center gap-2 cursor-pointer ${
              activeTab === 'pending'
                ? 'text-amber-300 border-b-2 border-amber-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Clock className="w-4 h-4" />
            Aprovações de Cadastros
            {pendingUsers.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-[10px]">
                {pendingUsers.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('withdrawals')}
            className={`pb-3 text-xs sm:text-sm font-bold transition-all relative flex items-center gap-2 cursor-pointer ${
              activeTab === 'withdrawals'
                ? 'text-purple-300 border-b-2 border-purple-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wallet className="w-4 h-4 text-purple-400" />
            Gestão de Saques (Polygon)
            {pendingWithdrawals.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-purple-500 text-white font-black text-[10px]">
                {pendingWithdrawals.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`pb-3 text-xs sm:text-sm font-bold transition-all relative flex items-center gap-2 cursor-pointer ${
              activeTab === 'settings'
                ? 'text-amber-300 border-b-2 border-amber-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders className="w-4 h-4" />
            Regras de Tokens & Afiliado
          </button>

          <button
            onClick={() => setActiveTab('users')}
            className={`pb-3 text-xs sm:text-sm font-bold transition-all relative flex items-center gap-2 cursor-pointer ${
              activeTab === 'users'
                ? 'text-amber-300 border-b-2 border-amber-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            Todos os Usuários ({allUsers.length})
          </button>

          <button
            onClick={() => setActiveTab('ranking')}
            className={`pb-3 text-xs sm:text-sm font-bold transition-all relative flex items-center gap-2 cursor-pointer ${
              activeTab === 'ranking'
                ? 'text-amber-300 border-b-2 border-amber-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Award className="w-4 h-4" />
            Top Afiliados
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-4 sm:p-6">
          {/* TAB 1: PENDING USER APPROVALS */}
          {activeTab === 'pending' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                    Fila de Moderação de Cadastros
                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {pendingUsers.length} aguardando análise
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Ao aprovar um cadastro, o indicador receberá <strong>+{settings.rewardPerReferral} Tokens LEE</strong> automaticamente.
                  </p>
                </div>
              </div>

              {pendingUsers.length === 0 ? (
                <div className="text-center py-12 px-4 rounded-2xl bg-slate-950/40 border border-slate-800">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 mx-auto flex items-center justify-center mb-3">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-200">Fila Limpa!</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                    Não há novos cadastros pendentes de aprovação no momento.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {pendingUsers.map((user) => {
                    const birthInfo = isValidBirthDate(user.birthDate);
                    return (
                      <div
                        key={user.id}
                        className="p-4 sm:p-5 rounded-2xl bg-slate-950/70 border border-slate-800 hover:border-slate-700 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        {/* User details */}
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm sm:text-base text-slate-100">{user.name}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold uppercase">
                              Pendente
                            </span>
                            <span className="text-xs text-slate-400">
                              Cadastrado em {formatDate(user.createdAt)}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                            <div className="flex items-center gap-1.5 text-slate-300">
                              <CreditCard className="w-3.5 h-3.5 text-slate-500" />
                              <span className="text-slate-400">CPF:</span>
                              <span className="font-mono font-medium text-slate-200">{user.cpf}</span>
                            </div>

                            <div className="flex items-center gap-1.5 text-slate-300">
                              <Calendar className="w-3.5 h-3.5 text-slate-500" />
                              <span className="text-slate-400">Nascimento:</span>
                              <span className="font-mono font-medium text-slate-200">
                                {user.birthDate} {birthInfo.age ? `(${birthInfo.age} anos)` : ''}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 text-slate-300 col-span-2 sm:col-span-1">
                              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                              <span className="text-slate-400">Código gerado:</span>
                              <span className="font-mono font-bold text-amber-300">{user.referralCode}</span>
                            </div>
                          </div>

                          {/* Referrer Info Banner */}
                          {user.referredByUserName ? (
                            <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-500/10 to-indigo-500/10 border border-amber-500/20 text-xs flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Gift className="w-4 h-4 text-amber-400 flex-shrink-0" />
                                <span>
                                  Indicado por: <strong className="text-amber-200">{user.referredByUserName}</strong>{' '}
                                  (Código: <span className="font-mono">{user.referredByCode}</span>)
                                </span>
                              </div>
                              <div className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                                +{settings.rewardPerReferral} LEE para o indicador
                              </div>
                            </div>
                          ) : (
                            <div className="text-[11px] text-slate-500 italic">
                              Cadastro direto (sem código de indicação)
                            </div>
                          )}
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-2 flex-shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-800">
                          <button
                            onClick={() => handleApproveUser(user)}
                            className="flex-1 lg:flex-initial px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs shadow-md shadow-emerald-500/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Aprovar Cadastro
                          </button>

                          <button
                            onClick={() => {
                              setRejectingUser(user);
                              setRejectionReason('');
                            }}
                            className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                            Recusar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: WITHDRAWALS MANAGEMENT (DASHBOARD ADMIN DE SAQUES PIX) */}
          {activeTab === 'withdrawals' && (
            <AdminWithdrawalsManager settings={settings} />
          )}

          {/* TAB 3: TOKEN SETTINGS & REWARD RULES */}
          {activeTab === 'settings' && (
            <div className="max-w-2xl">
              <div className="mb-5">
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-amber-400" />
                  Predefinição de Quantidade de Tokens LEE
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Defina a quantidade de Tokens LEE concedida aos usuários por cada indicação aprovada e configure as regras de conversão financeira.
                </p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-5">
                {/* 1. Tokens por indicação aprovada */}
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <LeeTokenIcon size={18} />
                      Tokens LEE por Indicação Aprovada
                    </label>
                    <span className="text-[11px] font-mono text-emerald-400 font-bold">
                      ≈ {formatBRL(rewardPerReferral * tokenValueBrl)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Quantidade de tokens que quem indicou receberá no momento em que o cadastro do amigo for aprovado.
                  </p>
                  <div className="relative">
                    <input
                      type="number"
                      required
                      min="1"
                      max="10000"
                      value={rewardPerReferral}
                      onChange={(e) => setRewardPerReferral(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 font-mono font-bold text-sm focus:outline-none focus:border-amber-500"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs font-bold text-amber-400 pointer-events-none">
                      TOKENS LEE
                    </div>
                  </div>
                </div>

                {/* 2. Bônus de boas-vindas */}
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                      <Gift className="w-4 h-4 text-indigo-400" />
                      Bônus de Boas-Vindas para o Convidado
                    </label>
                    <span className="text-[11px] font-mono text-slate-400">
                      ≈ {formatBRL(welcomeBonus * tokenValueBrl)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Tokens creditados na carteira do novo usuário que usou o código de um amigo após a aprovação.
                  </p>
                  <div className="relative">
                    <input
                      type="number"
                      required
                      min="0"
                      max="5000"
                      value={welcomeBonus}
                      onChange={(e) => setWelcomeBonus(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 font-mono font-bold text-sm focus:outline-none focus:border-amber-500"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs font-bold text-slate-400 pointer-events-none">
                      TOKENS LEE
                    </div>
                  </div>
                </div>

                {/* 3. Cotação do Token em Reais */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                    <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                      <DollarSign className="w-4 h-4 text-emerald-400" />
                      Valor do Token LEE (em R$)
                    </label>
                    <p className="text-[11px] text-slate-400">Cotação base para resgates e conversões (até 8 casas decimais).</p>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.00000001"
                        min="0.00000001"
                        required
                        value={tokenValueBrl}
                        onChange={(e) => setTokenValueBrl(Number(e.target.value))}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-emerald-400 font-mono font-bold text-sm focus:outline-none focus:border-amber-500"
                      />
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs font-bold text-slate-400 pointer-events-none">
                        BRL (R$)
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                    <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 text-amber-400" />
                      Saque Mínimo de Tokens
                    </label>
                    <p className="text-[11px] text-slate-400">Quantidade mínima exigida para saque (até 8 casas decimais).</p>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.00000001"
                        min="0.00000001"
                        required
                        value={minWithdrawalTokens}
                        onChange={(e) => setMinWithdrawalTokens(Number(e.target.value))}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 font-mono font-bold text-sm focus:outline-none focus:border-amber-500"
                      />
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs font-bold text-slate-400 pointer-events-none">
                        LEE
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <Save className="w-4 h-4" />
                  Salvar Novas Regras de Tokens
                </button>
              </form>
            </div>
          )}

          {/* TAB 4: ALL USERS LIST & TOKEN ADJUSTMENTS */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              {/* Filter controls */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar por Nome, CPF ou Código..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                  {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors uppercase tracking-wider ${
                        statusFilter === st
                          ? 'bg-amber-500/20 border border-amber-500/40 text-amber-300'
                          : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {st === 'all'
                        ? 'Todos'
                        : st === 'pending'
                        ? 'Pendentes'
                        : st === 'approved'
                        ? 'Aprovados'
                        : 'Recusados'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Users table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                      <th className="pb-3 pl-2">Usuário / Afiliado</th>
                      <th className="pb-3">CPF</th>
                      <th className="pb-3">Código</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3 text-right">Saldo LEE</th>
                      <th className="pb-3 text-right pr-2">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3 pl-2">
                          <div className="font-semibold text-slate-100">{u.name}</div>
                          <div className="text-[10px] text-slate-400">
                            Nasc: {u.birthDate} • {u.role === 'admin' ? 'Administrador' : 'Usuário'}
                          </div>
                        </td>
                        <td className="py-3 font-mono text-slate-300">{u.cpf}</td>
                        <td className="py-3 font-mono font-bold text-amber-300">{u.referralCode}</td>
                        <td className="py-3">
                          {u.status === 'approved' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-semibold">
                              <CheckCircle2 className="w-3 h-3" /> Aprovado
                            </span>
                          )}
                          {u.status === 'pending' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 text-[10px] font-semibold">
                              <Clock className="w-3 h-3" /> Pendente
                            </span>
                          )}
                          {u.status === 'rejected' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/30 text-[10px] font-semibold">
                              <XCircle className="w-3 h-3" /> Recusado
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-right font-mono font-bold text-amber-300">
                          {formatLEE(u.tokenBalance)} LEE
                        </td>
                        <td className="py-3 text-right pr-2">
                          <div className="flex items-center justify-end gap-1.5">
                            {u.status === 'pending' && (
                              <button
                                onClick={() => handleApproveUser(u)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30 text-[11px] font-semibold"
                                title="Aprovar"
                              >
                                Aprovar
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setAdjustingUser(u);
                                setAdjustmentAmount(50);
                                setAdjustmentReason('');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium border border-slate-700 cursor-pointer"
                              title="Ajustar tokens"
                            >
                              Ajustar LEE
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: TOP AFFILIATES RANKING */}
          {activeTab === 'ranking' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" />
                  Ranking dos Maiores Afiliados
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Usuários com o maior número de indicações aprovadas no sistema.
                </p>
              </div>

              <div className="space-y-2.5">
                {affiliatesRanking.map((item, idx) => (
                  <div
                    key={item.user.id}
                    className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-xl font-bold flex items-center justify-center font-mono ${
                          idx === 0
                            ? 'bg-amber-500 text-slate-950'
                            : idx === 1
                            ? 'bg-slate-300 text-slate-950'
                            : idx === 2
                            ? 'bg-amber-800 text-amber-100'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        #{idx + 1}
                      </div>
                      <div>
                        <div className="font-bold text-slate-100">{item.user.name}</div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-2">
                          <span>Código: <strong className="text-amber-300 font-mono">{item.user.referralCode}</strong></span>
                          <span>• {item.approvedCount} indicações aprovadas</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-mono font-black text-amber-300 text-sm">
                        {formatLEE(item.user.tokenBalance)} LEE
                      </div>
                      <div className="text-[10px] text-slate-400">
                        ≈ {formatBRL(item.user.tokenBalance * settings.tokenValueBrl)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal: Rejection Reason for Registration */}
      {rejectingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-rose-500/40 p-6 text-slate-100 shadow-2xl">
            <h3 className="text-lg font-bold text-rose-300 flex items-center gap-2 mb-2">
              <XCircle className="w-5 h-5" />
              Recusar Cadastro de {rejectingUser.name}
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Informe a justificativa da recusa para notificar o usuário:
            </p>

            <form onSubmit={handleConfirmReject} className="space-y-4">
              <textarea
                required
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Ex: CPF ou data de nascimento divergente com a base de dados..."
                className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-rose-500"
              />

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectingUser(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs"
                >
                  Confirmar Recusa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Manual Token Adjustment */}
      {adjustingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-amber-500/40 p-6 text-slate-100 shadow-2xl">
            <h3 className="text-lg font-bold text-amber-300 flex items-center gap-2 mb-1">
              <LeeTokenIcon size={22} />
              Ajustar Saldo de Tokens LEE
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Usuário: <strong>{adjustingUser.name}</strong> (Saldo Atual:{' '}
              <span className="font-mono text-amber-300">{formatLEE(adjustingUser.tokenBalance)} LEE</span>)
            </p>

            <form onSubmit={handleConfirmTokenAdjustment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Quantidade a Adicionar / Subtrair (+ ou -)
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustmentAmount((prev) => -Math.abs(prev))}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                      adjustmentAmount < 0
                        ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <Minus className="w-3.5 h-3.5 inline mr-1" />
                    Subtrair
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustmentAmount((prev) => Math.abs(prev))}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                      adjustmentAmount > 0
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5 inline mr-1" />
                    Adicionar
                  </button>
                  <input
                    type="number"
                    step="0.00000001"
                    required
                    value={adjustmentAmount}
                    onChange={(e) => setAdjustmentAmount(Number(e.target.value))}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono font-bold text-sm focus:outline-none focus:border-amber-500 text-right"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Motivo / Justificativa do Ajuste
                </label>
                <input
                  type="text"
                  required
                  value={adjustmentReason}
                  onChange={(e) => setAdjustmentReason(e.target.value)}
                  placeholder="Ex: Bonificação de campanha especial de comissões..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustingUser(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
                >
                  Salvar Ajuste
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
