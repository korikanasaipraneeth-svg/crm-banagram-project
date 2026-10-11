import React, { useState, useEffect } from 'react';
import { executiveApi, ExecContact } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { Phone, Mail, User, Building, RefreshCw, Search } from 'lucide-react';

export const ExecutiveContactsPage: React.FC = () => {
  const [contacts, setContacts] = useState<ExecContact[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [liveSynced, setLiveSynced] = useState(false);

  const loadContacts = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getContacts();
      setContacts(data);
    } catch (err) {
      console.error('Failed to load contacts', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContacts();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      loadContacts();
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const headers = ['Contact Name', 'Job Title', 'Company', 'Email', 'Phone', 'Relationship Tag', 'Last Contact'];
    const rows = contacts.map(c => [(c.name || 'Unknown Name'), (c.title || 'No Title'), (c.company || 'Unknown Company'), (c.email || 'No Email'), (c.phone || 'No Phone'), (c.relationship || 'Unknown'), (c.lastContact || 'Never')]);
    exportToExcel('Executive_Stakeholder_Contacts.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Name', 'Title', 'Company', 'Email', 'Role/Tag'];
    const rows = contacts.map(c => [(c.name || 'Unknown Name'), (c.title || 'No Title'), (c.company || 'Unknown Company'), (c.email || 'No Email'), (c.relationship || 'Unknown')]);
    exportToPdf('Executive Enterprise Stakeholder Directory', 'Key Buyer & Decision Maker Roster', headers, rows, 'Executive_Contacts.pdf');
  };

  const filtered = contacts.filter(c =>
    (c.name || 'Unknown Name').toLowerCase().includes(search.toLowerCase()) ||
    (c.company || 'Unknown Company').toLowerCase().includes(search.toLowerCase()) ||
    (c.title || 'No Title').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Contact Management</Badge>
            <span className="text-xs text-slate-300">&bull; Key Buyer Directory</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Decision Makers & Enterprise Stakeholders
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Direct access to Champions, CTOs, and Budget Approvers across your assigned accounts.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button variant="premium" size="sm" onClick={() => console.log('New Contact clicked')} icon={<User className="w-4 h-4" />}>New Contact</Button>
          <Button
            variant="neutral"
            size="sm"
            onClick={loadContacts}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative max-w-md flex items-center">
        <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by contact name, company, or title..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30" />
        <Button variant="neutral" onClick={() => console.log('Filter clicked')} className="ml-2 h-full py-2.5">Filter</Button>
      </div>

      {/* Contacts Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {filtered.map(c => (
          <div
            key={c.id}
            className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm space-y-3.5 text-xs hover:border-brand-blue/40 transition-all"
          >
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-bold text-slate-900 dark:text-white text-sm">{(c.name || 'Unknown Name')}</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">{(c.title || 'No Title')}</p>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-blue mt-1">
                  <Building className="w-3.5 h-3.5" />
                  <span>{(c.company || 'Unknown Company')}</span>
                </div>
              </div>
              <Badge variant="info" size="xs">
                {(c.relationship || 'Unknown')}
              </Badge>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-border-dark text-[11px] text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>{(c.email || 'No Email')}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>{(c.phone || 'No Phone')}</span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400">
              <span>Last Touch: {(c.lastContact || 'Never')}</span>
              <a
                href={`mailto:${(c.email || 'No Email')}`}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-surface-dark-subtle hover:bg-brand-blue hover:text-white font-semibold transition-all"
              >
                Send Email
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
export default ExecutiveContactsPage;



