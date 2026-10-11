const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

// 1. Add imports if missing
if (!cp.includes('Activity,')) {
    cp = cp.replace("import {\n", "import {\n  Activity, Download, CheckSquare,\n");
}

// 2. Add State for tasks
if (!cp.includes('setTasksCompleted')) {
    cp = cp.replace("const [sessionsRevoked, setSessionsRevoked] = useState(false);", "const [sessionsRevoked, setSessionsRevoked] = useState(false);\n  const [tasksCompleted, setTasksCompleted] = useState({ msa: false, tax: false });");
}

// 3. Replace the Activities Block
const actStart = "{/* ACTIVITIES & TASKS TAB */}";
const actEnd = "    </div>\n  );\n};\n"; // We can replace from actStart to the first occurrence of EDIT PROFILE MODAL

const startIndex = cp.indexOf(actStart);
let endIndex = cp.indexOf("{/* EDIT PROFILE MODAL */}");

if (endIndex === -1) {
    // If not found, find the end of the component
    endIndex = cp.lastIndexOf("    </div>");
}

if (startIndex !== -1 && endIndex !== -1) {
    const newActivitiesTab = `
      {/* ACTIVITIES & TASKS TAB */}
      {activeTab === 'activities' && (
        <div className="space-y-8 animate-in fade-in duration-700 pb-20">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
              <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 tracking-tight flex items-center gap-3">
                <Clock className="w-10 h-10 text-brand-blue" />
                Activities & Tasks
              </h2>
              <p className="text-slate-500 text-lg font-medium mt-3">Monitor your account audit trail and complete pending action items.</p>
            </div>
            
            <div className="flex items-center gap-4 bg-white dark:bg-slate-900/80 backdrop-blur-sm px-6 py-4 rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm">
               <div className="text-right">
                  <div className="text-2xl font-black text-slate-900 dark:text-white">{(tasksCompleted.msa ? 0 : 1) + (tasksCompleted.tax ? 0 : 1)}</div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Pending Tasks</div>
               </div>
               <div className="w-px h-10 bg-slate-200 dark:bg-slate-700 mx-2"></div>
               <div className="text-right">
                  <div className="text-2xl font-black text-emerald-500">{(tasksCompleted.msa && tasksCompleted.tax) ? '100%' : '85%'}</div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Profile Health</div>
               </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 mt-4">
            
            {/* LEFT COLUMN: Extended Activity Timeline */}
            <div className="xl:col-span-2 space-y-6">
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm p-8">
                <div className="flex items-center justify-between mb-8 pb-6 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Activity className="w-6 h-6 text-brand-blue" />
                    Security & Audit Trail
                  </h3>
                  <Button variant="outline" size="sm" icon={<Download className="w-4 h-4" />}>Export Log</Button>
                </div>

                <div className="relative border-l-2 border-slate-100 dark:border-slate-800 ml-4 space-y-10 py-2">
                  
                  {/* Event 1 */}
                  <div className="relative pl-10 group">
                    <div className="absolute -left-[17px] top-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 border-4 border-white dark:border-slate-900 flex items-center justify-center text-blue-600 transition-transform group-hover:scale-110">
                      <Lock className="w-3.5 h-3.5" />
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 hover:shadow-md transition-all">
                      <div className="flex justify-between items-start mb-2">
                        <div className="font-bold text-slate-900 dark:text-white text-lg">Logged into Enterprise Portal</div>
                        <Badge variant="info" size="sm">Current Session</Badge>
                      </div>
                      <div className="text-sm font-medium text-slate-500 flex items-center gap-4">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> Just now</span>
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3"/> San Francisco, CA (192.168.1.1)</span>
                      </div>
                    </div>
                  </div>

                  {/* Event 2 */}
                  <div className="relative pl-10 group">
                    <div className="absolute -left-[17px] top-0 w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 border-4 border-white dark:border-slate-900 flex items-center justify-center text-purple-600 transition-transform group-hover:scale-110">
                      <CreditCard className="w-3.5 h-3.5" />
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 hover:shadow-md transition-all">
                      <div className="font-bold text-slate-900 dark:text-white text-lg mb-2">Billing Profile Updated</div>
                      <div className="text-sm font-medium text-slate-500 flex items-center gap-4">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> 2 hours ago</span>
                        <span>Added new corporate credit card ending in **4567</span>
                      </div>
                    </div>
                  </div>

                  {/* Event 3 */}
                  <div className="relative pl-10 group">
                    <div className="absolute -left-[17px] top-0 w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 border-4 border-white dark:border-slate-900 flex items-center justify-center text-emerald-600 transition-transform group-hover:scale-110">
                      <Handshake className="w-3.5 h-3.5" />
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 hover:shadow-md transition-all">
                      <div className="font-bold text-slate-900 dark:text-white text-lg mb-2">Enterprise Negotiation Initiated</div>
                      <div className="text-sm font-medium text-slate-500 flex items-center gap-4">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> Yesterday, 14:30 PM</span>
                        <span>Deal ID: #DL-99482 created for Data Cloud Platform</span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Event 4 */}
                  <div className="relative pl-10 group opacity-70">
                    <div className="absolute -left-[17px] top-0 w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 border-4 border-white dark:border-slate-900 flex items-center justify-center text-slate-500 transition-transform group-hover:scale-110">
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-700 dark:text-slate-300 text-lg mb-1">System Security Sync Complete</div>
                      <div className="text-sm font-medium text-slate-500 flex items-center gap-4">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> Oct 1, 2026</span>
                        <span>Automated compliance check passed</span>
                      </div>
                    </div>
                  </div>

                </div>
                
                <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 text-center">
                   <button className="text-sm font-bold text-brand-blue hover:underline">Load Older Activity</button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Actionable Tasks */}
            <div className="xl:col-span-1 space-y-6">
               <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm p-8 sticky top-8">
                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <CheckSquare className="w-6 h-6 text-brand-gold" />
                  Action Required
                </h3>
                
                <div className="space-y-4">
                   {/* Task 1 */}
                   <label onClick={() => setTasksCompleted(p => ({...p, msa: !p.msa}))} className={\`flex items-start gap-4 p-5 rounded-2xl border cursor-pointer transition-all \${tasksCompleted.msa ? 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800/50 opacity-60' : 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800/50 hover:bg-amber-100 dark:hover:bg-amber-900/20'}\`}>
                      <div className="mt-1 shrink-0">
                         <div className={\`w-6 h-6 rounded flex items-center justify-center \${tasksCompleted.msa ? 'bg-emerald-500 text-white' : 'border-2 border-amber-400 bg-white dark:bg-slate-900'}\`}>
                            {tasksCompleted.msa && <CheckCircle2 className="w-4 h-4" />}
                         </div>
                      </div>
                      <div>
                         <div className={\`font-bold text-base \${tasksCompleted.msa ? 'text-slate-500 line-through' : 'text-slate-900 dark:text-white'}\`}>Sign MSA Agreement</div>
                         <p className={\`text-xs font-medium mt-1 \${tasksCompleted.msa ? 'text-slate-400' : 'text-amber-700 dark:text-amber-500'}\`}>Master Services Agreement pending signature for active negotiations.</p>
                         {!tasksCompleted.msa && <Button variant="outline" size="sm" className="mt-3 text-xs w-full">Review Document</Button>}
                      </div>
                   </label>

                   {/* Task 2 */}
                   <label onClick={() => setTasksCompleted(p => ({...p, tax: !p.tax}))} className={\`flex items-start gap-4 p-5 rounded-2xl border cursor-pointer transition-all \${tasksCompleted.tax ? 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800/50 opacity-60' : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-brand-blue'}\`}>
                      <div className="mt-1 shrink-0">
                         <div className={\`w-6 h-6 rounded flex items-center justify-center \${tasksCompleted.tax ? 'bg-emerald-500 text-white' : 'border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'}\`}>
                            {tasksCompleted.tax && <CheckCircle2 className="w-4 h-4" />}
                         </div>
                      </div>
                      <div>
                         <div className={\`font-bold text-base \${tasksCompleted.tax ? 'text-slate-500 line-through' : 'text-slate-900 dark:text-white'}\`}>Upload Tax Exemption</div>
                         <p className={\`text-xs font-medium mt-1 \${tasksCompleted.tax ? 'text-slate-400' : 'text-slate-500'}\`}>Optional: Provide 501(c)(3) or state tax exemption certificate.</p>
                      </div>
                   </label>
                   
                   {/* Completed Task */}
                   <div className="flex items-start gap-4 p-5 opacity-60">
                      <div className="mt-1 shrink-0">
                         <div className="w-6 h-6 rounded bg-emerald-500 flex items-center justify-center text-white">
                            <CheckCircle2 className="w-4 h-4" />
                         </div>
                      </div>
                      <div>
                         <div className="font-bold text-slate-500 line-through text-base">Verify Email Address</div>
                         <p className="text-xs font-medium text-slate-400 mt-1">Completed on Oct 1, 2026</p>
                      </div>
                   </div>
                </div>
               </div>
            </div>

          </div>
        </div>
      )}
`;

    cp = cp.substring(0, startIndex) + newActivitiesTab + "\n" + cp.substring(endIndex);
    fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
    console.log('Activities Tab Upgraded');
} else {
    console.log('Could not find markers');
}
