import React, { useEffect, useState } from 'react';
import { WithdrawalRequest, TokenSettings } from '../types';
import { storageService } from '../services/storageService';
import { supabaseService } from '../services/supabaseService';
import { formatBRL, formatLEE, formatDate } from '../utils/formatters';
import { LeeTokenIcon } from './LeeTokenIcon';
import {
  DollarSign,
  Clock,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Search,
  Filter,
  Download,
  AlertTriangle,
  FileText,
  UserCheck,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  X,
  Layers,
  Wallet,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { useToast } from './Toast';
import confetti from 'canvas-confetti';

interface AdminWithdrawalsManagerProps {
  settings: TokenSettings;
}

export const AdminWithdrawalsManager: React.FC<AdminWithdrawalsManagerProps> = ({ settings }) => {
  const { showToast } = useToast();
  const [allWithdrawals, setAllWithdrawals] = useState<WithdrawalRequest[]>(() => storageService.getWithdrawals());

  useEffect(() => {
    const syncWithdrawals = async () => {
      if (supabaseService.getConfig().isConnected) {
        const res = await storageService.importFromSupabase();
        if (res.success) {
          setAllWithdrawals(storageService.getWithdrawals());
        }
      }
      setAllWithdrawals(storageService.getWithdrawals());
    };

    void syncWithdrawals();

    const unsubscribe = storageService.subscribe(() => {
      setAllWithdrawals(storageService.getWithdrawals());
    });

    return () => unsubscribe();
  }, []);

  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modals
  const [approvingWd, setApprovingWd] = useState<WithdrawalRequest | null>(null);
  const [txHash, setTxHash] = useState('');
  const [adminNotes, setAdminNotes] = useState('');

  const [rejectingWd, setRejectingWd] = useState<WithdrawalRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Filtering
  const filteredWithdrawals = allWithdrawals.filter((w) => {
    const matchesStatus = statusFilter === 'all' || w.status === statusFilter;
    const search = searchTerm.toLowerCase();
    const addr = (w.walletAddress || w.pixKey || '').toLowerCase();
    const matchesSearch =
      w.userName.toLowerCase().includes(search) ||
      w.userCpf.includes(search) ||
      addr.includes(search) ||
      (w.walletProvider && w.walletProvider.toLowerCase().includes(search));
    return matchesStatus && matchesSearch;
  });

  // Financial Summaries
  const pendingList = allWithdrawals.filter((w) => w.status === 'pending');
  const approvedList = allWithdrawals.filter((w) => w.status === 'approved');
  const rejectedList = allWithdrawals.filter((w) => w.status === 'rejected');

  const totalPendingLee = pendingList.reduce((sum, w) => sum + w.tokenAmount, 0);
  const totalPendingBrl = pendingList.reduce((sum, w) => sum + w.brlAmount, 0);

  const totalApprovedLee = approvedList.reduce((sum, w) => sum + w.tokenAmount, 0);
  const totalApprovedBrl = approvedList.reduce((sum, w) => sum + w.brlAmount, 0);

  // Copy Wallet Address
  const handleCopyWallet = (address: string, id: string) => {
    navigator.clipboard.writeText(address);
    setCopiedId(id);
    showToast('Endereço Copiado!', `Endereço Polygon (${address.slice(0, 6)}...${address.slice(-4)}) copiado.`, 'info');
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Generate Sample TX Hash
  const generateTxHash = () => {
    const hash = `0x${Array.from({ length: 64 }, () =>
      Math.floor(Math.random() * 16).toString(16),
    ).join('')}`;
    setTxHash(hash);
  };

  // Confirm Approval
  const handleConfirmApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingWd) return;

    const finalHash =
      txHash.trim() ||
      `0x${Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;

    const res = await storageService.approveWithdrawal(
      approvingWd.id,
      finalHash,
      adminNotes.trim() || 'Transferência realizada com sucesso na rede Polygon PoS.',
    );

    if (res.success) {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
      });
      showToast(
        'Saque Polygon Liquidado!',
        `Pagamento de ${formatLEE(approvingWd.tokenAmount)} LEE para ${approvingWd.userName} foi registrado na rede Polygon.`,
        'success',
      );
      setApprovingWd(null);
      setTxHash('');
      setAdminNotes('');
    } else {
      showToast('Erro ao aprovar', res.error, 'error');
    }
  };

  // Confirm Rejection & Refund
  const handleConfirmRejection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingWd) return;

    const res = await storageService.rejectWithdrawal(
      rejectingWd.id,
      rejectionReason.trim() || 'Endereço de carteira Polygon incorreto ou não suportado.',
    );

    if (res.success) {
      showToast(
        'Saque Recusado e Tokens Estornados',
        `+${rejectingWd.tokenAmount} Tokens LEE foram estornados de volta para a conta de ${rejectingWd.userName}.`,
        'info',
      );
      setRejectingWd(null);
      setRejectionReason('');
    } else {
      showToast('Erro ao recusar', res.error, 'error');
    }
  };

  // Export CSV for Web3 Polygon Batch Processing
  const handleExportCsv = () => {
    if (filteredWithdrawals.length === 0) {
      showToast('Nenhum dado', 'Não há saques na lista filtrada para exportar.', 'info');
      return;
    }

    const headers = [
      'ID_Saque',
      'Nome_Afiliado',
      'CPF',
      'Carteira_Provedor',
      'Rede',
      'Endereco_Polygon',
      'Tokens_LEE',
      'Valor_BRL_Ref',
      'Status',
      'Data_Solicitacao',
      'Hash_PolygonScan',
    ];
    const rows = filteredWithdrawals.map((w) => [
      w.id,
      `"${w.userName}"`,
      `"${w.userCpf}"`,
      w.walletProvider || 'metamask',
      'Polygon (Chain ID 137)',
      `"${w.walletAddress || w.pixKey || ''}"`,
      w.tokenAmount,
      w.brlAmount.toFixed(2),
      w.status,
      `"${formatDate(w.createdAt)}"`,
      `"${w.txHash || w.proofOfPayment || ''}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `saques_polygon_lee_${new Date().toISOString().slice(0, 10)}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast(
      'Relatório Polygon Exportado!',
      'Arquivo CSV com os endereços Polygon e solicitações gerado com sucesso.',
      'success',
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. Metric Cards for Polygon Withdrawals */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Pending Withdrawals Card */}
        <div
          onClick={() => setStatusFilter('pending')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            pendingList.length > 0
              ? 'bg-amber-500/10 border-amber-500/40 shadow-lg shadow-amber-950/20'
              : 'bg-slate-900 border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-amber-300 mb-1">
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
              Aguardando Liquidação Polygon
            </span>
            <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono text-[10px]">
              {pendingList.length} pedidos
            </span>
          </div>
          <div className="text-2xl font-black text-amber-300 font-mono">
            {formatLEE(totalPendingLee)} LEE
          </div>
          <div className="text-[11px] text-amber-200/80 mt-1 flex items-center gap-1">
            <span className="text-slate-400">Ref. em Reais:</span>
            <strong>{formatBRL(totalPendingBrl)}</strong>
          </div>
        </div>

        {/* Paid / Settled Withdrawals Card */}
        <div
          onClick={() => setStatusFilter('approved')}
          className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-bold text-purple-300 mb-1">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-purple-400" />
              Liquidados na Rede Polygon
            </span>
            <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-mono text-[10px]">
              {approvedList.length} transferidos
            </span>
          </div>
          <div className="text-2xl font-black text-purple-300 font-mono">
            {formatLEE(totalApprovedLee)} LEE
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Total transferido via MetaMask / Trust Wallet
          </div>
        </div>

        {/* Polygon Network Specs Card */}
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-xs font-bold text-slate-300 mb-1">
            <span className="flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-purple-400" />
              Rede de Saque
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 font-mono font-bold">
              Chain 137
            </span>
          </div>
          <div className="text-xl font-black text-slate-100 font-mono flex items-center gap-1.5">
            <span>Polygon PoS</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
            <span>Mínimo: <strong>{formatLEE(settings.minWithdrawalTokens)} LEE</strong></span>
            <a
              href="https://polygonscan.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-purple-400 hover:text-purple-300 flex items-center gap-1 text-[11px]"
            >
              PolygonScan <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>

      {/* 2. Filter & Actions Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-900/60 p-3.5 rounded-2xl border border-slate-800">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por Afiliado, CPF ou Carteira 0x..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
          />
        </div>

        {/* Filter Pills & Export */}
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-purple-600 text-white font-bold shadow-md shadow-purple-600/30'
                  : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {st === 'all'
                ? `Todos (${allWithdrawals.length})`
                : st === 'pending'
                ? `Pendentes (${pendingList.length})`
                : st === 'approved'
                ? `Liquidados (${approvedList.length})`
                : `Recusados (${rejectedList.length})`}
            </button>
          ))}

          <button
            onClick={handleExportCsv}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Exportar dados para pagamento em lote na Polygon"
          >
            <Download className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden sm:inline">Exportar</span> CSV
          </button>
        </div>
      </div>

      {/* 3. Withdrawals List Cards */}
      {filteredWithdrawals.length === 0 ? (
        <div className="text-center py-14 px-4 rounded-2xl bg-slate-950/40 border border-slate-800">
          <div className="w-12 h-12 rounded-2xl bg-slate-800/80 text-slate-400 mx-auto flex items-center justify-center mb-3">
            <Wallet className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-slate-200">Nenhum saque encontrado</h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
            Não há solicitações de saque correspondentes ao filtro selecionado.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredWithdrawals.map((wd) => {
            const rawAddress = wd.walletAddress || wd.pixKey || '';
            const isPolygonAddress = rawAddress.startsWith('0x');
            const provider = wd.walletProvider || 'metamask';

            return (
              <div
                key={wd.id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                  wd.status === 'pending'
                    ? 'bg-slate-950/90 border-amber-500/40 hover:border-amber-400 shadow-lg shadow-amber-950/10'
                    : wd.status === 'approved'
                    ? 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    : 'bg-slate-950/40 border-rose-950/40 opacity-80'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: User & Wallet Info */}
                  <div className="space-y-2.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-bold text-slate-100 text-sm sm:text-base">
                        {wd.userName}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">CPF: {wd.userCpf}</span>

                      {/* Wallet Provider Badge */}
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300">
                        {provider === 'trustwallet' ? '🛡️ Trust Wallet' : '🦊 MetaMask'}
                      </span>

                      {/* Network Badge */}
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300">
                        Rede Polygon PoS
                      </span>

                      {/* Status Badges */}
                      {wd.status === 'pending' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          <Clock className="w-3 h-3" /> Aguardando Liquidação
                        </span>
                      )}
                      {wd.status === 'approved' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Liquidado na Polygon
                        </span>
                      )}
                      {wd.status === 'rejected' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                          <XCircle className="w-3 h-3" /> Recusado (Tokens Estornados)
                        </span>
                      )}
                    </div>

                    {/* Polygon Wallet Address Row with Copy & PolygonScan */}
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 overflow-hidden">
                        <Wallet className="w-4 h-4 text-purple-400 flex-shrink-0" />
                        <div className="truncate">
                          <span className="text-slate-400">Endereço Polygon: </span>
                          <strong className="font-mono text-purple-200 font-semibold select-all">
                            {rawAddress}
                          </strong>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        {isPolygonAddress && (
                          <a
                            href={`https://polygonscan.com/address/${rawAddress}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-300 hover:text-white font-medium text-[11px] flex items-center gap-1 transition-colors"
                            title="Ver carteira no PolygonScan"
                          >
                            PolygonScan <ExternalLink className="w-3 h-3" />
                          </a>
                        )}

                        <button
                          onClick={() => handleCopyWallet(rawAddress, wd.id)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-medium text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          {copiedId === wd.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Copiado!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copiar Endereço</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Extra info for approved/rejected */}
                    {wd.status === 'approved' && (wd.txHash || wd.proofOfPayment) && (
                      <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-2 pt-0.5">
                        <span>Hash Polygon: </span>
                        <strong className="font-mono text-purple-300 truncate max-w-xs sm:max-w-md">
                          {wd.txHash || wd.proofOfPayment}
                        </strong>
                        {(wd.txHash || wd.proofOfPayment)?.startsWith('0x') && (
                          <a
                            href={`https://polygonscan.com/tx/${wd.txHash || wd.proofOfPayment}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-purple-400 hover:text-purple-300 flex items-center gap-1 underline text-[10px]"
                          >
                            Ver no PolygonScan <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {wd.processedAt && <span>• Processado em {formatDate(wd.processedAt)}</span>}
                      </div>
                    )}

                    {wd.status === 'rejected' && (
                      <div className="text-[11px] text-rose-300/90 bg-rose-950/30 p-2 rounded-lg border border-rose-500/20">
                        <strong>Motivo da Recusa:</strong> {wd.rejectionReason}
                      </div>
                    )}

                    <div className="text-[10px] text-slate-500">
                      Solicitado em {formatDate(wd.createdAt)}
                    </div>
                  </div>

                  {/* Right: Amounts & Action Buttons */}
                  <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-800 flex-shrink-0">
                    <div className="text-left lg:text-right">
                      <div className="text-xl sm:text-2xl font-black text-purple-300 font-mono flex items-baseline justify-end gap-1">
                        <span>{formatLEE(wd.tokenAmount)}</span>
                        <span className="text-xs font-bold text-amber-400">LEE</span>
                      </div>
                      <div className="text-xs font-bold text-emerald-400 font-mono">
                        ≈ {formatBRL(wd.brlAmount)}
                      </div>
                    </div>

                    {/* Actions for pending withdrawals */}
                    {wd.status === 'pending' && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setApprovingWd(wd);
                            generateTxHash();
                            setAdminNotes('Transferência de Tokens LEE efetuada na rede Polygon.');
                          }}
                          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md shadow-purple-900/30 flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Aprovar & Liquidar
                        </button>

                        <button
                          onClick={() => {
                            setRejectingWd(wd);
                            setRejectionReason('Endereço de carteira Polygon incorreto ou incompatível.');
                          }}
                          className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-semibold text-xs transition-colors cursor-pointer"
                          title="Recusar saque e estornar tokens para o afiliado"
                        >
                          <XCircle className="w-4 h-4" />
                          Recusar
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Confirm Approval & Insert Polygon Tx Hash */}
      {approvingWd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-purple-500/40 p-6 text-slate-100 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-purple-300 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-purple-400" />
                Liquidar Saque na Rede Polygon
              </h3>
              <button
                onClick={() => setApprovingWd(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-400">Afiliado:</span>
                <strong className="text-slate-200">{approvingWd.userName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Carteira ({approvingWd.walletProvider || 'MetaMask'}):</span>
                <span className="font-mono text-purple-300 font-bold truncate max-w-[200px]">
                  {approvingWd.walletAddress || approvingWd.pixKey}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-1.5">
                <span className="text-slate-400">Tokens a Enviar:</span>
                <span className="text-purple-300 font-black text-sm font-mono">
                  {formatLEE(approvingWd.tokenAmount)} LEE ({formatBRL(approvingWd.brlAmount)})
                </span>
              </div>
            </div>

            <form onSubmit={handleConfirmApproval} className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Hash da Transação Polygon (TxHash)
                  </label>
                  <button
                    type="button"
                    onClick={generateTxHash}
                    className="text-[10px] text-purple-400 hover:text-purple-300 flex items-center gap-1 font-semibold cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" /> Gerar Hash Automático
                  </button>
                </div>
                <input
                  type="text"
                  value={txHash}
                  onChange={(e) => setTxHash(e.target.value)}
                  placeholder="0x..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Observações Internas (Opcional)
                </label>
                <input
                  type="text"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Ex: Transferido via MetaMask Admin na Rede Polygon"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setApprovingWd(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-purple-900/30 cursor-pointer"
                >
                  Confirmar Liquidação Polygon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Confirm Rejection & Refund */}
      {rejectingWd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-rose-500/40 p-6 text-slate-100 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-rose-300 flex items-center gap-2">
                <XCircle className="w-5 h-5 text-rose-400" />
                Recusar Solicitação de Saque
              </h3>
              <button
                onClick={() => setRejectingWd(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <strong>Atenção:</strong> Ao recusar,{' '}
                <strong className="text-amber-300">+{rejectingWd.tokenAmount} Tokens LEE</strong> serão estornados automaticamente para a carteira de {rejectingWd.userName}.
              </div>
            </div>

            <form onSubmit={handleConfirmRejection} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Justificativa para o Afiliado
                </label>
                <textarea
                  required
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Ex: O endereço de carteira informado não é válido na rede Polygon..."
                  className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectingWd(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/20 cursor-pointer"
                >
                  Recusar e Estornar Tokens
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
