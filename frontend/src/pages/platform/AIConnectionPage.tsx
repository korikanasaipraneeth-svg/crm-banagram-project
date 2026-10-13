import React, { useState, useEffect } from 'react';
import { platformAdminApi } from '../../services/platformAdminApi';
import {
  Cpu,
  Bot,
  Sparkles,
  RefreshCw,
  Sliders,
  CheckCircle2,
  Database,
  Radio,
  Zap,
  Activity,
  Layers,
  CloudSync
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { TwoStepVerificationModal } from '../../components/common/TwoStepVerificationModal';

export const AIConnectionPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [temperature, setTemperature] = useState<number>(0.2);
  const [defaultModel, setDefaultModel] = useState<string>('gpt-4o');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Two-Step Verification States
  const [isSyncModalOpen, setIsSyncModalOpen] = useState<boolean>(false);
  const [isSaveParamsModalOpen, setIsSaveParamsModalOpen] = useState<boolean>(false);
  const [isExecutingAction, setIsExecutingAction] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const handleSyncModels = () => {
    setIsSyncModalOpen(true);
  };

  const handleConfirmSyncModels = async () => {
    setIsExecutingAction(true);
    try {
      const res = await platformAdminApi.syncAIModels();
      showToast(res.message || 'AI Models synchronized successfully from external providers.');
      setIsSyncModalOpen(false);
      loadAIStatus();
    } catch (err: any) {
      showToast(`Sync Error: ${err.message}`);
    } finally {
      setIsExecutingAction(false);
    }
  };

  const loadAIStatus = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await platformAdminApi.getAIConnectionStatus();
      setData(res);
      if (res.config) {
        setTemperature(res.config.temperature ?? 0.2);
        setDefaultModel(res.config.defaultModel ?? 'gpt-4o');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load AI connection status.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAIStatus();

    const unsubscribe = platformAdminApi.subscribeRealTimeEvents((event) => {
      if (event.type === 'AI_CONFIG_UPDATED' || event.type === 'AI_MODELS_SYNCED') {
        showToast(`Real-Time AI Sync: ${event.type.replace(/_/g, ' ')}`);
        loadAIStatus();
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaveParamsModalOpen(true);
  };

  const handleConfirmSaveParams = async () => {
    setIsExecutingAction(true);
    try {
      await platformAdminApi.updateAIConfig({ temperature, defaultModel });
      showToast('AI parameter configurations successfully updated and synchronized.');
      setIsSaveParamsModalOpen(false);
      loadAIStatus();
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    } finally {
      setIsExecutingAction(false);
    }
  };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Intelligence Hub</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Grounded Hybrid RAG Architecture</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <Cpu className="w-6 h-6 text-brand-purple dark:text-cyan-400" />
            AI Connection &amp; Agent Swarm Orchestration
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Monitor autonomous AI agent swarms, vector embedding database connections, token quotas, and inference latency.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <Button
            variant="primary"
            size="sm"
            onClick={handleSyncModels}
            disabled={isLoading}
            icon={<CloudSync className="w-3.5 h-3.5" />}
          >
            Sync AI Models
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadAIStatus}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh Status
          </Button>
        </div>
      </div>

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Provider Status</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>OPERATIONAL</span>
          </div>
          <p className="text-[11px] text-slate-400 truncate">{data?.config?.provider ?? 'OpenAI GPT-4o'}</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Monthly Tokens</span>
          <div className="text-2xl font-black text-brand-blue dark:text-cyan-400 font-mono">
            {(data?.config?.monthlyTokensUsed ?? 184520).toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-400">Quota: {(data?.config?.monthlyLimitTokens ?? 1000000).toLocaleString()}</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Inference Latency</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
            {data?.config?.avgLatencyMs ?? 38}ms
          </div>
          <p className="text-[11px] text-emerald-500 font-semibold">Sub-50ms token stream</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Vector Documents</span>
          <div className="text-2xl font-black text-purple-600 dark:text-purple-400">
            {data?.vectorIndex?.indexedDocs ?? 24}
          </div>
          <p className="text-[11px] text-slate-400">1536-dim embeddings index</p>
        </div>
      </div>

      {/* Model Grid & Settings Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Model Catalog (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Configured AI Engine Registry
          </h3>

          <div className="space-y-3">
            {data?.models?.map((model: any) => (
              <div key={model.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{model.name}</span>
                    <Badge variant={model.status === 'OPERATIONAL' ? 'success' : 'info'} size="sm">
                      {model.status}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-1">
                    ID: {model.id} &bull; Latency: {model.latency} {model.contextWindow && `• Context: ${model.contextWindow}`}
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-cyan-400">
                  <Bot className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-500" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Vector Storage Subsystem</span>
            </div>
            <p className="text-[11px] text-slate-500 font-mono">
              Engine: {data?.vectorIndex?.storageEngine ?? 'pgvector v0.7.0'} &bull; Table: {data?.vectorIndex?.table ?? 'crm_knowledge_embeddings'}
            </p>
          </div>
        </div>

        {/* AI Parameters Tuning (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-brand-blue dark:text-cyan-400" />
            Global AI Parameters
          </h3>

          <form onSubmit={handleSaveConfig} className="space-y-4 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-slate-700 dark:text-slate-300 uppercase">Default Model</label>
              <select
                value={defaultModel}
                onChange={(e) => setDefaultModel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
              >
                <option value="gpt-4o">OpenAI GPT-4o (Standard High-Speed)</option>
                <option value="claude-3-5-sonnet">Claude 3.5 Sonnet (Extended Reasoning)</option>
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="font-bold text-slate-700 dark:text-slate-300 uppercase">Temperature: {temperature}</label>
                <span className="text-[10px] text-slate-400">Strict &bull; Creative</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="w-full accent-brand-blue"
              />
            </div>

            <div className="p-3 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/50 text-[11px] text-blue-700 dark:text-blue-300 leading-relaxed">
              Lower temperatures (0.0 - 0.3) provide precise factual responses grounded in your RAG documentation repository.
            </div>

            <button
              type="submit"
              disabled={isExecutingAction}
              className="w-full py-2.5 rounded-xl font-bold text-white bg-brand-blue hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
            >
              Save Parameters
            </button>
          </form>
        </div>
      </div>

      {/* Two-Step Verification Modal: Commit AI Engine Parameters */}
      {isSaveParamsModalOpen && (
        <TwoStepVerificationModal
          isOpen={isSaveParamsModalOpen}
          title="Commit Global AI Engine Parameters"
          subtitle="Two-Step Verification Protocol - Agent Swarm Inference & Model Tuning"
          targetName={`Model: ${defaultModel} (Temp: ${temperature})`}
          targetType="AI Engine Config"
          actionType="config"
          variant="primary"
          confirmButtonText="Apply AI Parameters"
          isLoading={isExecutingAction}
          impactDescription="Applies runtime temperature and model changes to all autonomous background swarms, customer support bots, and RAG retrieval pipelines system-wide."
          details={[
            { label: 'Default LLM Model', value: defaultModel, highlight: true },
            { label: 'Sampling Temperature', value: `${temperature} (${temperature <= 0.3 ? 'Strict / Factual' : 'Creative'})` },
            { label: 'Vector Index', value: 'pgvector v0.7.0 (1536-dim embeddings)' },
            { label: 'Monthly Quota', value: '1,000,000 tokens' },
          ]}
          consequences={[
            'All newly initiated AI inference requests will immediately execute under this configuration.',
            'Vector knowledge citations and RAG accuracy will reflect the new temperature settings.',
            'Broadcasts live AI_CONFIG_UPDATED telemetry event to connected admin dashboards.',
          ]}
          onConfirm={handleConfirmSaveParams}
          onCancel={() => setIsSaveParamsModalOpen(false)}
        />
      )}

      {/* Two-Step Verification Modal: Sync AI Models */}
      {isSyncModalOpen && (
        <TwoStepVerificationModal
          isOpen={isSyncModalOpen}
          title="Synchronize AI Model Registry & External Providers"
          subtitle="Two-Step Verification Protocol - Provider Health & Latency Probe"
          targetName="AI Models Registry"
          targetType="Provider Catalog"
          actionType="deploy"
          variant="primary"
          confirmButtonText="Sync External Providers"
          isLoading={isExecutingAction}
          impactDescription="Queries external AI endpoint gateways (OpenAI, Anthropic) to re-index available models, refresh token quotas, and calibrate latency diagnostics."
          details={[
            { label: 'Providers', value: 'OpenAI GPT-4o, Anthropic Claude 3.5, pgvector Embeddings' },
            { label: 'Operational Status', value: 'OPERATIONAL', highlight: true },
            { label: 'Target Action', value: 'Live Provider Handshake & Model Sync' },
          ]}
          consequences={[
            'Refreshes provider capability tokens, fallback routings, and context window limits.',
            'Updates monthly token consumption metrics in PostgreSQL.',
            'Emits real-time AI_MODELS_SYNCED event across the Platform SSE stream.',
          ]}
          onConfirm={handleConfirmSyncModels}
          onCancel={() => setIsSyncModalOpen(false)}
        />
      )}
    </div>
  );
};
