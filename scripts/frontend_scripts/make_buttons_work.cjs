const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

// 1. Inject States
if (!cp.includes('setToggles')) {
    const stateInjection = `
  const [toggles, setToggles] = useState({ sla: true, invoice: true, marketing: false });
  const [sessionsRevoked, setSessionsRevoked] = useState(false);
  const [isEditProfileModalOpen, setEditProfileModalOpen] = useState(false);
  const [isScheduleModalOpen, setScheduleModalOpen] = useState(false);
`;
    cp = cp.replace("const [ticketPriority, setTicketPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');", "const [ticketPriority, setTicketPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');\n" + stateInjection);
}

// 2. Replace Profile Tab Block
const profileStart = "{/* ACCOUNT PROFILE TAB */}";
const activitiesStart = "{/* ACTIVITIES & TASKS TAB */}";

const startIndex = cp.indexOf(profileStart);
const endIndex = cp.indexOf(activitiesStart);

if (startIndex !== -1 && endIndex !== -1) {
    const newProfileTab = `
      {/* ACCOUNT PROFILE TAB */}
      {activeTab === 'profile' && (
        <div className="space-y-8 animate-in fade-in duration-700 pb-20">
          <div>
            <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 tracking-tight flex items-center gap-3">
              <Building2 className="w-10 h-10 text-brand-blue" />
              Enterprise Profile
            </h2>
            <p className="text-slate-500 text-lg font-medium mt-3">Manage your organization's identity, billing parameters, and security settings.</p>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 mt-4">
            {/* LEFT COLUMN: Identity & Account Manager */}
            <div className="xl:col-span-1 space-y-8">
              {/* Profile Card */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-xl shadow-slate-200/20 dark:shadow-none overflow-hidden relative">
                <div className="h-32 bg-gradient-to-r from-brand-blue to-purple-600"></div>
                <div className="px-8 pb-8 relative">
                  <div className="w-24 h-24 rounded-2xl bg-white dark:bg-slate-900 flex items-center justify-center text-4xl font-black text-brand-blue border-4 border-white dark:border-slate-900 shadow-lg absolute -top-12">
                    {(customer?.company || customer?.name || 'C')[0]}
                  </div>
                  <div className="pt-16">
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white leading-tight">{customer?.company || customer?.name}</h3>
                    <p className="text-brand-blue font-bold text-xs uppercase tracking-widest mt-1">ID: {customerId}</p>
                    <div className="mt-8 space-y-6">
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Primary Contact</label>
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <User className="w-4 h-4 text-slate-400" /> {customer?.name}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Corporate Email</label>
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <Mail className="w-4 h-4 text-slate-400" /> {customer?.email}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">HQ Location</label>
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-slate-400" /> {customer?.city || 'Global HQ'}
                        </div>
                      </div>
                      <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                        <div className="inline-flex px-3 py-1.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-lg font-black border border-emerald-200 dark:border-emerald-800 items-center gap-2 text-xs uppercase tracking-widest w-full justify-center">
                          <CheckCircle2 className="w-4 h-4" /> Verified Enterprise
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dedicated Account Manager */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm p-6">
                <h4 className="font-black text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-brand-gold" /> Dedicated Success Rep
                </h4>
                <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                  <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden shrink-0 flex items-center justify-center font-bold text-brand-blue">DK</div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white text-sm">David Kim</div>
                    <div className="text-xs text-slate-500 font-medium">VP, Enterprise Sales</div>
                  </div>
                </div>
                <Button onClick={() => setScheduleModalOpen(true)} variant="outline" className="w-full mt-4 text-xs">Schedule Business Review</Button>
              </div>
            </div>

            {/* RIGHT COLUMN: Configuration */}
            <div className="xl:col-span-2 space-y-8">
              
              {/* Billing & Tax Configuration */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm p-8">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <CreditCard className="w-6 h-6 text-brand-blue" />
                    Billing & Tax Configuration
                  </h3>
                  <Button onClick={() => setEditProfileModalOpen(true)} variant="outline" size="sm" icon={<Settings className="w-4 h-4" />}>Edit</Button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Registered Address</label>
                    <div className="font-bold text-slate-900 dark:text-white text-sm leading-relaxed">
                      {customer?.billingAddress || '100 Enterprise Way, Suite 400'}<br/>
                      {customer?.city || 'San Francisco'}, CA 94105<br/>
                      United States
                    </div>
                  </div>
                  
                  <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Tax ID / VAT Registration</label>
                    <div className="font-mono font-black text-slate-900 dark:text-white text-lg tracking-wider">
                      US-8492001-ENT
                    </div>
                    <Badge variant="success" size="sm" className="mt-3">Verified</Badge>
                  </div>
                </div>
              </div>

              {/* Security & Access */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm p-8">
                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6 text-emerald-500" />
                  Security & Access Control
                </h3>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">Two-Factor Authentication (2FA)</div>
                      <div className="text-xs text-slate-500 font-medium">Protect your portal with TOTP authenticator</div>
                    </div>
                    <Badge variant="success" size="sm">Enabled</Badge>
                  </div>
                  
                  {!sessionsRevoked ? (
                    <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">Active Sessions</div>
                        <div className="text-xs text-slate-500 font-medium">Last login: Today at 09:42 AM (IP: 192.168.1.1)</div>
                      </div>
                      <Button onClick={() => setSessionsRevoked(true)} variant="outline" size="sm" className="text-xs text-red-500 hover:text-red-600 hover:border-red-500 hover:bg-red-50 dark:hover:bg-red-900/20">Revoke All</Button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl border border-emerald-200 dark:border-emerald-800">
                      <div>
                        <div className="font-bold text-emerald-700 dark:text-emerald-400">All external sessions revoked</div>
                        <div className="text-xs text-emerald-600 dark:text-emerald-500 font-medium">Only this current session remains active.</div>
                      </div>
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    </div>
                  )}
                </div>
              </div>

              {/* Notifications & Communications */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm p-8">
                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <Bell className="w-6 h-6 text-purple-500" />
                  Communication Preferences
                </h3>
                
                <div className="space-y-4">
                  <label onClick={() => setToggles(p => ({...p, sla: !p.sla}))} className="flex items-center justify-between cursor-pointer group p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-sm group-hover:text-brand-blue">SLA Breach Alerts</div>
                      <div className="text-xs text-slate-500">Instant notification if support tickets approach SLA limit</div>
                    </div>
                    <div className={\`w-10 h-6 rounded-full relative shadow-inner flex items-center shrink-0 transition-colors \${toggles.sla ? 'bg-brand-blue' : 'bg-slate-200 dark:bg-slate-700'}\`}>
                      <div className={\`w-4 h-4 bg-white rounded-full absolute shadow-sm transition-all \${toggles.sla ? 'right-1' : 'left-1'}\`}></div>
                    </div>
                  </label>
                  
                  <label onClick={() => setToggles(p => ({...p, invoice: !p.invoice}))} className="flex items-center justify-between cursor-pointer group p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-sm group-hover:text-brand-blue">Invoice & Billing Receipts</div>
                      <div className="text-xs text-slate-500">Receive automatic PDF invoices upon payment processing</div>
                    </div>
                    <div className={\`w-10 h-6 rounded-full relative shadow-inner flex items-center shrink-0 transition-colors \${toggles.invoice ? 'bg-brand-blue' : 'bg-slate-200 dark:bg-slate-700'}\`}>
                      <div className={\`w-4 h-4 bg-white rounded-full absolute shadow-sm transition-all \${toggles.invoice ? 'right-1' : 'left-1'}\`}></div>
                    </div>
                  </label>
                  
                  <label onClick={() => setToggles(p => ({...p, marketing: !p.marketing}))} className="flex items-center justify-between cursor-pointer group p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-sm group-hover:text-brand-blue">Product Updates & Marketing</div>
                      <div className="text-xs text-slate-500">Occasional emails about new features and enterprise modules</div>
                    </div>
                    <div className={\`w-10 h-6 rounded-full relative shadow-inner flex items-center shrink-0 transition-colors \${toggles.marketing ? 'bg-brand-blue' : 'bg-slate-200 dark:bg-slate-700'}\`}>
                      <div className={\`w-4 h-4 bg-white rounded-full absolute shadow-sm transition-all \${toggles.marketing ? 'right-1' : 'left-1'}\`}></div>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
`;

    cp = cp.substring(0, startIndex) + newProfileTab + cp.substring(endIndex);

    // 3. Inject Modals
    const modalsInjection = `
      {/* EDIT PROFILE MODAL */}
      {isEditProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] w-full max-w-lg shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="font-black text-xl text-slate-900 dark:text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-brand-blue" />
                Edit Configuration
              </h3>
              <button onClick={() => setEditProfileModalOpen(false)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition-colors">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Registered Address</label>
                <textarea className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl p-4 font-bold text-slate-900 dark:text-white focus:border-brand-blue focus:outline-none" rows={3} defaultValue={customer?.billingAddress || '100 Enterprise Way, Suite 400\\nSan Francisco, CA 94105\\nUnited States'}></textarea>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Tax ID / VAT Registration</label>
                <input type="text" className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl p-4 font-mono font-bold text-slate-900 dark:text-white focus:border-brand-blue focus:outline-none" defaultValue="US-8492001-ENT" />
              </div>
            </div>
            <div className="p-6 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-100 dark:border-slate-800 flex gap-4 justify-end">
              <Button variant="outline" onClick={() => setEditProfileModalOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => setEditProfileModalOpen(false)}>Save Changes</Button>
            </div>
          </div>
        </div>
      )}

      {/* SCHEDULE BUSINESS REVIEW MODAL */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="font-black text-xl text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-brand-gold" />
                Schedule Review
              </h3>
              <button onClick={() => setScheduleModalOpen(false)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition-colors">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="p-6 space-y-6 text-center">
              <div className="w-20 h-20 bg-brand-gold/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Briefcase className="w-10 h-10 text-brand-gold" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">Meet with David Kim</h4>
                <p className="text-slate-500 text-sm mt-2">Pick a time to review your account performance, upgrade options, and SLA metrics.</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <button className="p-4 rounded-xl border-2 border-brand-blue bg-brand-blue/5 font-bold text-brand-blue hover:bg-brand-blue/10 transition-colors">
                  Next Tuesday<br/><span className="text-sm font-medium">10:00 AM PST</span>
                </button>
                <button className="p-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300 hover:border-slate-300 transition-colors">
                  Next Thursday<br/><span className="text-sm font-medium">1:30 PM PST</span>
                </button>
              </div>
            </div>
            <div className="p-6 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-100 dark:border-slate-800 flex gap-4">
              <Button className="w-full" variant="primary" onClick={() => setScheduleModalOpen(false)}>Confirm Appointment</Button>
            </div>
          </div>
        </div>
      )}
    `;

    // Append right before the final tag
    cp = cp.replace("    </div>\n  );\n};\n", modalsInjection + "\n    </div>\n  );\n};\n");
    // Backup fallback:
    if (!cp.includes("EDIT PROFILE MODAL")) {
       cp = cp.replace("    </div>\r\n  );\r\n};\r\n", modalsInjection + "\r\n    </div>\r\n  );\r\n};\r\n");
    }

    fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
    console.log('Made buttons working!');
} else {
    console.log('Markers not found');
}
