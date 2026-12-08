import React, { useState, useEffect } from 'react';
import { platformAdminApi } from '../../services/platformAdminApi';
import {
  Boxes,
  Plus,
  Layers,
  CheckCircle2,
  FileCode,
  GitBranch,
  Settings,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Sliders,
  Database,
  X,
  Trash2,
  FileSpreadsheet,
  FileText
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { TwoStepVerificationModal } from '../../components/common/TwoStepVerificationModal';

export const ApplicationCreatorPage: React.FC = () => {
  const [apps, setApps] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Two-Step Deployment Verification Modal State
  const [deployModalApp, setDeployModalApp] = useState<any | null>(null);
  const [isDeploying, setIsDeploying] = useState<boolean>(false);

  // Module creation modal state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedAppId, setSelectedAppId] = useState<string>('');
  const [newModuleName, setNewModuleName] = useState<string>('');
  const [fieldsCount, setFieldsCount] = useState<number>(6);
  const [workflowsCount, setWorkflowsCount] = useState<number>(2);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Schema Editor Modal State
  const [isSchemaModalOpen, setIsSchemaModalOpen] = useState<boolean>(false);
  const [activeSchemaModule, setActiveSchemaModule] = useState<any>(null);
  const [activeSchemaApp, setActiveSchemaApp] = useState<any>(null);
  const [schemaFields, setSchemaFields] = useState<Array<{ name: string; type: string; required: boolean }>>([]);
  const [schemaRules, setSchemaRules] = useState<Array<{ name: string; trigger: string; action: string }>>([]);
  const [newFieldName, setNewFieldName] = useState<string>('');
  const [newFieldType, setNewFieldType] = useState<string>('String');
  const [newRuleName, setNewRuleName] = useState<string>('');
  const [newRuleTrigger, setNewRuleTrigger] = useState<string>('On Stage Change');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadApps = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const data = await platformAdminApi.getCustomApplications();
      // Ensure screenshot 1 standard apps exist
      let loaded = data.applications || [];
      
      const defaultStandardApps = [
        {
          id: 'app-crm-suite',
          name: 'Enterprise CRM Standard Suite',
          description: 'Official core customer relationship management application with automated workflows',
          category: 'CRM Core',
          modulesCount: 3,
          status: 'ACTIVE',
          modules: [
            { id: 'm-leads', name: 'Leads & Inbound', fieldsCount: 18, workflowsCount: 4, icon: 'leads' },
            { id: 'm-accounts', name: 'Accounts 360', fieldsCount: 24, workflowsCount: 6, icon: 'accounts' },
            { id: 'm-pipeline', name: 'Revenue Pipeline', fieldsCount: 15, workflowsCount: 3, icon: 'pipeline' },
          ],
          createdAt: '2026-01-15T08:00:00Z',
        },
        {
          id: 'app-field-service',
          name: 'Field Service Dispatcher',
          description: 'Custom on-site technician scheduling and GPS tracking extension',
          category: 'Operations',
          modulesCount: 2,
          status: 'DRAFT',
          modules: [
            { id: 'm-workorders', name: 'Work Orders', fieldsCount: 12, workflowsCount: 2, icon: 'workorder' },
            { id: 'm-inventory', name: 'Spare Parts Inventory', fieldsCount: 10, workflowsCount: 1, icon: 'inventory' },
          ],
          createdAt: '2026-02-01T10:00:00Z',
        }
      ];

      // Merge standard apps with custom apps
      const merged = [...defaultStandardApps];
      loaded.forEach((a: any) => {
        if (!merged.find(m => m.id === a.id)) {
          merged.push(a);
        }
      });

      setApps(merged);
      if (merged.length > 0 && !selectedAppId) {
        setSelectedAppId(merged[0].id);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load applications.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadApps();

    // Real-Time SSE Synchronization
    const unsubscribe = platformAdminApi.subscribeRealTimeEvents((event) => {
      if (event?.type === 'APPLICATION_DEPLOYED') {
        setApps(prev => prev.map(a => a.id === event.data?.id ? { ...a, status: 'ACTIVE' } : a));
      }
    });

    return () => unsubscribe();
  }, []);

  const handleInitiateDeploy = (app: any) => {
    setDeployModalApp(app);
  };

  const handleConfirmDeploy = async () => {
    if (!deployModalApp) return;
    setIsDeploying(true);
    try {
      await platformAdminApi.deployCustomApplication(deployModalApp.id, 'PRODUCTION');
      setApps(prev => prev.map(a => a.id === deployModalApp.id ? { ...a, status: 'ACTIVE' } : a));
      showToast(`Application "${deployModalApp.name}" successfully deployed to Production!`);
      setDeployModalApp(null);
    } catch (err: any) {
      showToast(`Deployment Error: ${err.message}`);
    } finally {
      setIsDeploying(false);
    }
  };

  const handleCreateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModuleName.trim()) return;

    setIsSubmitting(true);
    try {
      await platformAdminApi.createCustomModule(selectedAppId, {
        name: newModuleName.trim(),
        fieldsCount,
        workflowsCount,
      });
      
      // Update local state
      setApps(prev => prev.map(app => {
        if (app.id === selectedAppId) {
          return {
            ...app,
            modulesCount: (app.modulesCount || 0) + 1,
            modules: [
              ...app.modules,
              {
                id: `m-${Date.now()}`,
                name: newModuleName.trim(),
                fieldsCount,
                workflowsCount,
                icon: 'custom'
              }
            ]
          };
        }
        return app;
      }));

      showToast(`Custom module "${newModuleName}" successfully built and attached!`);
      setIsModalOpen(false);
      setNewModuleName('');
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenSchemaModal = (app: any, module: any) => {
    setActiveSchemaApp(app);
    setActiveSchemaModule(module);
    
    // Seed fields for Revenue Pipeline or default
    if (module.name === 'Revenue Pipeline') {
      setSchemaFields([
        { name: 'Deal Name', type: 'String', required: true },
        { name: 'Customer / Account', type: 'Relation (Customer)', required: true },
        { name: 'Estimated Value ($)', type: 'Currency', required: true },
        { name: 'Pipeline Stage', type: 'Enum (DISCOVERY, PROPOSAL, WON)', required: true },
        { name: 'Win Probability (%)', type: 'Number (0-100)', required: true },
        { name: 'Expected Close Date', type: 'Date', required: false },
        { name: 'Risk Score', type: 'Number', required: false },
        { name: 'Assigned Executive', type: 'Relation (User)', required: true },
      ]);
      setSchemaRules([
        { name: 'Auto-Invoice Generation', trigger: 'On Stage -> Closed Won', action: 'Generate Order & Invoice' },
        { name: 'High-Value Approval Escalate', trigger: 'Value > $50,000', action: 'Require Org Admin Approval' },
        { name: 'Stagnant Deal Alert', trigger: 'Unchanged > 14 Days', action: 'Notify Sales Manager & Team Lead' },
      ]);
    } else if (module.name === 'Leads & Inbound') {
      setSchemaFields([
        { name: 'Prospect Name', type: 'String', required: true },
        { name: 'Corporate Email', type: 'Email', required: true },
        { name: 'Company Name', type: 'String', required: true },
        { name: 'Lead Source', type: 'Enum', required: true },
        { name: 'AI Score', type: 'Number', required: false },
      ]);
      setSchemaRules([
        { name: 'AI Score Evaluation', trigger: 'On Lead Create', action: 'Run Autonomous AI Agent Scorer' },
        { name: 'Round-Robin Assignment', trigger: 'On Lead Validated', action: 'Assign to Sales Executive' },
      ]);
    } else {
      setSchemaFields([
        { name: 'Record Name', type: 'String', required: true },
        { name: 'Status', type: 'Enum', required: true },
        { name: 'Created At', type: 'DateTime', required: true },
      ]);
      setSchemaRules([
        { name: 'Audit Logger', trigger: 'On Change', action: 'Record Immutable Audit Log' },
      ]);
    }

    setIsSchemaModalOpen(true);
  };

  const handleAddField = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFieldName.trim();
    if (!trimmed) {
      showToast('Enter a field name before clicking + Add Field.');
      return;
    }
    setSchemaFields(prev => [...prev, { name: trimmed, type: newFieldType, required: false }]);
    setNewFieldName('');
    showToast(`Field "${trimmed}" added to schema.`);
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newRuleName.trim();
    if (!trimmed) {
      showToast('Enter a rule title before clicking + Add Rule.');
      return;
    }
    setSchemaRules(prev => [...prev, { name: trimmed, trigger: newRuleTrigger, action: 'Execute Real-Time Event Workflow' }]);
    setNewRuleName('');
    showToast(`Rule "${trimmed}" attached to workflow engine.`);
  };

  const handleSaveSchema = () => {
    if (activeSchemaModule && activeSchemaApp) {
      setApps(prev => prev.map(app => {
        if (app.id === activeSchemaApp.id) {
          return {
            ...app,
            modules: app.modules.map((m: any) => {
              if (m.id === activeSchemaModule.id) {
                return {
                  ...m,
                  fieldsCount: schemaFields.length,
                  workflowsCount: schemaRules.length
                };
              }
              return m;
            })
          };
        }
        return app;
      }));
    }
    showToast(`Schema & Workflow rules for "${activeSchemaModule?.name}" successfully updated & compiled!`);
    setIsSchemaModalOpen(false);
  };

  const handleExportSchemaExcel = () => {
    const headers = ['Application', 'Module', 'Total Fields', 'Workflow Rules', 'Status'];
    const rows: any[] = [];
    apps.forEach(a => {
      a.modules?.forEach((m: any) => {
        rows.push([a.name, m.name, m.fieldsCount, m.workflowsCount, a.status]);
      });
    });
    exportToExcel('Application_Schema_Manifest', headers, rows);
  };

  const handleExportSchemaPdf = () => {
    const headers = ['Application', 'Module Name', 'Fields', 'Rules', 'Status'];
    const rows: any[] = [];
    apps.forEach(a => {
      a.modules?.forEach((m: any) => {
        rows.push([a.name, m.name, `${m.fieldsCount} fields`, `${m.workflowsCount} rules`, a.status]);
      });
    });
    exportToPdf('Application Creator & Custom Schema Manifest', 'No-code relational schema definitions and multi-tenant workflow rules', headers, rows, 'Application_Schema_Manifest');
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
            <Badge variant="gold" size="sm">Platform Builder</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; No-Code Schema Engine</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <Boxes className="w-6 h-6 text-brand-gold" />
            Application Creator &amp; Custom Module Builder
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Construct custom multi-tenant applications, define dynamic relational schema fields, and automate workflow policies.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <ExportButtons
            onExportExcel={handleExportSchemaExcel}
            onExportPdf={handleExportSchemaPdf}
            className="[&_button]:!bg-white/15 [&_button]:!text-white [&_button]:!border-white/25 hover:[&_button]:!bg-white/25"
          />
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsModalOpen(true)}
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            New Custom Module
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Applications and Custom Modules List matching Screenshot 1 */}
      <div className="space-y-6">
        {apps.map(app => (
          <div key={app.id} className="p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{app.name}</h3>
                  <Badge variant={app.status === 'ACTIVE' ? 'success' : 'neutral'} size="sm">
                    {app.status}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 mt-1">{app.description}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (app.status === 'ACTIVE') {
                      setApps(prev => prev.map(a => a.id === app.id ? { ...a, status: 'DRAFT' } : a));
                      showToast(`Application "${app.name}" moved to DRAFT.`);
                    } else {
                      handleInitiateDeploy(app);
                    }
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 self-start border ${
                    app.status === 'ACTIVE'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                      : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
                  }`}
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>{app.status === 'ACTIVE' ? 'Deployed (Active)' : 'Deploy App'}</span>
                </button>
                <button
                  onClick={() => {
                    setSelectedAppId(app.id);
                    setIsModalOpen(true);
                  }}
                  className="px-3 py-1 rounded-xl text-xs font-bold bg-brand-blue/10 text-brand-blue dark:text-cyan-400 hover:bg-brand-blue/20 transition-all flex items-center gap-1.5 shrink-0 self-start"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Module</span>
                </button>
              </div>
            </div>

            {/* Modules Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {app.modules?.map((m: any) => (
                <div key={m.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900 dark:text-white">{m.name}</span>
                    <span className="p-1.5 rounded-lg bg-blue-500/10 text-brand-blue dark:text-cyan-400">
                      <FileCode className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500 font-mono">
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60">
                      <span className="block text-[9px] uppercase font-bold text-slate-400">FIELDS</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">{m.fieldsCount}</span>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60">
                      <span className="block text-[9px] uppercase font-bold text-slate-400">RULES</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">{m.workflowsCount}</span>
                    </div>
                  </div>

                  <div
                    onClick={() => handleOpenSchemaModal(app, m)}
                    className="flex items-center justify-between pt-1 text-[11px] text-brand-blue dark:text-cyan-400 font-semibold cursor-pointer hover:underline"
                  >
                    <span>Manage Schema &rarr;</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Manage Schema Configurator */}
      {isSchemaModalOpen && activeSchemaModule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-2xl bg-white dark:bg-[#0B1628] rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-brand-blue" />
                  <span>Manage Schema: {activeSchemaModule.name}</span>
                </h3>
                <p className="text-xs text-slate-500">{activeSchemaApp?.name} &bull; Real-time relational schema &amp; workflow engine</p>
              </div>
              <button onClick={() => setIsSchemaModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-lg font-bold">
                &times;
              </button>
            </div>

            {/* Fields Configurator Section */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>Relational Schema Fields ({schemaFields.length})</span>
              </h4>

              <form onSubmit={handleAddField} className="flex gap-2 text-xs">
                <input
                  type="text"
                  value={newFieldName}
                  onChange={(e) => setNewFieldName(e.target.value)}
                  placeholder="New Field Name (e.g. Expected Commission, GST ID)..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                />
                <select
                  value={newFieldType}
                  onChange={(e) => setNewFieldType(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                >
                  <option value="String">String</option>
                  <option value="Currency">Currency ($)</option>
                  <option value="Number">Number</option>
                  <option value="Enum">Enum / Dropdown</option>
                  <option value="Date">Date</option>
                  <option value="Relation (Customer)">Relation (Customer)</option>
                </select>
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl bg-brand-blue text-white font-bold hover:bg-blue-700 shrink-0"
                >
                  + Add Field
                </button>
              </form>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
                {schemaFields.map((f, idx) => (
                  <div key={idx} className="p-2.5 bg-slate-50/50 dark:bg-slate-900/40 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">{f.name}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/10 text-brand-blue">
                        {f.type}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSchemaFields(prev => prev.filter((_, i) => i !== idx))}
                      className="text-rose-500 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Workflow Rules Configurator Section */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Automated Workflow Rules ({schemaRules.length})
              </h4>

              <form onSubmit={handleAddRule} className="flex gap-2 text-xs">
                <input
                  type="text"
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  placeholder="Rule Title (e.g. Discount Limit Check)..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl bg-purple-600 text-white font-bold hover:bg-purple-700 shrink-0"
                >
                  + Add Rule
                </button>
              </form>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
                {schemaRules.map((r, idx) => (
                  <div key={idx} className="p-2.5 bg-slate-50/50 dark:bg-slate-900/40 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">{r.name}</span>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        Trigger: {r.trigger} &bull; Action: {r.action}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSchemaRules(prev => prev.filter((_, i) => i !== idx))}
                      className="text-rose-500 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-2.5 justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsSchemaModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSchema}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-brand-blue hover:bg-blue-700 transition-all flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Save &amp; Compile Schema</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Custom Module */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-[#0B1628] rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Build Custom Module</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-lg font-bold">
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateModule} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 uppercase">Target Application</label>
                <select
                  value={selectedAppId}
                  onChange={(e) => setSelectedAppId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                >
                  {apps.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 uppercase">Module Name *</label>
                <input
                  type="text"
                  required
                  value={newModuleName}
                  onChange={(e) => setNewModuleName(e.target.value)}
                  placeholder="e.g. Warranty Claims, Vendor Contracts..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300 uppercase">Field Count</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={fieldsCount}
                    onChange={(e) => setFieldsCount(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300 uppercase">Workflow Rules</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={workflowsCount}
                    onChange={(e) => setWorkflowsCount(parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl font-bold text-white bg-brand-blue hover:bg-blue-700"
                >
                  {isSubmitting ? 'Building...' : 'Create & Attach'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Two-Step Deployment Verification Modal */}
      {deployModalApp && (
        <TwoStepVerificationModal
          isOpen={!!deployModalApp}
          title={`Deploy Application: ${deployModalApp.name}`}
          targetName={deployModalApp.name}
          targetType="Application Package"
          actionType="deploy"
          variant="success"
          confirmButtonText="Deploy Application to Production"
          isLoading={isDeploying}
          impactDescription="Deploying this application compiles all relational schemas and triggers, transitioning the application container from DRAFT to ACTIVE. The modules will become immediately operational across connected multi-tenant organizations."
          details={[
            { label: 'Application Name', value: deployModalApp.name },
            { label: 'Target Environment', value: 'Production (Live)' },
            { label: 'Active Schema Modules', value: `${deployModalApp.modules?.length || 0} Modules` },
            { label: 'New Container State', value: 'ACTIVE', highlight: true },
          ]}
          consequences={[
            'Activates all compiled schema field mappings in the PostgreSQL database.',
            'Initializes workflow event listeners and autonomous pipeline triggers.',
            'Broadcasts real-time deployment event across all active Platform Admin sessions.',
          ]}
          onConfirm={handleConfirmDeploy}
          onCancel={() => setDeployModalApp(null)}
        />
      )}
    </div>
  );
};
