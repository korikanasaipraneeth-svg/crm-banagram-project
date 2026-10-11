const fs = require('fs');
const file = 'src/pages/auth/ProfilePage.tsx';
let content = fs.readFileSync(file, 'utf8');

if (!content.includes('const [email, setEmail] = useState')) {
  content = content.replace(
    /const \[lastName, setLastName\] = useState\([^)]+\);/,
    "const [lastName, setLastName] = useState(currentUser?.lastName || currentUser?.name?.split(' ').slice(1).join(' ') || '');\n  const [email, setEmail] = useState(currentUser?.email || '');"
  );
}

// Update handleSave to include email
content = content.replace(
  /const res = await updateProfile\(\{ firstName, lastName, profilePicture \}\);/,
  "const res = await updateProfile({ firstName, lastName, email, profilePicture });"
);

// Update email input JSX
const oldEmailJsx = `<div className="w-full px-4 py-3 bg-slate-100 dark:bg-surface-dark-elevated border border-slate-200 dark:border-border-dark rounded-xl text-slate-500 dark:text-slate-400 font-medium cursor-not-allowed flex items-center justify-between">
                    <span className="truncate flex items-center gap-2">
                      <Mail className="w-4 h-4 opacity-50" />
                      {currentUser.email}
                    </span>
                    <span className="text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 rounded-md font-extrabold uppercase tracking-widest">Locked</span>
                  </div>`;

const newEmailJsx = `{isEditing ? (
                    <div className="relative">
                      <Mail className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input 
                        type="email" 
                        value={email} 
                        onChange={e => setEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue/50 focus:border-brand-blue text-slate-900 dark:text-white font-medium transition-all"
                        placeholder="Enter email address"
                      />
                    </div>
                  ) : (
                    <div className="w-full px-4 py-3 bg-slate-100 dark:bg-surface-dark-elevated border border-slate-200 dark:border-border-dark rounded-xl text-slate-500 dark:text-slate-400 font-medium cursor-not-allowed flex items-center justify-between">
                      <span className="truncate flex items-center gap-2">
                        <Mail className="w-4 h-4 opacity-50" />
                        {currentUser.email}
                      </span>
                      <span className="text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 rounded-md font-extrabold uppercase tracking-widest">Locked</span>
                    </div>
                  )}`;

content = content.replace(oldEmailJsx, newEmailJsx);

fs.writeFileSync(file, content);
console.log('Updated ProfilePage to allow email editing');
