const fs = require('fs');

function updateAssignmentPage() {
  const path = 'frontend/src/pages/team/TeamWorkAssignmentPage.tsx';
  let content = fs.readFileSync(path, 'utf8');

  content = content.replace(
    /<Button\s*variant="primary"\s*size="sm"\s*onClick=\{handleRebalance\}/,
    `<Button variant="secondary" size="sm" onClick={() => alert('Assign Work action triggered')} icon={<Briefcase className="w-3.5 h-3.5" />}>\n            Assign Work\n          </Button>\n          <Button\n            variant="primary"\n            size="sm"\n            onClick={handleRebalance}`
  );

  content = content.replace(
    /\{rep\.name\}/g,
    "{rep.name || 'Unknown Rep'}"
  ).replace(
    /\{rep\.role\}/g,
    "{rep.role || 'No Role'}"
  );

  content = content.replace(
    /className="p-6 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm space-y-4"/g,
    'className="p-6 rounded-2xl bg-gradient-to-br from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark/80 border border-slate-200 dark:border-border-dark shadow-lg space-y-4 hover:shadow-xl transition-all"'
  );

  content = content.replace(
    /className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm flex items-center justify-between"/g,
    'className="p-5 rounded-2xl bg-gradient-to-r from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark/90 border border-slate-200 dark:border-border-dark shadow-md hover:shadow-lg transition-all flex items-center justify-between"'
  );

  fs.writeFileSync(path, content, 'utf8');
}

function updateTasksPage() {
  const path = 'frontend/src/pages/team/TeamTasksPage.tsx';
  let content = fs.readFileSync(path, 'utf8');

  content = content.replace(
    /<Button\s*variant="outline"\s*size="sm"\s*onClick=\{fetchTasks\}\s*icon=\{<RefreshCw className="w-3\.5 h-3\.5" \/>\}\s*>\s*Refresh\s*<\/Button>/,
    `<Button variant="secondary" size="sm" onClick={() => alert('Filter tasks action triggered')} icon={<Filter className="w-3.5 h-3.5" />}>\n            Filter Options\n          </Button>\n          <Button variant="outline" size="sm" onClick={fetchTasks} icon={<RefreshCw className="w-3.5 h-3.5" />}>\n            Refresh\n          </Button>`
  );

  content = content.replace(
    /\{task\.title\}/g,
    "{task.title || 'Untitled Task'}"
  ).replace(
    /\{task\.description\}/g,
    "{task.description || 'No description provided.'}"
  );

  content = content.replace(
    /className=\{\`p-5 rounded-2xl border bg-white dark:bg-surface-dark shadow-sm transition-all flex flex-col justify-between/g,
    'className={`p-5 rounded-2xl border bg-gradient-to-br from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark/80 shadow-md hover:shadow-lg transition-all flex flex-col justify-between relative overflow-hidden'
  );

  content = content.replace(
    /\{\/\* Subtask Checklist \*\/\}/,
    `{/* Timeline/Progress Bar */}\n                <div className="mt-4 mb-2">\n                  <div className="flex justify-between text-[10px] text-slate-500 mb-1">\n                    <span>Progress</span>\n                    <span>{task.status === 'Completed' ? '100%' : task.status === 'In Progress' ? '50%' : '0%'}</span>\n                  </div>\n                  <div className="w-full bg-slate-100 dark:bg-surface-dark-elevated rounded-full h-1.5">\n                    <div className={\`h-full rounded-full transition-all \${task.status === 'Completed' ? 'bg-emerald-500 w-full' : task.status === 'In Progress' ? 'bg-brand-blue w-1/2' : 'bg-slate-300 w-0'}\`} />\n                  </div>\n                </div>\n                {/* Subtask Checklist */}`
  );

  fs.writeFileSync(path, content, 'utf8');
}

function updateOverviewPage() {
  const path = 'frontend/src/pages/team/TeamOverviewPage.tsx';
  let content = fs.readFileSync(path, 'utf8');

  content = content.replace(
    /\{member\.name\}/g,
    "{member.name || 'Unknown Member'}"
  ).replace(
    /\{member\.role\}/g,
    "{member.role || 'Team Member'}"
  );

  content = content.replace(
    /<Button\s*variant="outline"\s*size="sm"\s*onClick=\{\(\) => setIsRebalanceModalOpen\(true\)\}\s*icon=\{<Scale className="w-3\.5 h-3\.5 text-brand-blue" \/>\}\s*>\s*Rebalance Squad Load\s*<\/Button>/,
    `<Button variant="secondary" size="sm" onClick={() => alert('New Task action triggered')} icon={<Plus className="w-3.5 h-3.5 text-brand-blue" />}>\n                New Task\n              </Button>\n              <Button\n                variant="outline"\n                size="sm"\n                onClick={() => setIsRebalanceModalOpen(true)}\n                icon={<Scale className="w-3.5 h-3.5 text-brand-blue" />}\n              >\n                Rebalance Squad Load\n              </Button>`
  );

  fs.writeFileSync(path, content, 'utf8');
}

try {
  updateAssignmentPage();
  updateTasksPage();
  updateOverviewPage();
  console.log('Successfully updated all pages');
} catch (err) {
  console.error(err);
}
