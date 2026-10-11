const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

const additionalTabs = `
      {/* ORDERS & INVOICES TAB */}
      {activeTab === 'orders' && (
        <div className="space-y-12 animate-in fade-in duration-700 pb-20">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
              <div>
                <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 tracking-tight flex items-center gap-3">
                  <CreditCard className="w-10 h-10 text-brand-blue" />
                  Orders & Invoices
                </h2>
                <p className="text-slate-500 text-lg font-medium mt-3">Review your billing history, pending invoices, and processed orders.</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Invoices */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-sm rounded-[2rem] border border-slate-200/60 dark:border-slate-800 p-8 shadow-sm">
                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <FileText className="w-6 h-6 text-brand-gold" />
                  Billing & Invoices
                </h3>
                {invoices.length === 0 ? (
                  <p className="text-slate-500">No invoices available.</p>
                ) : (
                  <div className="space-y-4">
                    {invoices.map(inv => (
                      <div key={inv.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:border-brand-blue/30 transition-all cursor-pointer">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600">
                            <CheckCircle2 className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">{inv.invoiceNumber}</div>
                            <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">{new Date(inv.dueDate).toLocaleDateString()}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-black text-lg text-slate-900 dark:text-white">$\{(inv.amount || 0).toLocaleString()}</div>
                          <Badge variant={inv.status === 'PAID' ? 'success' : 'warning'} size="sm">{inv.status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Orders */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-sm rounded-[2rem] border border-slate-200/60 dark:border-slate-800 p-8 shadow-sm">
                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <Package className="w-6 h-6 text-brand-blue" />
                  Processed Orders
                </h3>
                {orders.length === 0 ? (
                  <p className="text-slate-500">No orders available.</p>
                ) : (
                  <div className="space-y-4">
                    {orders.map(o => (
                      <div key={o.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:border-brand-blue/30 transition-all cursor-pointer">
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{o.productName}</div>
                          <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">Order #{o.orderNumber}</div>
                        </div>
                        <div className="font-black text-lg text-slate-900 dark:text-white">$\{(o.finalAmount || 0).toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUPPORT & SUCCESS TAB */}
      {activeTab === 'support' && (
        <div className="space-y-12 animate-in fade-in duration-700 pb-20">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
              <div>
                <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 tracking-tight flex items-center gap-3">
                  <LifeBuoy className="w-10 h-10 text-brand-gold" />
                  Support Tickets
                </h2>
                <p className="text-slate-500 text-lg font-medium mt-3">Track your active technical support cases and escalations.</p>
              </div>
              <Button variant="primary" onClick={() => setNewTicketModal(true)} icon={<Plus className="w-4 h-4" />}>
                New Ticket
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {tickets.length === 0 ? (
                <div className="col-span-full p-12 bg-white/50 dark:bg-slate-900/50 rounded-[2rem] border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center text-center">
                  <MessageSquare className="w-12 h-12 text-slate-400 mb-4" />
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">No Open Tickets</h3>
                  <p className="text-slate-500 dark:text-slate-400 max-w-sm">Need help? Open a new support ticket and our team will assist you.</p>
                </div>
              ) : (
                tickets.map(t => (
                  <div key={t.id} className="p-6 bg-white dark:bg-slate-900/80 backdrop-blur-sm rounded-[2rem] border border-slate-200/60 dark:border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-md transition-all">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="font-extrabold text-lg text-slate-900 dark:text-white">{t.issue}</h4>
                        <Badge variant={t.priority === 'URGENT' || t.priority === 'HIGH' ? 'danger' : 'info'} size="sm">{t.priority}</Badge>
                      </div>
                      <p className="text-sm text-slate-500 line-clamp-1">{t.description}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <Badge variant={t.status === 'CLOSED' ? 'success' : 'warning'} size="sm">{t.status}</Badge>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{new Date(t.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ACCOUNT PROFILE TAB */}
      {activeTab === 'profile' && (
        <div className="space-y-12 animate-in fade-in duration-700 pb-20">
          <div className="flex flex-col gap-8">
            <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 tracking-tight flex items-center gap-3">
              <Building className="w-10 h-10 text-brand-blue" />
              Account Profile
            </h2>
            <div className="bg-white dark:bg-slate-900/80 backdrop-blur-sm rounded-[2rem] border border-slate-200/60 dark:border-slate-800 p-8 max-w-3xl shadow-sm">
              <div className="space-y-6">
                <div className="flex items-center gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
                  <div className="w-20 h-20 rounded-2xl bg-brand-blue/10 flex items-center justify-center text-3xl font-black text-brand-blue">
                    {(customer?.company || customer?.name || 'C')[0]}
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white">{customer?.company || customer?.name}</h3>
                    <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mt-1">Enterprise Client &bull; ID: {customerId}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Primary Contact</label>
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl font-bold text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700">{customer?.name}</div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Email Address</label>
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl font-bold text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700">{customer?.email}</div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Industry</label>
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl font-bold text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700">{customer?.industry || 'Technology'}</div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Account Status</label>
                    <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 rounded-xl font-black border border-emerald-200 dark:border-emerald-800 flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5" /> Active & Verified
                    </div>
                  </div>
                </div>
                
                <div className="pt-4 flex justify-end">
                  <Button variant="primary" icon={<Settings className="w-4 h-4" />}>Update Profile</Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVITIES & TASKS TAB */}
      {activeTab === 'activities' && (
        <div className="space-y-12 animate-in fade-in duration-700 pb-20">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
              <div>
                <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 tracking-tight flex items-center gap-3">
                  <Clock className="w-10 h-10 text-brand-blue" />
                  Activities & Tasks
                </h2>
                <p className="text-slate-500 text-lg font-medium mt-3">Recent actions, logins, and pending tasks on your account.</p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900/80 backdrop-blur-sm rounded-[2rem] border border-slate-200/60 dark:border-slate-800 p-8 max-w-3xl shadow-sm">
               <div className="relative border-l-2 border-slate-200 dark:border-slate-700 ml-4 space-y-8 py-4">
                 <div className="relative pl-8">
                   <div className="absolute -left-[11px] top-1 w-5 h-5 rounded-full bg-brand-blue shadow-[0_0_0_4px_rgba(255,255,255,1)] dark:shadow-[0_0_0_4px_rgba(15,23,42,1)]"></div>
                   <div className="font-extrabold text-slate-900 dark:text-white">Logged into Enterprise Portal</div>
                   <div className="text-sm font-bold text-brand-blue mt-1">Just now</div>
                 </div>
                 <div className="relative pl-8">
                   <div className="absolute -left-[11px] top-1 w-5 h-5 rounded-full bg-slate-300 dark:bg-slate-600 shadow-[0_0_0_4px_rgba(255,255,255,1)] dark:shadow-[0_0_0_4px_rgba(15,23,42,1)]"></div>
                   <div className="font-extrabold text-slate-900 dark:text-white">Reviewed Products & Subscriptions</div>
                   <div className="text-sm font-bold text-slate-500 mt-1">2 hours ago</div>
                 </div>
                 <div className="relative pl-8">
                   <div className="absolute -left-[11px] top-1 w-5 h-5 rounded-full bg-slate-300 dark:bg-slate-600 shadow-[0_0_0_4px_rgba(255,255,255,1)] dark:shadow-[0_0_0_4px_rgba(15,23,42,1)]"></div>
                   <div className="font-extrabold text-slate-900 dark:text-white">System Security Sync Complete</div>
                   <div className="text-sm font-bold text-slate-500 mt-1">Yesterday</div>
                 </div>
               </div>
            </div>
          </div>
        </div>
      )}
`;

cp = cp.replace("    </div>\n  );\n};\n", additionalTabs + "\n    </div>\n  );\n};\n");
// In case the file end differs slightly:
if (cp.indexOf(additionalTabs) === -1) {
  cp = cp.replace("    </div>\r\n  );\r\n};\r\n", additionalTabs + "\r\n    </div>\r\n  );\r\n};\r\n");
}
if (cp.indexOf(additionalTabs) === -1) {
  cp = cp.replace("    </div>\n  );\n}", additionalTabs + "\n    </div>\n  );\n}");
}

fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
console.log('Missing tabs appended successfully');
