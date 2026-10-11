const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

// Ensure imports
if (!cp.includes('User,')) {
    cp = cp.replace('import {', 'import { User, Mail, MapPin, Briefcase, ShieldCheck, Bell, ');
}

// Find the start of ACCOUNT PROFILE TAB and end of it (up to ACTIVITIES & TASKS TAB)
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
              <Building className="w-10 h-10 text-brand-blue" />
              Enterprise Profile
            </h2>
            <p className="text-slate-500 text-lg font-medium mt-3">Manage your organization's identity, billing parameters, and security settings.</p>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 mt-4">
            {/* LEFT COLUMN: Identity & Account Manager */}
            <div className="xl:col-span-1 space-y-8">
              {/* Profile Card */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-xl shadow-slate-200/20 dark:shadow-none overflow-hidden relative">
                {/* Banner */}
                <div className="h-32 bg-gradient-to-r from-brand-blue to-purple-600"></div>
                <div className="px-8 pb-8 relative">
                  {/* Avatar Overlap */}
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
                  <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden shrink-0 flex items-center justify-center font-bold text-brand-blue">
                    DK
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white text-sm">David Kim</div>
                    <div className="text-xs text-slate-500 font-medium">VP, Enterprise Sales</div>
                  </div>
                </div>
                <Button variant="outline" className="w-full mt-4 text-xs">Schedule Business Review</Button>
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
                  <Button variant="outline" size="sm" icon={<Settings className="w-4 h-4" />}>Edit</Button>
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
                  
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">Active Sessions</div>
                      <div className="text-xs text-slate-500 font-medium">Last login: Today at 09:42 AM (IP: 192.168.1.1)</div>
                    </div>
                    <Button variant="outline" size="sm" className="text-xs text-red-500 hover:text-red-600 hover:border-red-500">Revoke All</Button>
                  </div>
                </div>
              </div>

              {/* Notifications & Communications */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm p-8">
                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <Bell className="w-6 h-6 text-purple-500" />
                  Communication Preferences
                </h3>
                
                <div className="space-y-4">
                  <label className="flex items-center justify-between cursor-pointer group p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-sm group-hover:text-brand-blue">SLA Breach Alerts</div>
                      <div className="text-xs text-slate-500">Instant notification if support tickets approach SLA limit</div>
                    </div>
                    <div className="w-10 h-6 bg-brand-blue rounded-full relative shadow-inner flex items-center shrink-0">
                      <div className="w-4 h-4 bg-white rounded-full absolute right-1 shadow-sm"></div>
                    </div>
                  </label>
                  
                  <label className="flex items-center justify-between cursor-pointer group p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-sm group-hover:text-brand-blue">Invoice & Billing Receipts</div>
                      <div className="text-xs text-slate-500">Receive automatic PDF invoices upon payment processing</div>
                    </div>
                    <div className="w-10 h-6 bg-brand-blue rounded-full relative shadow-inner flex items-center shrink-0">
                      <div className="w-4 h-4 bg-white rounded-full absolute right-1 shadow-sm"></div>
                    </div>
                  </label>
                  
                  <label className="flex items-center justify-between cursor-pointer group p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-sm group-hover:text-brand-blue">Product Updates & Marketing</div>
                      <div className="text-xs text-slate-500">Occasional emails about new features and enterprise modules</div>
                    </div>
                    <div className="w-10 h-6 bg-slate-200 dark:bg-slate-700 rounded-full relative shadow-inner flex items-center shrink-0">
                      <div className="w-4 h-4 bg-white rounded-full absolute left-1 shadow-sm"></div>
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
    fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
    console.log('Account Profile Tab upgraded');
} else {
    console.log('Markers not found');
}
