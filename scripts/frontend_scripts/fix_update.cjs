const fs = require('fs');

let rtp = fs.readFileSync('src/pages/regional/RegionalTargetsPlanningPage.tsx', 'utf8');

const updateSearch = `const handleUpdateTarget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTarget) return;
    const pct = editingTarget.targetAmount > 0 ? (editingTarget.achievedAmount / editingTarget.targetAmount) * 100 : 0;
    let newStatus = editingTarget.status;
    if (pct >= 100) newStatus = 'EXCEEDED';
    else if (pct >= 85) newStatus = 'ON_TRACK';
    else newStatus = 'BEHIND';

    setTargets(prev => prev.map(t => t.id === editingTarget.id ? { ...editingTarget, status: newStatus as any } : t));
    showToast(\`Updated progress for \${editingTarget.entityName}\`);
    setEditingTarget(null);
  };`;

const updateReplace = `const handleUpdateTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTarget) return;
    try {
      const pct = editingTarget.targetAmount > 0 ? (editingTarget.achievedAmount / editingTarget.targetAmount) * 100 : 0;
      let newStatus = editingTarget.status;
      if (pct >= 100) newStatus = 'EXCEEDED';
      else if (pct >= 85) newStatus = 'ON_TRACK';
      else newStatus = 'BEHIND';

      const payload = {
        targetAmount: editingTarget.targetAmount,
        achievedAmount: editingTarget.achievedAmount,
        status: newStatus as any
      };

      await regionalApi.updateTarget(editingTarget.id, payload, regionName, tenantId);

      setTargets(prev => prev.map(t => t.id === editingTarget.id ? { ...editingTarget, status: newStatus as any } : t));
      showToast(\`Updated progress for \${editingTarget.entityName} and saved successfully!\`);
      setEditingTarget(null);
      loadTargets(); // ensure full sync
    } catch (err: any) {
      alert(err.message || 'Failed to update target');
    }
  };`;

// Because of indentation, the exact search might fail. Let's do a regex or substring replacement
if (rtp.includes('const handleUpdateTarget = (e: React.FormEvent) => {')) {
    // We'll replace the block dynamically
    const startIndex = rtp.indexOf('const handleUpdateTarget = (e: React.FormEvent) => {');
    const endIndex = rtp.indexOf('const handleExportExcel = () => {');
    if (startIndex !== -1 && endIndex !== -1) {
       rtp = rtp.substring(0, startIndex) + updateReplace + "\n\n  " + rtp.substring(endIndex);
       fs.writeFileSync('src/pages/regional/RegionalTargetsPlanningPage.tsx', rtp);
       console.log('Fixed handleUpdateTarget');
    } else {
       console.log('Could not find start or end index for handleUpdateTarget block');
    }
} else {
    console.log('Could not find handleUpdateTarget');
}
