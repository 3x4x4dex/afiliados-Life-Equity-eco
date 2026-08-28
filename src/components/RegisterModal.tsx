import React, { useState, useEffect } from 'react';
import { storageService } from '../services/storageService';
import { isValidCPF, formatCPF } from '../utils/cpfValidator';
import { formatBirthDateInput, isValidBirthDate } from '../utils/formatters';
import { LeeTokenIcon } from './LeeTokenIcon';
import {
  X,
  User as UserIcon,
  CreditCard,
  Calendar,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  Gift,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { useToast } from './Toast';
import confetti from 'canvas-confetti';

interface RegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onSwitchToLogin: () => void;
  initialReferralCode?: string;
}

export const RegisterModal: React.FC<RegisterModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onSwitchToLogin,
  initialReferralCode = '',
}) => {
  const { showToast } = useToast();
  const settings = storageService.getSettings();

  const [name, setName] = useState('');
  const [cpf, setCpf] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState(initialReferralCode);
  const [email, setEmail] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [referrerPreview, setReferrerPreview] = useState<{ name: string; code: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registeredSuccessUser, setRegisteredSuccessUser] = useState<any | null>(null);

  // Sync initial referral code if supplied
  useEffect(() => {
    if (initialReferralCode) {
      setReferralCode(initialReferralCode.toUpperCase());
    }
  }, [initialReferralCode]);

  // Check referral code dynamically
  useEffect(() => {
    if (referralCode.trim().length >= 4) {
      const refUser = storageService.getUserByReferralCode(referralCode.trim());
      if (refUser) {
        setReferrerPreview({ name: refUser.name, code: refUser.referralCode });
      } else {
        setReferrerPreview(null);
      }
    } else {
      setReferrerPreview(null);
    }
  }, [referralCode]);

  if (!isOpen) return null;

  const handleCpfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCPF(e.target.value);
    setCpf(formatted);
    setErrorMsg(null);
  };

  const handleBirthDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatBirthDateInput(e.target.value);
    setBirthDate(formatted);
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // 1. Validate Nome Completo
    if (!name.trim() || name.trim().split(' ').length < 2) {
      setErrorMsg('Por favor, informe seu nome completo (nome e sobrenome).');
      return;
    }

    // 2. Validate CPF
    if (!isValidCPF(cpf)) {
      setErrorMsg('CPF inválido. Por favor, verifique os dígitos digitados.');
      return;
    }

    // 3. Validate Data de Nascimento
    const birthValidation = isValidBirthDate(birthDate);
    if (!birthValidation.valid) {
      setErrorMsg(birthValidation.error || 'Data de nascimento inválida.');
      return;
    }

    // 4. Validate Senha
    if (password.length < 3) {
      setErrorMsg('A senha deve conter no mínimo 3 caracteres.');
      return;
    }

    // 5. Validate Confirmação de Senha
    if (password !== confirmPassword) {
      setErrorMsg('As senhas não coincidem. Verifique a confirmação de senha.');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = storageService.register({
        name,
        cpf,
        birthDate,
        password,
        referralCodeInput: referralCode.trim(),
        email: email.trim() || undefined,
      });

      if (!result.success) {
        setErrorMsg(result.error || 'Erro ao realizar cadastro.');
        setIsSubmitting(false);
        return;
      }

      // Success
      setRegisteredSuccessUser(result.user);
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#F59E0B', '#FBBF24', '#10B981'],
      });

      showToast(
        'Cadastro enviado para aprovação!',
        'Seus dados foram enviados para o administrador analisar.',
        'success',
      );
    } catch (err: any) {
      setErrorMsg('Ocorreu um erro ao processar seu cadastro.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinish = () => {
    setRegisteredSuccessUser(null);
    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl p-6 sm:p-8 text-slate-100 my-8">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          aria-label="Fechar modal"
        >
          <X className="w-5 h-5" />
        </button>

        {registeredSuccessUser ? (
          /* Success Screen After Registration */
          <div className="text-center py-4 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/40 mx-auto flex items-center justify-center text-amber-400">
              <Clock className="w-8 h-8 animate-pulse" />
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5" /> Cadastro Enviado com Sucesso
              </span>
              <h2 className="text-2xl font-bold text-slate-100">Aguardando Aprovação do Administrador</h2>
              <p className="text-sm text-slate-400 mt-2 max-w-md mx-auto">
                Olá, <strong className="text-slate-200">{registeredSuccessUser.name}</strong>! Seu cadastro foi registrado com o CPF <span className="font-mono text-slate-300">{registeredSuccessUser.cpf}</span>.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-left space-y-2.5">
              <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
                <span className="text-slate-400">Status atual:</span>
                <span className="font-semibold text-amber-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Pendente de Análise
                </span>
              </div>
              <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
                <span className="text-slate-400">Seu Código de Afiliado gerado:</span>
                <span className="font-mono font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  {registeredSuccessUser.referralCode}
                </span>
              </div>
              {registeredSuccessUser.referredByUserName && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Indicado por:</span>
                  <span className="font-medium text-slate-200">{registeredSuccessUser.referredByUserName}</span>
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 text-left flex items-start gap-2.5">
              <LeeTokenIcon size={20} className="mt-0.5" />
              <div>
                <strong>Recompensas em Token LEE:</strong> Assim que o administrador aprovar seu cadastro, seu acesso e seu bônus de boas-vindas serão liberados, e quem te indicou receberá{' '}
                <strong className="text-amber-300">{settings.rewardPerReferral} Tokens LEE</strong>!
              </div>
            </div>

            <button
              onClick={handleFinish}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-bold hover:from-amber-400 hover:to-yellow-400 shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2"
            >
              Acessar Painel do Usuário
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          /* Standard Registration Form */
          <div>
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
                <LeeTokenIcon size={28} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-100">Criar Conta de Afiliado</h2>
                <p className="text-xs text-slate-400">Cadastre-se para indicar amigos e acumular Tokens LEE</p>
              </div>
            </div>

            {/* Error banner */}
            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Nome Completo */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nome Completo <span className="text-amber-400">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <UserIcon className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder="Ex: Carlos Eduardo de Oliveira"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-amber-500/80 focus:ring-1 focus:ring-amber-500/50 transition-all"
                  />
                </div>
              </div>

              {/* Grid: CPF & Data de Nascimento */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* CPF */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-300">
                      CPF <span className="text-amber-400">*</span>
                    </label>
                    {cpf.length === 14 && (
                      <span className={`text-[10px] flex items-center gap-0.5 ${isValidCPF(cpf) ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}`}>
                        {isValidCPF(cpf) ? '✓ CPF Válido' : '✗ CPF Inválido'}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      maxLength={14}
                      value={cpf}
                      onChange={handleCpfChange}
                      placeholder="000.000.000-00"
                      className={`w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950/80 border text-slate-100 placeholder-slate-500 text-sm font-mono focus:outline-none transition-all ${
                        cpf.length === 14
                          ? isValidCPF(cpf)
                            ? 'border-emerald-500/60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/40'
                            : 'border-rose-500/60 focus:border-rose-500 focus:ring-1 focus:ring-rose-500/40'
                          : 'border-slate-800 focus:border-amber-500/80 focus:ring-1 focus:ring-amber-500/50'
                      }`}
                    />
                  </div>
                </div>

                {/* Data de Nascimento */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Data de Nascimento <span className="text-amber-400">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      maxLength={10}
                      value={birthDate}
                      onChange={handleBirthDateChange}
                      placeholder="DD/MM/AAAA"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-100 placeholder-slate-500 text-sm font-mono focus:outline-none focus:border-amber-500/80 focus:ring-1 focus:ring-amber-500/50 transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Grid: Senha & Confirmação de Senha */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Senha */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Senha <span className="text-amber-400">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setErrorMsg(null);
                      }}
                      placeholder="Crie sua senha"
                      className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-amber-500/80 focus:ring-1 focus:ring-amber-500/50 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirmação de Senha */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Confirmação de Senha <span className="text-amber-400">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setErrorMsg(null);
                      }}
                      placeholder="Repita a senha"
                      className={`w-full pl-9 pr-9 py-2.5 rounded-xl bg-slate-950/80 border text-slate-100 placeholder-slate-500 text-sm focus:outline-none transition-all ${
                        confirmPassword.length > 0
                          ? confirmPassword === password
                            ? 'border-emerald-500/60 focus:border-emerald-500'
                            : 'border-rose-500/60 focus:border-rose-500'
                          : 'border-slate-800 focus:border-amber-500/80'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Código de Indicação / Afiliado */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                    <Gift className="w-3.5 h-3.5 text-amber-400" />
                    Código de Indicação (Opcional)
                  </label>
                  <span className="text-[10px] text-slate-400">
                    Bônus: +{settings.welcomeBonus} LEE
                  </span>
                </div>

                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="Ex: LEE-LUCAS88 ou deixe em branco"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/80 text-amber-300 font-mono text-sm uppercase placeholder-slate-600 focus:outline-none focus:border-amber-500/80"
                />

                {referrerPreview && (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-950/50 border border-emerald-500/30 text-emerald-300 text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>
                      Indicado por: <strong>{referrerPreview.name}</strong> ({referrerPreview.code}).
                    </span>
                  </div>
                )}
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-slate-950 font-bold text-sm hover:from-amber-400 hover:to-yellow-400 shadow-lg shadow-amber-500/20 active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center gap-2 mt-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <span>Processando cadastro...</span>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Enviar Cadastro para Aprovação
                  </>
                )}
              </button>
            </form>

            {/* Switch to login */}
            <div className="mt-5 text-center text-xs text-slate-400">
              Já possui conta cadastrada?{' '}
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="font-semibold text-amber-400 hover:text-amber-300 underline underline-offset-2"
              >
                Fazer Login
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
