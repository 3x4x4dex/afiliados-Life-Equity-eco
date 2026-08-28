import React, { useState } from 'react';
import { User, TokenSettings } from '../types';
import {
  X,
  Copy,
  Check,
  Share2,
  MessageCircle,
  QrCode,
  Sparkles,
} from 'lucide-react';
import { useToast } from './Toast';
import { LeeTokenIcon } from './LeeTokenIcon';

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
  settings: TokenSettings;
}

export const QRCodeModal: React.FC<QRCodeModalProps> = ({
  isOpen,
  onClose,
  user,
  settings,
}) => {
  const { showToast } = useToast();
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!isOpen) return null;

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://lee.app';
  const referralUrl = `${currentOrigin}?ref=${user.referralCode}`;
  const whatsappText = encodeURIComponent(
    `Cadastre-se na plataforma de afiliados LEE Token com meu código de indicação ${user.referralCode} e ganhe +${settings.welcomeBonus} Tokens LEE após a aprovação! Acesse: ${referralUrl}`,
  );

  const handleCopyLink = () => {
    navigator.clipboard.writeText(referralUrl);
    setCopiedLink(true);
    showToast('Link copiado!', 'Link de indicação copiado para a área de transferência.', 'success');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(user.referralCode);
    setCopiedCode(true);
    showToast('Código copiado!', `Código ${user.referralCode} copiado com sucesso.`, 'success');
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Generate a high-contrast SVG QR Code visual representation
  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
    referralUrl,
  )}&bgcolor=0f172a&color=f59e0b&margin=10`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl p-6 text-slate-100 my-8 text-center">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex justify-center mb-3">
          <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/30">
            <LeeTokenIcon size={32} />
          </div>
        </div>

        <h3 className="text-lg font-bold text-slate-100">Compartilhar Indicação</h3>
        <p className="text-xs text-slate-400 mt-1">
          Apresente o QR Code ou compartilhe seu link exclusivo
        </p>

        {/* QR Code Container */}
        <div className="my-5 p-4 rounded-2xl bg-slate-950 border border-amber-500/30 inline-block shadow-inner">
          <img
            src={qrApiUrl}
            alt={`QR Code para ${user.referralCode}`}
            className="w-44 h-44 rounded-xl mx-auto"
            onError={(e) => {
              // Fallback if offline
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="mt-2 text-[11px] font-mono text-amber-300 font-bold tracking-wider">
            {user.referralCode}
          </div>
        </div>

        {/* Reward pill */}
        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 mb-4 flex items-center justify-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>
            Recompensa: <strong>+{settings.rewardPerReferral} LEE</strong> por indicação aprovada
          </span>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          <a
            href={`https://wa.me/?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-950"
          >
            <MessageCircle className="w-4 h-4" />
            Enviar via WhatsApp
          </a>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleCopyLink}
              className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? 'Copiado!' : 'Copiar Link'}
            </button>

            <button
              onClick={handleCopyCode}
              className="py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
              {copiedCode ? 'Copiado!' : 'Copiar Código'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
