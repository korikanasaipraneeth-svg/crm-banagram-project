import React, { useState, useEffect, useRef } from 'react';
import { teamApi } from '../../services/teamApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useAuth } from '../../context/AuthContext';
import {
  Sparkles,
  CheckCircle2,
  BrainCircuit,
  MessageSquare,
  Send,
  Zap,
  TrendingUp,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';

interface TeamChatMessage {
  role: 'user' | 'ai';
  text: string;
  sourceContext?: string;
  confidence?: number;
  recommendedAction?: string;
  isError?: boolean;
  timestamp?: string;
}

export const TeamAIInsightsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [insights, setInsights] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [executingKey, setExecutingKey] = useState<string | null>(null);
  const [liveSynced, setLiveSynced] = useState(false);
  
  // Chat UI states
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<TeamChatMessage[]>([
    {
      role: 'ai',
      text: 'Hello! I am your Team AI Assistant. How can I help optimize your squad today?',
      sourceContext: `${currentUser?.teamName || 'Commercial Squad'} Telemetry & Intelligence Core`,
      confidence: 0.98,
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const fetchInsights = async () => {
    try {
      setLoading(true);
      const res = await teamApi.getAIInsights();
      setInsights(res.insights);
    } catch (err) {
      console.error('Error fetching AI insights:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInsights();
    const unsubscribe = teamApi.subscribeToTeamEvents(() => {
      setLiveSynced(true);
      fetchInsights();
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, chatOpen]);

  const handleExportExcel = () => {
    const headers = ['Type', 'Priority', 'Confidence (%)', 'Title', 'Summary', 'Recommended Action'];
    const rows = insights.map(i => [i.type, i.priority, Math.round(i.confidenceScore * 100), i.title, i.summary, i.actionLabel]);
    exportToExcel('Squad_AI_Insights_Report.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Type', 'Priority', 'Confidence', 'Insight Title', 'Recommended Action'];
    const rows = insights.map(i => [i.type, i.priority, `${Math.round(i.confidenceScore * 100)}%`, i.title, i.actionLabel]);
    exportToPdf('Squad Autonomous AI Guidance & Coaching', 'AI Risk Scores and Operational Next-Best-Actions', headers, rows, 'Squad_AI_Insights.pdf');
  };

  const handleAction = async (key: string) => {
    if (executingKey) return;
    setExecutingKey(key);
    try {
      if (key === 'rebalance_workload') {
        await teamApi.rebalanceWorkload();
        setActionMsg('AI Action executed: Workload redistributed smoothly between Liam and Nisha.');
      } else if (key === 'escalate_biohealth') {
        await teamApi.escalateToManager({
          type: 'Deal Resistance',
          title: 'BioHealth Labs ($52,000) - AI Escalation Recommendation',
          description: 'Automated AI trigger: Legal contract redlines stalled >48h. Requesting Sales Manager intervention.',
          dealTitle: 'BioHealth Labs ($52,000)',
          dealValue: 52000,
          priority: 'Critical',
        });
        setActionMsg('AI Action executed: Direct escalation dispatched to Sales Manager David Kim.');
      } else {
        setActionMsg(`AI Action executed: Rep coaching briefing pushed to ${currentUser?.name || 'Assigned Representative'}.`);
      }
    } catch (err) {
      setActionMsg('Error executing AI action. Please try again.');
    } finally {
      setExecutingKey(null);
    }
    setTimeout(() => setActionMsg(null), 4000);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;
    
    const userMsg = input.trim();
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setIsTyping(true);
    
    try {
      const res = await teamApi.queryTeamAI(userMsg, {
        activeInsightsCount: insights.length,
      });

      setMessages(prev => [
        ...prev,
        {
          role: 'ai',
          text: res.response,
          sourceContext: res.sourceContext,
          confidence: res.confidence,
          recommendedAction: res.recommendedAction,
          timestamp: res.timestamp,
        },
      ]);
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        {
          role: 'ai',
          text: err.message || 'Unable to communicate with Team AI service. Please verify server connectivity.',
          isError: true,
          sourceContext: 'Team AI Service Exception',
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case 'WORKLOAD_RECOMMENDATION': return <Zap className="w-5 h-5 text-blue-500" />;
      case 'DEAL_RISK_WARNING': return <AlertTriangle className="w-5 h-5 text-rose-500" />;
      default: return <TrendingUp className="w-5 h-5 text-purple-500" />;
    }
  };

  return (
    <div className="space-y-6 text-left relative pb-16">
      {/* Action banner */}
      {actionMsg && (
        <div className="p-4 rounded-xl bg-gradient-to-r from-purple-500/10 to-brand-blue/10 border border-purple-500/30 text-purple-600 dark:text-purple-300 text-sm font-semibold flex items-center justify-between shadow-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            <span>{actionMsg}</span>
          </div>
          <button onClick={() => setActionMsg(null)} className="hover:text-purple-800 dark:hover:text-purple-100 transition-colors">&times;</button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Autonomous AI Guidance</Badge>
            <span className="text-xs text-slate-500 dark:text-slate-400">{currentUser?.teamName || 'Primary Squad'}</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.2)]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-3xl font-bold font-heading text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-brand-blue dark:from-purple-400 dark:to-cyan-400 flex items-center gap-2">
            <BrainCircuit className="w-8 h-8 text-purple-500" />
            <span>AI Team Intelligence</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Predictive deal stall alerts, workload capacity balance, and tailored coaching triggers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="primary"
            size="sm"
            onClick={() => setChatOpen(!chatOpen)}
            icon={<MessageSquare className="w-4 h-4" />}
            className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 border-none shadow-lg shadow-purple-500/30"
          >
            {chatOpen ? 'Close AI Chat' : 'Ask AI'}
          </Button>
        </div>
      </div>

      {/* Insight Cards */}
      {loading && insights.length === 0 ? (
        <div className="flex justify-center p-12">
          <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {insights.map((item) => (
            <div
              key={item.id}
              className="group p-6 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-purple-500 to-brand-blue opacity-0 group-hover:opacity-100 transition-opacity" />
              
              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-2.5">
                  <div className={`p-1.5 rounded-lg ${
                    item.type === 'WORKLOAD_RECOMMENDATION' ? 'bg-blue-500/10' :
                    item.type === 'DEAL_RISK_WARNING' ? 'bg-rose-500/10' :
                    'bg-purple-500/10'
                  }`}>
                    {getIconForType(item.type)}
                  </div>
                  <span className={`px-2.5 py-1 rounded-md text-[10px] uppercase tracking-wider font-bold ${
                    item.type === 'WORKLOAD_RECOMMENDATION' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' :
                    item.type === 'DEAL_RISK_WARNING' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' :
                    'bg-purple-500/10 text-purple-600 dark:text-purple-400'
                  }`}>
                    {item.type.replace(/_/g, ' ')}
                  </span>
                  <Badge variant={item.priority === 'Critical' ? 'danger' : 'warning'} size="sm" className="shadow-sm">
                    {item.priority}
                  </Badge>
                  <span className="text-xs font-semibold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                    Confidence: <span className="text-slate-800 dark:text-slate-200">{(item.confidenceScore * 100).toFixed(0)}%</span>
                  </span>
                </div>

                <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
                  {item.summary}
                </p>
              </div>

              <div className="shrink-0">
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => handleAction(item.actionKey)}
                  loading={executingKey === item.actionKey}
                  disabled={executingKey === item.actionKey}
                  icon={<Sparkles className="w-4 h-4" />}
                  className="w-full md:w-auto shadow-md hover:shadow-lg transition-shadow"
                >
                  {executingKey === item.actionKey ? 'Executing...' : item.actionLabel}
                </Button>
              </div>
            </div>
          ))}
          {insights.length === 0 && !loading && (
             <div className="text-center py-12 text-slate-500 bg-white dark:bg-surface-dark rounded-2xl border border-slate-200 dark:border-border-dark">
               <BrainCircuit className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
               <p>No AI insights currently available. The squad is performing optimally.</p>
             </div>
          )}
        </div>
      )}

      {/* AI Chat Drawer / Modal */}
      {chatOpen && (
        <div className="fixed bottom-6 right-6 w-96 max-w-[calc(100vw-3rem)] bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50 animate-slide-up">
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-white">
              <Sparkles className="w-5 h-5" />
              <span className="font-bold">Team AI Assistant</span>
            </div>
            <button onClick={() => setChatOpen(false)} className="text-white/80 hover:text-white transition-colors">
              &times;
            </button>
          </div>
          
          <div className="flex-1 p-4 overflow-y-auto max-h-96 min-h-[300px] space-y-4 bg-slate-50 dark:bg-slate-900/50">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'ai' ? 'justify-start' : 'justify-end'}`}>
                <div className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm shadow-sm space-y-2 ${
                  msg.role === 'ai' 
                    ? msg.isError
                      ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-900 rounded-tl-none'
                      : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-100 dark:border-slate-700 rounded-tl-none' 
                    : 'bg-purple-600 text-white rounded-tr-none'
                }`}>
                  <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>

                  {msg.role === 'ai' && !msg.isError && (msg.sourceContext || msg.confidence !== undefined) && (
                    <div className="pt-1.5 border-t border-slate-100 dark:border-slate-700/60 flex flex-wrap items-center gap-1.5 text-[10px]">
                      {msg.confidence !== undefined && (
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-500/20">
                          {Math.round(msg.confidence * 100)}% Confidence
                        </span>
                      )}
                      {msg.sourceContext && (
                        <span className="text-slate-500 dark:text-slate-400 truncate max-w-[210px]" title={msg.sourceContext}>
                          Source: {msg.sourceContext}
                        </span>
                      )}
                    </div>
                  )}

                  {msg.recommendedAction && (
                    <div className="pt-1">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleAction(msg.recommendedAction!)}
                        icon={<Sparkles className="w-3 h-3" />}
                        className="bg-purple-600 hover:bg-purple-700 text-white text-xs py-1 px-2.5"
                      >
                        Execute AI Action
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white dark:bg-slate-800 text-slate-500 border border-slate-100 dark:border-slate-700 rounded-2xl rounded-tl-none px-4 py-3 shadow-sm flex gap-1">
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
          
          <form onSubmit={handleSendChat} className="p-3 bg-white dark:bg-surface-dark border-t border-slate-200 dark:border-border-dark flex items-center gap-2">
            <input 
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about squad performance..."
              className="flex-1 bg-slate-100 dark:bg-slate-800 border-none rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none text-slate-900 dark:text-white"
            />
            <button 
              type="submit"
              disabled={!input.trim() || isTyping}
              className="p-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
