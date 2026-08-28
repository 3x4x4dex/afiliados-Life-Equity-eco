import React, { useState } from 'react';
import { User, TokenSettings } from '../types';
import { storageService } from '../services/storageService';
import { formatBRL, formatLEE, formatDate, formatDateShort } from '../utils/formatters';
import { maskCPF } from '../utils/cpfValidator';
import { LeeTokenIcon } from './LeeTokenIcon';
import {
  Users,
  Copy,
  Check,
  Share2,
  QrCode,
  Sparkles,
  Gift,
  Clock,
  CheckCircle2,
  XCircle,
  TrendingUp,
  DollarSign,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  CreditCard,
  AlertTriangle,
  MessageCircle,
  ShieldCheck,
  Receipt,
  Wallet,
} from 'lucide-react';
import { useToast } from './Toast';
import { WithdrawalModal } from './WithdrawalModal';
import { QRCodeModal } from './QRCodeModal';

interface UserDashboardProps {
  currentUser: User;
}

export const UserDashboard: React.FC<UserDashboardProps> = ({ currentUser }) => {
  const { showToast } = useToast();
  const settings = storageService.getSettings();
  const allUsers = storageService.getUsers();
  const allTransactions = storageService.getTransactions(currentUser.id);
  const myWithdrawals = storageService.getWithdrawals(currentUser.id);

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showWithdrawalModal, setShowWithdrawalModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'referrals' | 'withdrawals' | 'transactions'>('referrals');

  // Find all referrals made by this user
  const myReferrals = allUsers.filter((u) => u.referredByUserId === currentUser.id);
  const approvedReferrals = myReferrals.filter((u) => u.status === 'approved');
  const pendingReferrals = myReferrals.filter((u) => u.status === 'pending');
  const rejectedReferrals = myReferrals.filter((u) => u.status === 'rejected');

  const pendingWithdrawalsCount = myWithdrawals.filter((w) => w.status === 'pending').length;

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://lee.app';
  const referralLink = `${currentOrigin}?ref=${currentUser.referralCode}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(referralLink);
    setCopiedLink(true);
    showToast('Link de indicação copiado!', 'Envie para amigos para receber Tokens LEE.', 'success');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(currentUser.referralCode);
    setCopiedCode(true);
    showToast('Código copiado!', `Código ${currentUser.referralCode} copiado.`, 'success');
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const whatsappMsg = encodeURIComponent(
    `Cadastre-se na plataforma LEE Token com meu código de indicação ${currentUser.referralCode} e ganhe Tokens LEE! Acesse: ${referralLink}`,
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Status Banner for Pending / Rejected Users */}
      {currentUser.status === 'pending' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 shadow-xl shadow-amber-950/20">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex-shrink-0 mt-0.5 sm:mt-0">
                <Clock className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h3 className="text-base font-bold text-amber-100 flex items-center gap-2">
                  Cadastro em Análise pela Moderação
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-300 uppercase font-mono">
                    Pendente
                  </span>
                </h3>
                <p className="text-xs text-amber-200/80 mt-1 max-w-2xl leading-relaxed">
                  Seus dados cadastrais (CPF {maskCPF(currentUser.cpf)}, Data de Nascimento {currentUser.birthDate}) estão sob revisão do administrador. Assim que o cadastro for aprovado, seu bônus será liberado e você poderá resgatar tokens.
                </p>
              </div>
            </div>

            <div className="text-xs font-medium text-amber-300/90 bg-amber-950/40 px-3 py-1.5 rounded-xl border border-amber-500/20 whitespace-nowrap self-stretch sm:self-auto text-center">
              Recompensa configurada: <strong>{settings.rewardPerReferral} LEE</strong> por indicação
            </div>
          </div>
        </div>
      )}

      {currentUser.status === 'rejected' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-rose-950/50 border border-rose-500/40 text-rose-200 shadow-xl">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex-shrink-0">
              <XCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-rose-100">Cadastro Não Aprovado</h3>
              <p className="text-xs text-rose-200/80 mt-1">
                Motivo informado pelo administrador:{' '}
                <strong className="text-rose-300">{currentUser.rejectionReason || 'Dados cadastrais divergentes'}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2. Top Overview: Wallet & Affiliate Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Wallet Balance Card */}
        <div className="lg:col-span-1 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/30 border border-amber-500/30 p-5 sm:p-6 shadow-2xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 -mt-6 -mr-6 w-32 h-32 rounded-full bg-amber-500/10 blur-2xl pointer-events-none" />

          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <LeeTokenIcon size={24} />
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">Carteira de Tokens</span>
              </div>
              {currentUser.status === 'approved' ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full font-semibold">
                  <ShieldCheck className="w-3 h-3" /> Conta Verificada
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full font-semibold">
                  <Clock className="w-3 h-3" /> Em Análise
                </span>
              )}
            </div>

            <div className="space-y-1">
              <div className="text-3xl sm:text-4xl font-black text-amber-300 tracking-tight flex items-baseline gap-2">
                <span>{formatLEE(currentUser.tokenBalance)}</span>
                <span className="text-lg font-bold text-amber-400/80">LEE</span>
              </div>
              <div className="text-sm font-semibold text-slate-300">
                ≈ {formatBRL(currentUser.tokenBalance * settings.tokenValueBrl)}
                <span className="text-xs font-normal text-slate-500 ml-1.5">
                  (Cotação: 1 LEE = {formatBRL(settings.tokenValueBrl)})
                </span>
              </div>
            </div>

            {/* Pending Tokens Notice */}
            {currentUser.pendingTokens > 0 && (
              <div className="mt-3.5 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Tokens em análise:
                </span>
                <span className="font-bold font-mono">+{formatLEE(currentUser.pendingTokens)} LEE</span>
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-800 flex items-center gap-2">
            <button
              onClick={() => setShowWithdrawalModal(true)}
              disabled={currentUser.status !== 'approved' || currentUser.tokenBalance < settings.minWithdrawalTokens - 0.000000001}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md shadow-purple-900/30 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5" />
              Solicitar Saque (Rede Polygon)
            </button>
            <button
              onClick={() => setShowQrModal(true)}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Ver QR Code de Indicação"
            >
              <QrCode className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Affiliate Link & Share Box */}
        <div className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
                  <Gift className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                  Seu Link & Código de Indicação
                </h3>
              </div>
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                <Sparkles className="w-3 h-3 text-emerald-400" />
                Ganhe +{settings.rewardPerReferral} LEE por aprovação
              </div>
            </div>

            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Compartilhe seu código ou link exclusivo. Quando um amigo se cadastrar com o seu código e o cadastro for <strong>aprovado pelo administrador</strong>, você ganha automaticamente <strong className="text-amber-300">{settings.rewardPerReferral} Tokens LEE</strong>!
            </p>

            {/* Inputs & copy buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Código */}
              <div className="sm:col-span-1 p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Seu Código</div>
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono font-black text-base text-amber-300 tracking-wider">
                    {currentUser.referralCode}
                  </span>
                  <button
                    onClick={handleCopyCode}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                    title="Copiar código"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Link Completo */}
              <div className="sm:col-span-2 p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Link de Convite Direto</div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-slate-300 truncate max-w-[240px] sm:max-w-xs">
                    {referralLink}
                  </span>
                  <button
                    onClick={handleCopyLink}
                    className="flex-shrink-0 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 text-amber-300 font-semibold text-xs flex items-center gap-1 transition-all"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedLink ? 'Copiado!' : 'Copiar'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Social share buttons */}
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] text-slate-400">
              Convidado também ganha: <strong>+{settings.welcomeBonus} LEE</strong> de bônus
            </div>
            <div className="flex items-center gap-2">
              <a
                href={`https://wa.me/?text=${whatsappMsg}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>
              <button
                onClick={() => setShowQrModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors"
              >
                <QrCode className="w-3.5 h-3.5 text-amber-400" />
                QR Code
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
            <Users className="w-3.5 h-3.5 text-blue-400" />
            Total Indicados
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-100">{myReferrals.length}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Cadastros com seu código</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            Aprovados
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-400">{approvedReferrals.length}</div>
          <div className="text-[10px] text-emerald-400/80 mt-0.5">
            +{approvedReferrals.length * settings.rewardPerReferral} LEE creditados
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            Em Análise
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-400">{pendingReferrals.length}</div>
          <div className="text-[10px] text-amber-400/80 mt-0.5">Aguardando aprovação</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
            <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
            Total Ganho
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-300">
            {formatLEE(approvedReferrals.length * settings.rewardPerReferral)}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">
            ≈ {formatBRL(approvedReferrals.length * settings.rewardPerReferral * settings.tokenValueBrl)}
          </div>
        </div>
      </div>

      {/* 4. Tabs: Referrals List & Token History & Withdrawals */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-2xl">
        {/* Tab Headers */}
        <div className="flex items-center border-b border-slate-800 px-4 sm:px-6 pt-3 gap-3 sm:gap-6 overflow-x-auto">
          <button
            onClick={() => setActiveTab('referrals')}
            className={`pb-3 text-xs sm:text-sm font-bold transition-all relative flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'referrals'
                ? 'text-amber-300 border-b-2 border-amber-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            Amigos Indicados ({myReferrals.length})
          </button>

          <button
            onClick={() => setActiveTab('withdrawals')}
            className={`pb-3 text-xs sm:text-sm font-bold transition-all relative flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'withdrawals'
                ? 'text-emerald-300 border-b-2 border-emerald-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Receipt className="w-4 h-4 text-emerald-400" />
            Meus Saques PIX ({myWithdrawals.length})
            {pendingWithdrawalsCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-[10px]">
                {pendingWithdrawalsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('transactions')}
            className={`pb-3 text-xs sm:text-sm font-bold transition-all relative flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'transactions'
                ? 'text-amber-300 border-b-2 border-amber-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LeeTokenIcon size={16} />
            Extrato de Tokens LEE ({allTransactions.length})
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-4 sm:p-6">
          {/* TAB 1: REFERRALS */}
          {activeTab === 'referrals' && (
            <div>
              {myReferrals.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <div className="w-12 h-12 rounded-2xl bg-slate-800 text-slate-500 mx-auto flex items-center justify-center mb-3">
                    <Users className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-200">Nenhum amigo indicado ainda</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                    Compartilhe seu código de indicação <strong className="text-amber-300">{currentUser.referralCode}</strong> com amigos e familiares para acumular tokens LEE.
                  </p>
                  <button
                    onClick={handleCopyLink}
                    className="mt-4 px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 text-amber-300 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copiar Meu Link de Afiliado
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                        <th className="pb-3 pl-2">Indicado</th>
                        <th className="pb-3">CPF</th>
                        <th className="pb-3">Data Cadastro</th>
                        <th className="pb-3 text-center">Status de Aprovação</th>
                        <th className="pb-3 text-right pr-2">Recompensa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {myReferrals.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-3.5 pl-2 font-medium text-slate-200">
                            <div>{item.name}</div>
                            <div className="text-[10px] text-slate-400">Nasc: {item.birthDate}</div>
                          </td>
                          <td className="py-3.5 font-mono text-slate-300">{maskCPF(item.cpf)}</td>
                          <td className="py-3.5 text-slate-400">{formatDate(item.createdAt)}</td>
                          <td className="py-3.5 text-center">
                            {item.status === 'approved' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold text-[11px]">
                                <CheckCircle2 className="w-3 h-3" /> Aprovado
                              </span>
                            )}
                            {item.status === 'pending' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 font-semibold text-[11px]">
                                <Clock className="w-3 h-3" /> Em Análise Admin
                              </span>
                            )}
                            {item.status === 'rejected' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 font-semibold text-[11px]" title={item.rejectionReason}>
                                <XCircle className="w-3 h-3" /> Recusado
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 text-right pr-2">
                            {item.status === 'approved' ? (
                              <span className="font-bold text-emerald-400 font-mono">
                                +{settings.rewardPerReferral} LEE
                              </span>
                            ) : item.status === 'pending' ? (
                              <span className="font-mono text-amber-400/80">
                                +{settings.rewardPerReferral} LEE (Pendente)
                              </span>
                            ) : (
                              <span className="text-slate-500 font-mono">0 LEE</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: MY WITHDRAWALS */}
          {activeTab === 'withdrawals' && (
            <div>
              {myWithdrawals.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-400 mx-auto flex items-center justify-center mb-3">
                    <Wallet className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-200">Nenhum saque solicitado</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                    Você pode converter seus tokens de comissão e solicitar resgate para sua carteira MetaMask ou Trust Wallet na Rede Polygon.
                  </p>
                  <button
                    onClick={() => setShowWithdrawalModal(true)}
                    disabled={currentUser.tokenBalance < settings.minWithdrawalTokens}
                    className="mt-4 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    Solicitar Meu Primeiro Saque na Polygon
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {myWithdrawals.map((wd) => {
                    const rawAddress = wd.walletAddress || wd.pixKey || '';
                    const provider = wd.walletProvider || 'metamask';

                    return (
                      <div
                        key={wd.id}
                        className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-purple-300 font-mono text-sm">
                              {formatLEE(wd.tokenAmount)} LEE
                            </span>
                            <span className="text-emerald-400 font-mono font-bold text-xs">
                              (≈ {formatBRL(wd.brlAmount)})
                            </span>

                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 font-medium">
                              {provider === 'trustwallet' ? '🛡️ Trust Wallet' : '🦊 MetaMask'}
                            </span>

                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 font-mono">
                              Rede Polygon
                            </span>

                            {wd.status === 'approved' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold">
                                <CheckCircle2 className="w-3 h-3" /> Liquidado Polygon
                              </span>
                            )}
                            {wd.status === 'pending' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-bold">
                                <Clock className="w-3 h-3" /> Aguardando Liquidação
                              </span>
                            )}
                            {wd.status === 'rejected' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[10px] font-bold">
                                <XCircle className="w-3 h-3" /> Recusado (Tokens Estornados)
                              </span>
                            )}
                          </div>

                          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                            <span>Endereço Polygon:</span>
                            <strong className="font-mono text-purple-200">{rawAddress}</strong>
                          </div>

                          {(wd.txHash || wd.proofOfPayment) && (
                            <div className="text-[11px] text-purple-300 font-mono bg-purple-950/40 p-1.5 rounded-lg border border-purple-500/20 inline-flex items-center gap-1.5 mt-1">
                              <span>TxHash Polygon: {wd.txHash || wd.proofOfPayment}</span>
                              {(wd.txHash || wd.proofOfPayment)?.startsWith('0x') && (
                                <a
                                  href={`https://polygonscan.com/tx/${wd.txHash || wd.proofOfPayment}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-purple-400 hover:text-purple-200 underline text-[10px]"
                                >
                                  Ver PolygonScan
                                </a>
                              )}
                            </div>
                          )}

                          {wd.rejectionReason && (
                            <div className="text-[11px] text-rose-300 bg-rose-950/40 p-1.5 rounded-lg border border-rose-500/20 mt-1">
                              Motivo da recusa: {wd.rejectionReason}
                            </div>
                          )}
                        </div>

                        <div className="text-right text-[11px] text-slate-500 self-start sm:self-auto">
                          Solicitado em {formatDate(wd.createdAt)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: TRANSACTIONS */}
          {activeTab === 'transactions' && (
            <div>
              {allTransactions.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  Nenhuma movimentação de tokens registrada ainda.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {allTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                            tx.amount > 0
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}
                        >
                          {tx.amount > 0 ? (
                            <ArrowDownLeft className="w-4 h-4" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-200">{tx.description}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2">
                            <span>{formatDate(tx.createdAt)}</span>
                            {tx.status === 'pending' && (
                              <span className="text-amber-400 font-medium">• Processando</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div
                          className={`font-black font-mono text-sm ${
                            tx.amount > 0 ? 'text-emerald-400' : 'text-slate-300'
                          }`}
                        >
                          {tx.amount > 0 ? `+${formatLEE(tx.amount)}` : formatLEE(tx.amount)} LEE
                        </div>
                        <div className="text-[10px] text-slate-400">
                          ≈ {formatBRL(Math.abs(tx.amount) * settings.tokenValueBrl)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <WithdrawalModal
        isOpen={showWithdrawalModal}
        onClose={() => setShowWithdrawalModal(false)}
        user={currentUser}
        settings={settings}
      />

      <QRCodeModal
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
        user={currentUser}
        settings={settings}
      />
    </div>
  );
};
