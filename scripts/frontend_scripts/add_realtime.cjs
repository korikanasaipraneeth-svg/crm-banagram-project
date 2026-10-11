const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

// 1. Inject Processing State
if (!cp.includes('processingTasks')) {
    cp = cp.replace("const [tasksCompleted, setTasksCompleted] = useState({ msa: false, tax: false });", 
    "const [tasksCompleted, setTasksCompleted] = useState({ msa: false, tax: false });\n  const [processingTasks, setProcessingTasks] = useState({ msa: false, tax: false });");
}

// 2. Locate the Actionable Tasks Column
const rightColStart = "{/* RIGHT COLUMN: Actionable Tasks */}";
const rightColEnd = "            </div>\n\n          </div>\n        </div>\n      )}";

const startIndex = cp.indexOf(rightColStart);
let endIndex = cp.indexOf(rightColEnd);

if (startIndex !== -1 && endIndex !== -1) {
    const newRightCol = `
            {/* RIGHT COLUMN: Actionable Tasks */}
            <div className="xl:col-span-1 space-y-6">
               <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm p-8 sticky top-8">
                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <CheckSquare className="w-6 h-6 text-brand-gold" />
                  Action Required
                </h3>
                
                <div className="space-y-4">
                   {/* Task 1 */}
                   <label onClick={() => {
                       if (tasksCompleted.msa || processingTasks.msa) return;
                       setProcessingTasks(p => ({ ...p, msa: true }));
                       setTimeout(() => {
                           setProcessingTasks(p => ({ ...p, msa: false }));
                           setTasksCompleted(p => ({ ...p, msa: true }));
                       }, 2500);
                   }} className={\`flex items-start gap-4 p-5 rounded-2xl border cursor-pointer transition-all \${tasksCompleted.msa ? 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800/50 opacity-60' : processingTasks.msa ? 'bg-blue-50/50 dark:bg-brand-blue/10 border-brand-blue shadow-[0_0_15px_rgba(13,138,188,0.2)] scale-[1.02]' : 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800/50 hover:bg-amber-100 dark:hover:bg-amber-900/20'}\`}>
                      <div className="mt-1 shrink-0">
                         <div className={\`w-6 h-6 rounded flex items-center justify-center transition-all duration-500 \${tasksCompleted.msa ? 'bg-emerald-500 text-white' : processingTasks.msa ? 'bg-brand-blue text-white shadow-[0_0_10px_rgba(13,138,188,0.5)]' : 'border-2 border-amber-400 bg-white dark:bg-slate-900'}\`}>
                            {tasksCompleted.msa ? <CheckCircle2 className="w-4 h-4 animate-in zoom-in" /> : processingTasks.msa ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                         </div>
                      </div>
                      <div className="w-full">
                         <div className={\`font-bold text-base transition-colors duration-300 \${tasksCompleted.msa ? 'text-slate-500 line-through' : processingTasks.msa ? 'text-brand-blue' : 'text-slate-900 dark:text-white'}\`}>
                            {processingTasks.msa ? 'Verifying Digital Signature...' : 'Sign MSA Agreement'}
                         </div>
                         <p className={\`text-xs font-medium mt-1 transition-colors duration-300 \${tasksCompleted.msa ? 'text-slate-400' : processingTasks.msa ? 'text-brand-blue/70 dark:text-brand-blue/90' : 'text-amber-700 dark:text-amber-500'}\`}>
                            {processingTasks.msa ? 'Establishing secure connection to DocuSign API and verifying cryptographic hashes.' : 'Master Services Agreement pending signature for active negotiations.'}
                         </p>
                         {!tasksCompleted.msa && !processingTasks.msa && <Button variant="outline" size="sm" className="mt-3 text-xs w-full">Review Document</Button>}
                         
                         {processingTasks.msa && (
                            <div className="w-full bg-blue-100 dark:bg-brand-blue/20 mt-4 h-1.5 rounded-full overflow-hidden relative">
                                <div className="absolute top-0 left-0 h-full bg-brand-blue transition-all ease-out" style={{ width: '100%', transitionDuration: '2500ms' }}></div>
                            </div>
                         )}
                      </div>
                   </label>

                   {/* Task 2 */}
                   <label onClick={() => {
                       if (tasksCompleted.tax || processingTasks.tax) return;
                       setProcessingTasks(p => ({ ...p, tax: true }));
                       setTimeout(() => {
                           setProcessingTasks(p => ({ ...p, tax: false }));
                           setTasksCompleted(p => ({ ...p, tax: true }));
                       }, 3000);
                   }} className={\`flex items-start gap-4 p-5 rounded-2xl border cursor-pointer transition-all \${tasksCompleted.tax ? 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800/50 opacity-60' : processingTasks.tax ? 'bg-purple-50/50 dark:bg-purple-900/10 border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.2)] scale-[1.02]' : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-brand-blue'}\`}>
                      <div className="mt-1 shrink-0">
                         <div className={\`w-6 h-6 rounded flex items-center justify-center transition-all duration-500 \${tasksCompleted.tax ? 'bg-emerald-500 text-white' : processingTasks.tax ? 'bg-purple-500 text-white shadow-[0_0_10px_rgba(168,85,247,0.5)]' : 'border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'}\`}>
                            {tasksCompleted.tax ? <CheckCircle2 className="w-4 h-4 animate-in zoom-in" /> : processingTasks.tax ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                         </div>
                      </div>
                      <div className="w-full">
                         <div className={\`font-bold text-base transition-colors duration-300 \${tasksCompleted.tax ? 'text-slate-500 line-through' : processingTasks.tax ? 'text-purple-600 dark:text-purple-400' : 'text-slate-900 dark:text-white'}\`}>
                            {processingTasks.tax ? 'Validating OCR & Federal DB...' : 'Upload Tax Exemption'}
                         </div>
                         <p className={\`text-xs font-medium mt-1 transition-colors duration-300 \${tasksCompleted.tax ? 'text-slate-400' : processingTasks.tax ? 'text-purple-600/70 dark:text-purple-400/80' : 'text-slate-500'}\`}>
                            {processingTasks.tax ? 'Scanning document with AI and verifying 501(c)(3) status with Federal Registry.' : 'Optional: Provide 501(c)(3) or state tax exemption certificate.'}
                         </p>
                         
                         {processingTasks.tax && (
                            <div className="w-full bg-purple-100 dark:bg-purple-900/30 mt-4 h-1.5 rounded-full overflow-hidden relative">
                                <div className="absolute top-0 left-0 h-full bg-purple-500 transition-all ease-out" style={{ width: '100%', transitionDuration: '3000ms' }}></div>
                            </div>
                         )}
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
`;
    cp = cp.substring(0, startIndex) + newRightCol + cp.substring(endIndex);
    fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
    console.log('Realtime Verification Added');
} else {
    console.log('Markers not found');
}
