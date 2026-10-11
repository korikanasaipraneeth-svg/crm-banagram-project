const fs = require('fs');
let cp = fs.readFileSync('frontend/src/pages/dashboards/CustomerPortal.tsx', 'utf8');

// Replace the naive setTimeout with actual API call
const msaReplacement = `if (tasksCompleted.msa || processingTasks.msa) return;
                       setProcessingTasks(p => ({ ...p, msa: true }));
                       customerAccountApi.completeTask(customerId, 'task-msa')
                         .then(() => {
                             setTimeout(() => {
                                 setProcessingTasks(p => ({ ...p, msa: false }));
                                 setTasksCompleted(p => ({ ...p, msa: true }));
                             }, 2500); // keep the UI animation time
                         }).catch(err => {
                             console.error(err);
                             setProcessingTasks(p => ({ ...p, msa: false }));
                         });`;

const taxReplacement = `if (tasksCompleted.tax || processingTasks.tax) return;
                       setProcessingTasks(p => ({ ...p, tax: true }));
                       customerAccountApi.completeTask(customerId, 'task-tax')
                         .then(() => {
                             setTimeout(() => {
                                 setProcessingTasks(p => ({ ...p, tax: false }));
                                 setTasksCompleted(p => ({ ...p, tax: true }));
                             }, 3000); // keep the UI animation time
                         }).catch(err => {
                             console.error(err);
                             setProcessingTasks(p => ({ ...p, tax: false }));
                         });`;

// Original lines to search for
const msaSearch = `if (tasksCompleted.msa || processingTasks.msa) return;
                       setProcessingTasks(p => ({ ...p, msa: true }));
                       setTimeout(() => {
                           setProcessingTasks(p => ({ ...p, msa: false }));
                           setTasksCompleted(p => ({ ...p, msa: true }));
                       }, 2500);`;

const taxSearch = `if (tasksCompleted.tax || processingTasks.tax) return;
                       setProcessingTasks(p => ({ ...p, tax: true }));
                       setTimeout(() => {
                           setProcessingTasks(p => ({ ...p, tax: false }));
                           setTasksCompleted(p => ({ ...p, tax: true }));
                       }, 3000);`;

cp = cp.replace(msaSearch, msaReplacement);
cp = cp.replace(taxSearch, taxReplacement);

fs.writeFileSync('frontend/src/pages/dashboards/CustomerPortal.tsx', cp);
console.log('Integrated frontend with backend');
