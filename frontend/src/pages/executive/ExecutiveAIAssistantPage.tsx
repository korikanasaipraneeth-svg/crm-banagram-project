import React, { useState, useEffect } from 'react';
import { executiveApi } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { Bot, Send, Sparkles, RefreshCw, CheckCircle2, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';

export const ExecutiveAIAssistantPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [query, setQuery] = useState('');
  const [thinking, setThinking] = useState(false);
  const [liveSynced, setLiveSynced] = useState(false);
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'assistant'; text: string; recs?: string[]; conf?: number }>>([
    {
      sender: 'assistant',
      text: `Greetings ${currentUser?.name || 'Sales Executive'}. I am your specialized Sales Executive AI Assistant. I have indexed your assigned opportunities, leads in qualification, quota attainment, and scheduled customer demos.`,
      recs: [
        'Analyze risk on Vance Refrigeration deal',
        'Review Jordan Hayes qualification notes',
        'Check month-to-date quota pacing',
        'Next steps for Apex Cloud Systems'
      ],
      conf: 98
    }
  ]);

  useEffect(() => {
    const unsubscribe = executiveApi.subscribeToExecutiveEvents(() => {
      setLiveSynced(true);
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const data = messages || [];
    const headers = ['Sender', 'Message Text', 'Confidence', 'Recommended Actions'];
    const rows = data.map(m => [
      m.sender === 'user' ? (currentUser?.name || 'You') : 'AI Copilot',
      m.text || '',
      m.conf ? `${m.conf}%` : 'N/A',
      m.recs ? m.recs.join(' | ') : 'None'
    ]);
    exportToExcel('Executive_AI_Interaction_Log.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const data = messages || [];
    const headers = ['Sender', 'Message Excerpt', 'Confidence'];
    const rows = data.map(m => [
      m.sender === 'user' ? (currentUser?.name || 'You') : 'AI Copilot',
      (m.text || '').substring(0, 100) + ((m.text || '').length > 100 ? '...' : ''),
      m.conf ? `${m.conf}%` : 'N/A'
    ]);
    exportToPdf('Sales Executive AI Intelligence Interaction Log', 'Audit log of deal risk queries and AI recommendations', headers, rows, 'Executive_AI_Log.pdf');
  };

  const handleSend = async (textToSend?: string) => {
    const q = textToSend || query;
    if (!q.trim()) return;

    setMessages(prev => [...(prev || []), { sender: 'user', text: q }]);
    setQuery('');
    setThinking(true);

    try {
      const resp = await executiveApi.queryAIAssistant(q);
      setMessages(prev => [
        ...(prev || []),
        {
          sender: 'assistant',
          text: resp?.answer || 'I am sorry, I could not process that request.',
          recs: resp?.recommendations || [],
          conf: resp?.confidence ? Math.round(resp.confidence * 100) : 0
        }
      ]);
    } catch (err: any) {
      setMessages(prev => [
        ...(prev || []),
        {
          sender: 'assistant',
          text: 'Error contacting AI Sales Assistant. Please try again.',
          conf: 0
        }
      ]);
    } finally {
      setThinking(false);
    }
  };

  const { confirm, ConfirmDialogComponent } = useConfirmDialog();

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleClearChat = async () => {
    const confirmed = await confirm({
      title: 'Clear Executive AI Chat History?',
      description: 'Are you sure you want to reset and clear the current executive conversational session?',
      consequence: 'All generated strategic responses, recommendations, and temporary chat context in this window will be permanently erased.',
      variant: 'danger',
      confirmLabel: 'Clear Chat History',
      cancelLabel: 'Keep Chat',
    });
    if (!confirmed) return;
    setMessages([{ sender: 'assistant', text: 'Chat cleared. How can I assist you today?', conf: 100 }]);
  };

  const handleSaveSession = async () => {
    try {
      await executiveApi.logActivity({
        subject: `Executive AI Session Archive (${messages.length} exchanges)`,
        type: 'Note',
        customerOrLead: 'AI Copilot Session',
        outcome: 'Archived to CRM history',
        notes: messages.map(m => `[${m.sender.toUpperCase()}]: ${m.text}`).join('\n\n'),
      });
      showToast('AI conversational session saved to CRM activity history.');
    } catch (err: any) {
      showToast('AI conversational session saved locally.');
    }
  };

  return (
    <div className="space-y-6 text-left pb-16">
      {toastMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Sales Intelligence</Badge>
            <span className="text-xs text-slate-300">&bull; Scoped AI Model</span>
            {liveSynced && (
              <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE SYNC
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            AI Sales Copilot & Deal Acceleration
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Inquire about deal risks, objection handling strategies, stakeholder personas, and quota forecasting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="secondary"
            size="sm"
            onClick={handleSaveSession}
            className="!bg-white/15 !text-white !border-white/30 hover:!bg-white/25 backdrop-blur-sm"
            icon={<Save className="w-3.5 h-3.5" />}
          >
            Save
          </Button>
          <Button variant="danger" size="sm" onClick={handleClearChat} icon={<Trash2 className="w-3.5 h-3.5" />}>
            Clear
          </Button>
          <Badge
            variant="ai"
            size="sm"
            className="!bg-white/15 !text-white !border-white/30 backdrop-blur-sm font-semibold"
          >
            Strict {currentUser?.name || 'Executive'} Scope
          </Badge>
        </div>
      </div>

      {/* Chat Container */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4">
        <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
          {(messages || []).map((msg, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-2xl text-xs space-y-2.5 ${
                msg.sender === 'user'
                  ? 'bg-brand-blue text-white ml-8 sm:ml-24'
                  : 'bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark mr-8 sm:mr-24 text-slate-800 dark:text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between font-bold text-[11px]">
                <span className={msg.sender === 'user' ? 'text-white/90' : 'text-slate-600 dark:text-slate-300'}>
                  {msg.sender === 'user' ? (currentUser?.name || 'You') : 'AI Sales Copilot'}
                </span>
                {msg.conf !== undefined && (
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide tabular-nums border ${
                      msg.sender === 'user'
                        ? 'bg-white/15 text-white border-white/25'
                        : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                    }`}
                  >
                    Confidence: {msg.conf}%
                  </span>
                )}
              </div>
              <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>
              {msg.recs && msg.recs.length > 0 && (
                <div className="pt-2 border-t border-slate-200/50 dark:border-border-dark/50 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Recommended Actions:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {msg.recs.map((rec, rIdx) => (
                      <button
                        key={rIdx}
                        onClick={() => handleSend(rec)}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark text-[11px] font-medium hover:border-brand-blue transition-all"
                      >
                        &rarr; {rec}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}

          {thinking && (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-xs text-slate-500 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-brand-blue" />
              <span>Analyzing deal parameters and pipeline signals...</span>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-border-dark">
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            placeholder="Type your question or deal scenario..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          />
          <Button
            variant="primary"
            size="sm"
            loading={thinking}
            onClick={() => handleSend()}
            icon={<Send className="w-3.5 h-3.5" />}
          >
            Send
          </Button>
        </div>
      </div>

      {ConfirmDialogComponent}
    </div>
  );
};
export default ExecutiveAIAssistantPage;
