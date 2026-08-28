import React, { useState, useEffect } from 'react';
import { supabaseService, SupabaseConfig } from '../services/supabaseService';
import { storageService } from '../services/storageService';
import { useToast } from './Toast';
import {
  Database,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
  Code,
  Download,
  Upload,
  ShieldCheck,
} from 'lucide-react';

interface SupabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupabaseModal: React.FC<SupabaseModalProps> = ({ isOpen, onClose }) => {
  const { showToast } = useToast();
  const DEFAULT_URL = 'https://tdbzudzvbdgpaylhapea.supabase.co';
  const [config, setConfig] = useState<SupabaseConfig>(supabaseService.getConfig());
  const [url, setUrl] = useState(config.url || DEFAULT_URL);
  const [anonKey, setAnonKey] = useState(config.anonKey || '');
  const [isTesting, setIsTesting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [activeTab, setActiveTab] = useState<'config' | 'sql'>('config');

  useEffect(() => {
    const unsub = supabaseService.subscribe((fresh) => {
      setConfig(fresh);
      if (!url) setUrl(fresh.url || DEFAULT_URL);
      if (!anonKey) setAnonKey(fresh.anonKey || '');
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (isOpen) {
      const currentConfig = supabaseService.getConfig();
      setUrl(currentConfig.url || DEFAULT_URL);
      setAnonKey(currentConfig.anonKey || '');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const sqlSchema = supabaseService.getSupabaseSqlSchema();

  const handleTestConnection = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsTesting(true);
    const targetUrl = (url || DEFAULT_URL).trim();
    const res = await supabaseService.testConnection(targetUrl, anonKey);
    setIsTesting(false);

    if (res.success) {
      showToast('Conectado ao Supabase!', res.message, 'success');
      // Automatically pull latest data from Supabase
      await storageService.importFromSupabase();
    } else {
      showToast('Erro de Conexão Supabase', res.message, 'error');
    }
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(sqlSchema);
    setCopiedSql(true);
    showToast('Script SQL copiado!', 'Cole no SQL Editor do seu painel Supabase para criar as tabelas.', 'success');
    setTimeout(() => setCopiedSql(false), 2500);
  };

  const handleSyncToSupabase = async () => {
    setIsSyncing(true);
    const res = await storageService.syncWithSupabase();
    setIsSyncing(false);
    if (res.success) {
      showToast('Sincronização Concluída!', res.message, 'success');
    } else {
      showToast('Erro ao sincronizar', res.message, 'error');
    }
  };

  const handleImportFromSupabase = async () => {
    setIsImporting(true);
    const res = await storageService.importFromSupabase();
    setIsImporting(false);
    if (res.success) {
      showToast('Importação Concluída!', res.message, 'success');
    } else {
      showToast('Erro ao importar', res.message, 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl p-6 text-slate-100 my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-slate-100">Integração com Banco de Dados Supabase</h3>
              {config.isConnected ? (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold uppercase">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Conectado
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold uppercase">
                  <AlertCircle className="w-3 h-3 text-amber-400" /> Armazenamento Local
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Sincronize usuários, comissões em Tokens LEE e solicitações de saque diretamente no PostgreSQL do Supabase.
            </p>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-slate-800 mb-5 gap-4 text-xs font-bold">
          <button
            onClick={() => setActiveTab('config')}
            className={`pb-2.5 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'config'
                ? 'border-emerald-500 text-emerald-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            Credenciais & Conexão
          </button>
          <button
            onClick={() => setActiveTab('sql')}
            className={`pb-2.5 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'sql'
                ? 'border-emerald-500 text-emerald-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            Schema SQL (Tabelas & RLS)
          </button>
        </div>

        {activeTab === 'config' ? (
          <div className="space-y-4">
            <form onSubmit={handleTestConnection} className="space-y-4">
              {/* Project URL */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  URL do Projeto Supabase (Project URL)
                </label>
                <input
                  type="text"
                  required
                  placeholder="https://seu-projeto.supabase.co"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-100 font-mono text-xs focus:outline-none focus:border-emerald-500"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Encontrado em <em>Project Settings &gt; API &gt; Project URL</em> no painel do Supabase.
                </span>
              </div>

              {/* Anon Public Key */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Chave Pública Anon (Project API anon key)
                </label>
                <input
                  type="password"
                  required
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  value={anonKey}
                  onChange={(e) => setAnonKey(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-100 font-mono text-xs focus:outline-none focus:border-emerald-500"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Chave segura para conexão direta client-side com RLS.
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isTesting || !url || !anonKey}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                  {isTesting ? 'Verificando...' : 'Testar e Salvar Conexão'}
                </button>
              </div>
            </form>

            {/* Sync Controls Section */}
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-200">Sincronização de Dados</h4>
                  <p className="text-[11px] text-slate-400">
                    Última sincronização:{' '}
                    <span className="font-mono text-slate-300">
                      {config.lastSyncedAt ? new Date(config.lastSyncedAt).toLocaleString('pt-BR') : 'Nunca sincronizado'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  onClick={handleSyncToSupabase}
                  disabled={isSyncing || !config.isConnected}
                  className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-40 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-400" />
                  {isSyncing ? 'Enviando...' : 'Exportar Local -> Supabase'}
                </button>

                <button
                  onClick={handleImportFromSupabase}
                  disabled={isImporting || !config.isConnected}
                  className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-40 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-blue-400" />
                  {isImporting ? 'Baixando...' : 'Importar Supabase -> Local'}
                </button>
              </div>
            </div>

            {/* Helpful instructions */}
            <div className="p-3.5 rounded-xl bg-indigo-950/30 border border-indigo-500/20 text-xs text-slate-300 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
              <div className="text-[11px] leading-relaxed">
                <strong>Dica:</strong> Se for a primeira vez conectando este projeto, execute o script SQL na aba ao lado no seu painel Supabase para que as tabelas de Usuários e Saques sejam criadas automaticamente.
              </div>
            </div>
          </div>
        ) : (
          /* SQL Tab */
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400">
                Copie o script SQL abaixo e cole no <strong>SQL Editor</strong> do seu painel Supabase:
              </p>
              <button
                onClick={handleCopySql}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow transition-all"
              >
                {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedSql ? 'Copiado!' : 'Copiar Script SQL'}
              </button>
            </div>

            <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-emerald-300 overflow-x-auto max-h-72 leading-relaxed selection:bg-emerald-500/30">
              {sqlSchema}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
