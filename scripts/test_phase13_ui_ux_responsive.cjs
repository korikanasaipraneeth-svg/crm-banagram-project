/**
 * Phase 13 Automated Verification Suite:
 * UI/UX Component Consistency & Responsive Layout (ISS-26, ISS-27)
 *
 * Verifies:
 * 1. ISS-27: Responsive Table Overflow Wrappers & Min-Widths across all frontend tables
 * 2. ISS-26: Accessible Modal Dialog Component (ARIA, Escape, Focus Trap, Scroll Lock)
 * 3. ISS-26: Unified Loading Skeletons & Shimmer Animation
 * 4. ISS-26: Standardized Empty State Component
 * 5. ISS-26: Standardized Reusable DataTable Integration
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT_DIR = path.resolve(__dirname, '..');
const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend', 'src');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function runTest(name, fn) {
  totalTests++;
  try {
    fn();
    passedTests++;
    console.log(`  ✓ [PASS] ${name}`);
  } catch (err) {
    failedTests++;
    console.error(`  ✗ [FAIL] ${name}`);
    console.error(`    ${err.message}`);
  }
}

console.log('\n===============================================================');
console.log(' Phase 13: UI/UX Component Consistency & Responsive Layout (ISS-26, ISS-27)');
console.log('===============================================================\n');

// --------------------------------------------------------------------------
// SUITE 1: ISS-27 - Table Responsive Overflow Wrappers
// --------------------------------------------------------------------------
console.log('--- Suite 1: Responsive Table Wrappers & Min-Widths (ISS-27) ---');

const keyTableFiles = [
  'components/analytics/GenerateReportModal.tsx',
  'pages/department/DeptAttendancePage.tsx',
  'pages/department/DeptOrdersProductsPage.tsx',
  'pages/department/DeptPerformancePage.tsx',
  'pages/department/DeptSupportTicketsPage.tsx',
  'pages/department/DeptTasksPage.tsx',
  'pages/orgadmin/OrgFinanceBillingPage.tsx',
  'pages/orgadmin/OrgOrdersPurchasesPage.tsx',
  'pages/orgadmin/OrgProfitCommissionPage.tsx',
  'pages/orgadmin/OrgSupportTicketsPage.tsx',
  'pages/orgadmin/OrgTasksWorkflowPage.tsx',
  'pages/platform/ApplicationHealthPage.tsx',
];

for (const relPath of keyTableFiles) {
  runTest(`Verified table responsive wrapping in ${relPath}`, () => {
    const fullPath = path.join(FRONTEND_DIR, relPath);
    assert(fs.existsSync(fullPath), `File must exist: ${relPath}`);
    const content = fs.readFileSync(fullPath, 'utf8');

    // Must have <table
    assert(content.includes('<table'), `File must contain <table>: ${relPath}`);

    // Must have overflow-x-auto
    assert(content.includes('overflow-x-auto'), `File must contain overflow-x-auto wrapper: ${relPath}`);

    // Table or wrapper must enforce minimum width or container scroll constraint
    const hasMinWidth = /min-w-\[\d+px\]/.test(content) || content.includes('min-w-full') || content.includes('DataTable');
    assert(hasMinWidth, `Table in ${relPath} must specify minimum width to avoid column collapse on mobile`);
  });
}

// Global scan across all tables in frontend/src
runTest('All raw <table> elements in frontend/src have overflow-x-auto ancestor', () => {
  function getTsxFiles(dir) {
    let results = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory() && entry.name !== 'node_modules') {
        results = results.concat(getTsxFiles(full));
      } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.jsx'))) {
        results.push(full);
      }
    }
    return results;
  }

  const allFiles = getTsxFiles(FRONTEND_DIR);
  let totalTablesFound = 0;
  let unwrappedTables = [];

  for (const file of allFiles) {
    const text = fs.readFileSync(file, 'utf8');
    const lines = text.split('\n');

    for (let i = 0; i < lines.length; i++) {
      if (/<table(\s|>)/.test(lines[i])) {
        totalTablesFound++;
        // Check window of 15 lines before
        const start = Math.max(0, i - 15);
        const window = lines.slice(start, i + 1).join('\n');
        const isWrapped = window.includes('overflow-x-auto') || window.includes('overflow-auto');
        if (!isWrapped) {
          unwrappedTables.push(`${path.relative(ROOT_DIR, file)}:${i + 1}`);
        }
      }
    }
  }

  assert.strictEqual(
    unwrappedTables.length,
    0,
    `Found ${unwrappedTables.length} unwrapped tables:\n${unwrappedTables.join('\n')}`
  );
  assert(totalTablesFound >= 60, `Expected at least 60 tables found across codebase, found ${totalTablesFound}`);
});

// --------------------------------------------------------------------------
// SUITE 2: ISS-26 - Accessible Modal Dialog Component
// --------------------------------------------------------------------------
console.log('\n--- Suite 2: Accessible Modal Dialog Component (ISS-26) ---');

const modalPath = path.join(FRONTEND_DIR, 'components', 'common', 'Modal.tsx');

runTest('Modal component file exists in frontend/src/components/common/Modal.tsx', () => {
  assert(fs.existsSync(modalPath), 'Modal.tsx must exist');
});

runTest('Modal component implements WAI-ARIA role="dialog" and aria-modal="true"', () => {
  const content = fs.readFileSync(modalPath, 'utf8');
  assert(content.includes('role={role}') || content.includes('role="dialog"'), 'Must specify ARIA dialog role');
  assert(content.includes('aria-modal="true"'), 'Must specify aria-modal="true"');
  assert(content.includes('aria-labelledby'), 'Must link title via aria-labelledby');
  assert(content.includes('aria-describedby'), 'Must link description via aria-describedby');
});

runTest('Modal component handles Escape key press to dismiss', () => {
  const content = fs.readFileSync(modalPath, 'utf8');
  assert(content.includes("event.key === 'Escape'"), 'Must handle Escape key');
  assert(content.includes('onClose()'), 'Must invoke onClose upon Escape key');
});

runTest('Modal component implements keyboard focus trap with Tab cycling', () => {
  const content = fs.readFileSync(modalPath, 'utf8');
  assert(content.includes("event.key === 'Tab'"), 'Must handle Tab key for focus trap');
  assert(content.includes('event.shiftKey'), 'Must handle Shift+Tab backward focus cycle');
  assert(content.includes('lastElement.focus()'), 'Must wrap focus to last element on Shift+Tab from first');
  assert(content.includes('firstElement.focus()'), 'Must wrap focus to first element on Tab from last');
});

runTest('Modal component locks body scroll on mount and restores on unmount', () => {
  const content = fs.readFileSync(modalPath, 'utf8');
  assert(content.includes("document.body.style.overflow = 'hidden'"), 'Must lock document.body scroll');
  assert(content.includes('document.body.style.overflow = originalOverflow'), 'Must restore document.body scroll upon unmount');
});

runTest('Modal component supports standardized responsive size variants', () => {
  const content = fs.readFileSync(modalPath, 'utf8');
  const sizes = ['sm', 'md', 'lg', 'xl', '2xl', 'full'];
  for (const size of sizes) {
    assert(content.includes(`'${size}'`) || content.includes(`${size}:`), `Must support size variant ${size}`);
  }
});

runTest('Modal component exports from common/index.ts barrel', () => {
  const indexPath = path.join(FRONTEND_DIR, 'components', 'common', 'index.ts');
  assert(fs.existsSync(indexPath), 'common/index.ts must exist');
  const content = fs.readFileSync(indexPath, 'utf8');
  assert(content.includes("export * from './Modal'"), 'Must export Modal from barrel');
});

// --------------------------------------------------------------------------
// SUITE 3: ISS-26 - Loading Skeletons & Empty State Consistency
// --------------------------------------------------------------------------
console.log('\n--- Suite 3: Loading Skeletons & Empty State Consistency (ISS-26) ---');

const skeletonPath = path.join(FRONTEND_DIR, 'components', 'common', 'Skeleton.tsx');
const emptyStatePath = path.join(FRONTEND_DIR, 'components', 'common', 'EmptyState.tsx');
const dataTablePath = path.join(FRONTEND_DIR, 'components', 'common', 'DataTable.tsx');

runTest('Skeleton component provides TableSkeleton with shimmer animation', () => {
  assert(fs.existsSync(skeletonPath), 'Skeleton.tsx must exist');
  const content = fs.readFileSync(skeletonPath, 'utf8');
  assert(content.includes('export const TableSkeleton'), 'Must export TableSkeleton');
  assert(content.includes('animate-pulse'), 'Must implement animate-pulse shimmer');
  assert(content.includes('dark:bg-surface-dark'), 'Must support dark mode surface styles');
});

runTest('EmptyState component provides action buttons, icon, title and description', () => {
  assert(fs.existsSync(emptyStatePath), 'EmptyState.tsx must exist');
  const content = fs.readFileSync(emptyStatePath, 'utf8');
  assert(content.includes('export const EmptyState'), 'Must export EmptyState');
  assert(content.includes('actionLabel'), 'Must support actionLabel');
  assert(content.includes('onAction'), 'Must support onAction callback');
  assert(content.includes('compact'), 'Must support compact layout variant');
});

runTest('DataTable component integrates TableSkeleton, EmptyState, and overflow wrapper', () => {
  assert(fs.existsSync(dataTablePath), 'DataTable.tsx must exist');
  const content = fs.readFileSync(dataTablePath, 'utf8');
  assert(content.includes('<TableSkeleton'), 'DataTable must render TableSkeleton during isLoading');
  assert(content.includes('<EmptyState'), 'DataTable must render EmptyState when data is empty');
  assert(content.includes('overflow-x-auto'), 'DataTable must wrap table in overflow-x-auto container');
});

// --------------------------------------------------------------------------
// SUMMARY
// --------------------------------------------------------------------------
console.log('\n===============================================================');
console.log(` Phase 13 Test Results: ${passedTests} / ${totalTests} passed (${failedTests} failed)`);
console.log('===============================================================\n');

if (failedTests > 0) {
  process.exit(1);
} else {
  console.log('>>> ALL PHASE 13 UI/UX AND RESPONSIVE LAYOUT VERIFICATIONS PASSED! <<<\n');
  process.exit(0);
}
