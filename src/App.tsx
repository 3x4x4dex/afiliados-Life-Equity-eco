import React, { useState, useEffect } from 'react';
import { storageService } from './services/storageService';
import { User } from './types';
import { ToastProvider, useToast } from './components/Toast';
import { Navbar } from './components/Navbar';
import { UserDashboard } from './components/UserDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { RegisterModal } from './components/RegisterModal';
import { LoginModal } from './components/LoginModal';
import { LeeTokenIcon } from './components/LeeTokenIcon';
import { formatBRL, formatLEE } from './utils/formatters';
import {
  Sparkles,
  Gift,
  Users,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  Coins,
  ShieldAlert,
  Share2,
  UserCheck,
} from 'lucide-react';

function MainApp() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeView, setActiveView] = useState<'user_dashboard' | 'admin_dashboard'>('user_dashboard');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [urlReferralCode, setUrlReferralCode] = useState<string>('');
  const settings = storageService.getSettings();

  // Subscribe to storage changes
  useEffect(() => {
    // Initial sync
    setCurrentUser(storageService.getCurrentUser());

    const unsubscribe = storageService.subscribe(() => {
      const freshUser = storageService.getCurrentUser();
      setCurrentUser(freshUser);
    });

    return unsubscribe;
  }, []);

  // Check URL query parameters for ?ref=CODE
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get('ref');
      if (ref) {
        setUrlReferralCode(ref.toUpperCase());
        // If not logged in, auto open registration with referral code
        if (!storageService.getCurrentUser()) {
          setShowRegisterModal(true);
        }
      }
    }
  }, []);

  // Set default view on user change
  useEffect(() => {
    if (currentUser?.role === 'admin') {
      setActiveView('admin_dashboard');
    } else {
      setActiveView('user_dashboard');
    }
  }, [currentUser?.id, currentUser?.role]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-amber-500/30 selection:text-amber-200">
      {/* Top Navbar */}
      <Navbar
        currentUser={currentUser}
        onOpenLogin={() => setShowLoginModal(true)}
        onOpenRegister={() => {
          setUrlReferralCode('');
          setShowRegisterModal(true);
        }}
        activeView={activeView}
        setActiveView={setActiveView}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {currentUser ? (
          /* Authenticated Dashboard View */
          <div>
            {activeView === 'admin_dashboard' && currentUser.role === 'admin' ? (
              <AdminDashboard currentUser={currentUser} />
            ) : (
              <UserDashboard currentUser={currentUser} />
            )}
          </div>
        ) : (
          /* Guest / Landing Page View */
          <div className="space-y-12 py-4">
            {/* Hero Section */}
            <div className="relative rounded-3xl bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 border border-slate-800 p-6 sm:p-12 text-center overflow-hidden shadow-2xl">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -mt-20 w-96 h-96 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

              <div className="relative z-10 max-w-3xl mx-auto space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-500/20 via-amber-400/10 to-yellow-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold uppercase tracking-wider">
                  <LeeTokenIcon size={20} />
                  <span>Programa Oficial de Afiliados e Recompensas</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-black text-slate-100 tracking-tight leading-tight">
                  Indique Amigos e Ganhe{' '}
                  <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 bg-clip-text text-transparent">
                    Tokens LEE
                  </span>
                </h1>

                <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
                  Cada usuário possui um código exclusivo de indicação. Cadastre-se com CPF, aguarde a aprovação do administrador e receba{' '}
                  <strong className="text-amber-300 font-semibold">{settings.rewardPerReferral} Tokens LEE</strong> por cada indicado aprovado!
                </p>

                {/* Main Action Buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => setShowRegisterModal(true)}
                    className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-sm shadow-xl shadow-amber-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    Cadastrar e Obter Meu Código
                  </button>

                  <button
                    onClick={() => setShowLoginModal(true)}
                    className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    Já Tenho Conta (Entrar)
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </button>
                </div>

                {/* Quick Feature Pills */}
                <div className="pt-6 border-t border-slate-800/80 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Aprovação Segura de Cadastros
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-amber-400" />
                    +{settings.rewardPerReferral} LEE por indicação
                  </span>
                  <span className="flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-blue-400" />
                    Cotação 1 LEE = {formatBRL(settings.tokenValueBrl)}
                  </span>
                </div>
              </div>
            </div>

            {/* How It Works Steps */}
            <div>
              <div className="text-center mb-8">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Como Funciona</span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-100 mt-1">
                  Passo a Passo do Sistema de Indicação
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Step 1 */}
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 font-black flex items-center justify-center text-sm font-mono">
                    01
                  </div>
                  <h3 className="font-bold text-slate-100 text-sm">Cadastro do Usuário</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    O usuário cadastra Nome Completo, CPF, Data de Nascimento e Senha para gerar seu código exclusivo.
                  </p>
                </div>

                {/* Step 2 */}
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 font-black flex items-center justify-center text-sm font-mono">
                    02
                  </div>
                  <h3 className="font-bold text-slate-100 text-sm">Análise do Administrador</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    O administrador analisa e aprova os dados cadastrais diretamente pelo painel administrativo do site.
                  </p>
                </div>

                {/* Step 3 */}
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-black flex items-center justify-center text-sm font-mono">
                    03
                  </div>
                  <h3 className="font-bold text-slate-100 text-sm">Crédito de Tokens LEE</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Assim que aprovado, a pessoa que indicou recebe a quantidade de Tokens LEE predefinida pelo administrador.
                  </p>
                </div>

                {/* Step 4 */}
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 font-black flex items-center justify-center text-sm font-mono">
                    04
                  </div>
                  <h3 className="font-bold text-slate-100 text-sm">Resgate e Conversão</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    O afiliado acompanha seus indicados no painel e pode converter seus tokens em Reais via PIX.
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Demo Accounts Banner */}
            <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 text-center space-y-3">
              <h3 className="text-sm font-bold text-slate-200">
                Acesso do Sistema
              </h3>
              <p className="text-xs text-slate-400 max-w-lg mx-auto">
                Conectado diretamente com as tabelas do <strong>Supabase</strong>. Faça login como <strong>Administrador Master</strong> para gerenciar cadastros e saques ou crie sua conta de afiliado.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  onClick={() => {
                    const admin = storageService.getUserById('usr_admin');
                    if (admin) storageService.setCurrentUser(admin);
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/40 text-indigo-200 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-indigo-400" />
                  Entrar como Administrador Master
                </button>
                <button
                  onClick={() => setShowRegisterModal(true)}
                  className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Criar Nova Conta de Afiliado
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <LeeTokenIcon size={18} />
            <span className="font-semibold text-slate-400">Sistema de Afiliados & Indicação LEE Token</span>
          </div>
          <div>Plataforma completa de afiliados com aprovação administrativa de cadastros</div>
        </div>
      </footer>

      {/* Modals */}
      <RegisterModal
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
        onSuccess={() => {
          setCurrentUser(storageService.getCurrentUser());
        }}
        onSwitchToLogin={() => {
          setShowRegisterModal(false);
          setShowLoginModal(true);
        }}
        initialReferralCode={urlReferralCode}
      />

      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSuccess={() => {
          setCurrentUser(storageService.getCurrentUser());
        }}
        onSwitchToRegister={() => {
          setShowLoginModal(false);
          setShowRegisterModal(true);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <MainApp />
    </ToastProvider>
  );
}
