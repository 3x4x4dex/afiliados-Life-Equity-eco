import React, { useState } from 'react';
import { User } from '../types';
import { storageService } from '../services/storageService';
import { LeeTokenIcon } from './LeeTokenIcon';
import { formatLEE, formatBRL } from '../utils/formatters';
import {
  ShieldAlert,
  LogOut,
  User as UserIcon,
  Sparkles,
  Users,
  CheckCircle2,
  Clock,
  ChevronDown,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import { useToast } from './Toast';

interface NavbarProps {
  currentUser: User | null;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  activeView: 'user_dashboard' | 'admin_dashboard';
  setActiveView: (view: 'user_dashboard' | 'admin_dashboard') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  onOpenLogin,
  onOpenRegister,
  activeView,
  setActiveView,
}) => {
  const [showDemoMenu, setShowDemoMenu] = useState(false);
  const { showToast } = useToast();
  const settings = storageService.getSettings();
  const allUsers = storageService.getUsers();

  const handleQuickSwitch = (userId: string) => {
    const target = storageService.getUserById(userId);
    if (target) {
      storageService.setCurrentUser(target);
      if (target.role === 'admin') {
        setActiveView('admin_dashboard');
      } else {
        setActiveView('user_dashboard');
      }
      showToast('Conta alternada', `Logado como ${target.name} (${target.role === 'admin' ? 'Administrador' : 'Afiliado'})`, 'info');
      setShowDemoMenu(false);
    }
  };

  const handleLogout = () => {
    storageService.logout();
    showToast('Sessão encerrada', 'Você saiu da sua conta.', 'info');
  };

  const handleResetData = () => {
    if (window.confirm('Deseja restaurar os dados de demonstração iniciais?')) {
      storageService.resetToDefaults();
      showToast('Dados restaurados', 'Banco de dados restaurado para os dados padrão de teste.', 'info');
      setShowDemoMenu(false);
    }
  };

  const pendingCount = allUsers.filter((u) => u.status === 'pending').length;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800 bg-slate-950/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand & Logo */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveView(currentUser?.role === 'admin' ? 'admin_dashboard' : 'user_dashboard')}>
          <div className="p-1.5 rounded-xl bg-gradient-to-tr from-amber-500/20 via-amber-400/10 to-transparent border border-amber-500/30 flex items-center justify-center shadow-lg shadow-amber-500/10">
            <LeeTokenIcon size={30} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-amber-200 via-amber-400 to-yellow-500 bg-clip-text text-transparent">
                LEE Token
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300">
                Afiliados
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">Sistema de Indicação & Recompensas</p>
          </div>
        </div>

        {/* Center / Navigation Links if logged in */}
        {currentUser && (
          <div className="hidden md:flex items-center gap-1.5 p-1 rounded-xl bg-slate-900/90 border border-slate-800">
            <button
              onClick={() => setActiveView('user_dashboard')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeView === 'user_dashboard'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Painel do Afiliado
            </button>

            {currentUser.role === 'admin' && (
              <button
                onClick={() => setActiveView('admin_dashboard')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all relative ${
                  activeView === 'admin_dashboard'
                    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Painel Administrador
                {pendingCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-slate-950 font-black text-[10px] animate-pulse">
                    {pendingCount}
                  </span>
                )}
              </button>
            )}
          </div>
        )}

        {/* Right side: User actions / Login / Switcher */}
        <div className="flex items-center gap-3">
          {/* Quick Demo Switcher Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowDemoMenu(!showDemoMenu)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 hover:border-slate-600 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Alternar contas cadastradas"
            >
              <Sliders className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Contas & Acesso</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {showDemoMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowDemoMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95 duration-100 max-h-[85vh] overflow-y-auto">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-2 flex items-center justify-between">
                    <span>Acesso Rápido</span>
                    <span className="text-[10px] text-amber-400/80 font-normal">Supabase Integrado</span>
                  </div>

                  <div className="space-y-1">
                    <button
                      onClick={() => handleQuickSwitch('usr_admin')}
                      className={`w-full text-left p-2 rounded-xl transition-all flex items-center justify-between ${
                        currentUser?.id === 'usr_admin'
                          ? 'bg-indigo-500/20 border border-indigo-500/40 text-indigo-200'
                          : 'hover:bg-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
                          <ShieldAlert className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-semibold">Administrador Master</div>
                          <div className="text-[10px] text-indigo-400">Gerencia regras e aprovações</div>
                        </div>
                      </div>
                      {pendingCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold">
                          {pendingCount} pend.
                        </span>
                      )}
                    </button>

                    {/* Dynamically list registered real users */}
                    {allUsers
                      .filter((u) => u.id !== 'usr_admin')
                      .slice(0, 5)
                      .map((u) => (
                        <button
                          key={u.id}
                          onClick={() => handleQuickSwitch(u.id)}
                          className={`w-full text-left p-2 rounded-xl transition-all flex items-center justify-between ${
                            currentUser?.id === u.id
                              ? 'bg-amber-500/20 border border-amber-500/40 text-amber-200'
                              : 'hover:bg-slate-800 text-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-300">
                              <Sparkles className="w-4 h-4" />
                            </div>
                            <div className="truncate max-w-[150px]">
                              <div className="text-xs font-semibold truncate">{u.name}</div>
                              <div className="text-[10px] text-amber-400/80">
                                {u.referralCode} • {u.tokenBalance} LEE
                              </div>
                            </div>
                          </div>
                          {u.status === 'approved' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 text-[10px] flex-shrink-0">
                              Pendente
                            </span>
                          )}
                        </button>
                      ))}
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between">
                    <button
                      onClick={handleResetData}
                      className="flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-rose-400 transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Limpar Sessão
                    </button>
                    <button
                      onClick={() => {
                        setShowDemoMenu(false);
                        onOpenRegister();
                      }}
                      className="text-[11px] text-amber-400 hover:text-amber-300 font-semibold"
                    >
                      + Novo Cadastro
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* User Logged State */}
          {currentUser ? (
            <div className="flex items-center gap-3">
              {/* Token Balance Pill (if user is approved or has tokens) */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/15 via-amber-400/10 to-yellow-500/15 border border-amber-500/30">
                <LeeTokenIcon size={18} />
                <div className="flex flex-col">
                  <div className="flex items-center gap-1 text-xs font-bold text-amber-200 leading-none">
                    <span>{formatLEE(currentUser.tokenBalance)}</span>
                    <span className="text-[10px] text-amber-400">LEE</span>
                  </div>
                  <span className="text-[9px] text-slate-400 leading-none">
                    ≈ {formatBRL(currentUser.tokenBalance * settings.tokenValueBrl)}
                  </span>
                </div>
              </div>

              {/* User Dropdown / Info */}
              <div className="flex items-center gap-2">
                <div className="hidden sm:block text-right">
                  <div className="text-xs font-semibold text-slate-200 leading-tight truncate max-w-[120px]">
                    {currentUser.name.split(' ')[0]}
                  </div>
                  <div className="flex items-center justify-end gap-1">
                    {currentUser.status === 'approved' ? (
                      <span className="text-[10px] text-emerald-400 flex items-center gap-0.5">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Aprovado
                      </span>
                    ) : currentUser.status === 'pending' ? (
                      <span className="text-[10px] text-amber-400 flex items-center gap-0.5">
                        <Clock className="w-2.5 h-2.5" /> Em Análise
                      </span>
                    ) : (
                      <span className="text-[10px] text-rose-400">Recusado</span>
                    )}
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-rose-300 transition-colors"
                  title="Sair da conta"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={onOpenLogin}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 transition-colors"
              >
                Entrar
              </button>
              <button
                onClick={onOpenRegister}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 hover:from-amber-400 hover:to-yellow-400 shadow-md shadow-amber-500/20 transition-all"
              >
                <UserIcon className="w-3.5 h-3.5" />
                Cadastrar-se
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
