import React, { useState, useEffect } from 'react';
import { User, TokenSettings, WalletProvider } from '../types';
import { storageService } from '../services/storageService';
import { formatBRL, formatLEE } from '../utils/formatters';
import { LeeTokenIcon } from './LeeTokenIcon';
import {
  X,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  ExternalLink,
  Copy,
  Check,
  Layers,
  Wallet,
} from 'lucide-react';
import { useToast } from './Toast';
import confetti from 'canvas-confetti';

interface WithdrawalModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
  settings: TokenSettings;
}

export const WithdrawalModal: React.FC<WithdrawalModalProps> = ({
  isOpen,
  onClose,
  user,
  settings,
}) => {
  const { showToast } = useToast();
  const [tokenAmount, setTokenAmount] = useState<number>(
    Math.min(user.tokenBalance, settings.minWithdrawalTokens || 0),
  );
  const [walletProvider, setWalletProvider] = useState<WalletProvider>('metamask');
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [connectedViaWeb3, setConnectedViaWeb3] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setIsSuccess(false);
      setTokenAmount(Math.min(user.tokenBalance, settings.minWithdrawalTokens || 0));
    }
  }, [isOpen, user.tokenBalance, settings.minWithdrawalTokens]);

  if (!isOpen) return null;

  const brlEquivalent = (tokenAmount || 0) * settings.tokenValueBrl;
  const isAddressValid = /^0x[a-fA-F0-9]{40}$/.test(walletAddress.trim());

  const setPercentage = (pct: number) => {
    const calculated = parseFloat(((user.tokenBalance * pct) / 100).toFixed(8));
    setTokenAmount(Math.max(0, calculated));
  };

  // Connect via Web3 Provider (MetaMask or Trust Wallet)
  const handleConnectWallet = async () => {
    setErrorMsg(null);
    setIsConnecting(true);

    try {
      const ethereum = (window as any).ethereum;

      if (!ethereum) {
        setErrorMsg(
          walletProvider === 'metamask'
            ? 'Extensão da MetaMask não detectada no navegador. Você pode digitar ou colar o endereço da sua carteira Polygon abaixo.'
            : 'Trust Wallet não detectada no navegador. Você pode digitar ou colar o endereço da sua carteira Polygon abaixo.',
        );
        setIsConnecting(false);
        return;
      }

      // Request accounts
      const accounts = await ethereum.request({
        method: 'eth_requestAccounts',
      });

      if (!accounts || accounts.length === 0) {
        throw new Error('Nenhuma conta selecionada na carteira.');
      }

      const selectedAddress = accounts[0];

      // Switch or Add Polygon Mainnet (Chain ID 137 / 0x89)
      try {
        await ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x89' }],
        });
      } catch (switchError: any) {
        if (switchError.code === 4902 || switchError.data?.originalError?.code === 4902) {
          await ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: '0x89',
                chainName: 'Polygon Mainnet',
                nativeCurrency: {
                  name: 'POL',
                  symbol: 'POL',
                  decimals: 18,
                },
                rpcUrls: ['https://polygon-rpc.com/'],
                blockExplorerUrls: ['https://polygonscan.com/'],
              },
            ],
          });
        }
      }

      setWalletAddress(selectedAddress);
      setConnectedViaWeb3(true);
      showToast(
        'Carteira Conectada!',
        `Endereço Polygon (${selectedAddress.slice(0, 6)}...${selectedAddress.slice(-4)}) sincronizado na Rede Polygon.`,
        'success',
      );
    } catch (err: any) {
      console.error('Wallet connection error:', err);
      setErrorMsg(err.message || 'Erro ao conectar à carteira Web3.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (tokenAmount < settings.minWithdrawalTokens - 0.000000001) {
      setErrorMsg(`O valor mínimo para saque é de ${formatLEE(settings.minWithdrawalTokens)} Tokens LEE.`);
      return;
    }

    if (tokenAmount > user.tokenBalance + 0.000000001) {
      setErrorMsg('Saldo insuficiente de Tokens LEE.');
      return;
    }

    const cleanAddress = walletAddress.trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(cleanAddress)) {
      setErrorMsg(
        'Endereço de carteira Polygon inválido. O endereço deve começar com "0x" e possuir 42 caracteres hexadecimais.',
      );
      return;
    }

    const res = await storageService.requestWithdrawal({
      userId: user.id,
      tokenAmount,
      walletAddress: cleanAddress,
      walletProvider,
      network: 'polygon',
    });

    if (!res.success) {
      setErrorMsg(res.error || 'Erro ao processar solicitação de saque.');
      return;
    }

    setIsSuccess(true);
    confetti({
      particleCount: 60,
      spread: 70,
      origin: { y: 0.6 },
    });
    showToast(
      'Saque Polygon Solicitado!',
      `Resgate de ${formatLEE(tokenAmount)} LEE para sua carteira ${walletProvider === 'metamask' ? 'MetaMask' : 'Trust Wallet'} enviado para processamento.`,
      'success',
    );
  };

  const handleFinish = () => {
    setIsSuccess(false);
    onClose();
  };

  const handleCopySubmittedAddress = () => {
    navigator.clipboard.writeText(walletAddress.trim());
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl p-5 sm:p-6 text-slate-100 my-8 animate-in fade-in zoom-in-95 duration-150">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {isSuccess ? (
          <div className="text-center py-4 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500/20 to-emerald-500/20 border border-purple-500/40 mx-auto flex items-center justify-center text-purple-300">
              <CheckCircle2 className="w-8 h-8 text-emerald-400" />
            </div>

            <div>
              <h3 className="text-xl font-bold text-slate-100">Saque Polygon Solicitado com Sucesso!</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Sua solicitação de resgate para a <strong>Rede Polygon (PoS)</strong> foi registrada e será liquidada diretamente na sua carteira.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-left space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Tokens Solicitados:</span>
                <span className="font-bold text-amber-300 text-sm font-mono">{formatLEE(tokenAmount)} LEE</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Estimativa em BRL:</span>
                <span className="font-bold text-emerald-400 text-sm font-mono">{formatBRL(brlEquivalent)}</span>
              </div>
              <div className="flex justify-between items-center border-t border-slate-800 pt-2">
                <span className="text-slate-400">Rede Blockchain:</span>
                <span className="inline-flex items-center gap-1.5 font-bold text-purple-300">
                  <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping" />
                  Polygon PoS Mainnet (Chain ID 137)
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Carteira Destino:</span>
                <span className="font-semibold text-slate-200 capitalize">
                  {walletProvider === 'metamask' ? '🦊 MetaMask' : '🛡️ Trust Wallet'}
                </span>
              </div>
              <div className="border-t border-slate-800 pt-2">
                <span className="text-slate-400 block mb-1">Endereço Polygon:</span>
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800">
                  <span className="font-mono text-purple-200 truncate max-w-[280px]">
                    {walletAddress.trim()}
                  </span>
                  <button
                    onClick={handleCopySubmittedAddress}
                    className="p-1 text-slate-400 hover:text-white"
                    title="Copiar endereço"
                  >
                    {copiedAddress ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              onClick={handleFinish}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-purple-900/30 transition-all cursor-pointer"
            >
              Concluir e Voltar ao Painel
            </button>
          </div>
        ) : (
          <div>
            {/* Modal Header */}
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  Saque de Tokens LEE
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 uppercase font-mono font-bold">
                    Rede Polygon
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  Exclusivo via carteiras <strong>MetaMask</strong> ou <strong>Trust Wallet</strong>
                </p>
              </div>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* 1. Wallet Selection (MetaMask vs Trust Wallet) */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Selecione sua Carteira Web3
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWalletProvider('metamask')}
                    className={`p-3 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                      walletProvider === 'metamask'
                        ? 'bg-orange-500/15 border-orange-500 text-orange-200 shadow-md shadow-orange-950/30 ring-1 ring-orange-500/50'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <span className="text-2xl">🦊</span>
                    <div className="text-left">
                      <div className="font-bold text-xs">MetaMask</div>
                      <div className="text-[10px] text-slate-400">Rede Polygon (PoS)</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWalletProvider('trustwallet')}
                    className={`p-3 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                      walletProvider === 'trustwallet'
                        ? 'bg-blue-500/15 border-blue-500 text-blue-200 shadow-md shadow-blue-950/30 ring-1 ring-blue-500/50'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <span className="text-2xl">🛡️</span>
                    <div className="text-left">
                      <div className="font-bold text-xs">Trust Wallet</div>
                      <div className="text-[10px] text-slate-400">Rede Polygon (PoS)</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* 2. Polygon Network Specifications Banner */}
              <div className="p-3 rounded-xl bg-gradient-to-r from-purple-950/40 via-slate-950 to-slate-950 border border-purple-500/30 text-xs flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300 font-bold">
                    <Layers className="w-4 h-4 text-purple-400" />
                  </div>
                  <div>
                    <div className="font-bold text-purple-200">Rede Polygon (PoS)</div>
                    <div className="text-[10px] text-slate-400">Chain ID: 137 (0x89) • Taxa de Gás em MATIC / POL</div>
                  </div>
                </div>
                <a
                  href="https://polygonscan.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] text-purple-400 hover:text-purple-300 flex items-center gap-1 font-semibold"
                >
                  PolygonScan <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* 3. Token Amount selection */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-slate-300">Quantidade de Tokens LEE</label>
                  <span className="text-[11px] text-amber-400 font-medium">
                    Disponível: {formatLEE(user.tokenBalance)} LEE
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    step="0.00000001"
                    min={settings.minWithdrawalTokens}
                    max={user.tokenBalance}
                    value={tokenAmount || ''}
                    onChange={(e) => setTokenAmount(Number(e.target.value))}
                    className="w-full pl-3 pr-20 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-100 font-mono text-sm focus:outline-none focus:border-purple-500/80"
                  />
                  <div className="absolute inset-y-1.5 right-1.5 flex items-center gap-1">
                    <span className="text-xs font-bold text-amber-400 mr-1">LEE</span>
                  </div>
                </div>

                {/* Percentage shortcuts */}
                <div className="grid grid-cols-4 gap-1.5 mt-2">
                  {[25, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setPercentage(pct)}
                      className="py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      {pct === 100 ? 'Máx (100%)' : `${pct}%`}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Conversion card preview */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Total a Receber na Carteira
                  </div>
                  <div className="text-xl font-black text-purple-300 font-mono flex items-baseline gap-1.5">
                    <span>{formatLEE(tokenAmount)}</span>
                    <span className="text-xs font-bold text-amber-400">LEE</span>
                  </div>
                </div>
                <div className="text-right text-[11px] text-slate-400">
                  <span>Valor de Referência:</span>
                  <div className="font-mono text-emerald-400 font-bold text-sm">
                    {formatBRL(brlEquivalent)}
                  </div>
                </div>
              </div>

              {/* 5. Wallet Address input with Web3 auto-connect */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Endereço da Carteira Polygon (0x...)
                  </label>
                  <button
                    type="button"
                    onClick={handleConnectWallet}
                    disabled={isConnecting}
                    className="text-[11px] font-semibold text-purple-400 hover:text-purple-300 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-purple-400" />
                    {isConnecting ? 'Conectando...' : 'Conectar Carteira (Web3)'}
                  </button>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    required
                    value={walletAddress}
                    onChange={(e) => {
                      setWalletAddress(e.target.value);
                      setConnectedViaWeb3(false);
                    }}
                    placeholder="0x71C... ou conecte sua carteira acima"
                    className={`w-full pl-3 pr-10 py-2.5 rounded-xl bg-slate-950/80 border text-slate-100 font-mono text-xs focus:outline-none transition-colors ${
                      walletAddress
                        ? isAddressValid
                          ? 'border-emerald-500/60 focus:border-emerald-400'
                          : 'border-rose-500/60 focus:border-rose-400'
                        : 'border-slate-800 focus:border-purple-500'
                    }`}
                  />
                  <div className="absolute inset-y-0 right-2.5 flex items-center">
                    {walletAddress && isAddressValid && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    )}
                    {walletAddress && !isAddressValid && (
                      <AlertCircle className="w-4 h-4 text-rose-400" />
                    )}
                  </div>
                </div>

                {connectedViaWeb3 && (
                  <div className="mt-1 text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Conectado com sucesso via Web3 na Rede Polygon
                  </div>
                )}
                {walletAddress && !isAddressValid && (
                  <div className="mt-1 text-[10px] text-rose-400">
                    Formato inválido. O endereço deve conter 42 caracteres hexadecimais iniciando com 0x.
                  </div>
                )}
              </div>

              <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                Mínimo para saque: <strong>{formatLEE(settings.minWithdrawalTokens)} LEE</strong> (≈ {formatBRL(settings.minWithdrawalTokens * settings.tokenValueBrl)})
              </div>

              <button
                type="submit"
                disabled={user.tokenBalance < settings.minWithdrawalTokens - 0.000000001 || tokenAmount <= 0 || !isAddressValid}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 text-white font-bold text-sm hover:from-purple-500 hover:to-indigo-500 shadow-lg shadow-purple-900/30 active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Wallet className="w-4 h-4" />
                Confirmar Solicitação de Saque na Polygon
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
