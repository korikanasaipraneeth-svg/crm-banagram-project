const fs = require('fs');
const file = 'src/pages/dashboards/CustomerPortal.tsx';
let content = fs.readFileSync(file, 'utf8');

// Undo the early returns if they were applied
if (content.includes("if (activeTab === 'products') {")) {
  console.log("Already applied, reverting not implemented here, but we can fix the approach");
}

// Let's rewrite the script to insert inside the main div.
// First, find the main div start.
const mainDivStart = '  return (\n    <div className="space-y-6 text-left pb-16">';

let newContent = content;

if (!newContent.includes('useSearchParams')) {
  newContent = newContent.replace(/import React, \{ useState, useEffect \} from 'react';/, "import React, { useState, useEffect } from 'react';\nimport { useSearchParams } from 'react-router-dom';");
}

const activeTabLogic = `  const { currentUser, tenantId, isPlatformAdmin } = useAuth();
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';
`;

newContent = newContent.replace(/  const \{ currentUser, tenantId, isPlatformAdmin \} = useAuth\(\);/, activeTabLogic);

// Now, wrap the dashboard content.
const startDashboardComment = '      {/* Customer Header Banner */}';
const endDashboardComment = '      {/* New Support Ticket Modal */}';

const dashboardContentStart = newContent.indexOf(startDashboardComment);
const dashboardContentEnd = newContent.indexOf(endDashboardComment);

if (dashboardContentStart !== -1 && dashboardContentEnd !== -1) {
  const originalDashboard = newContent.substring(dashboardContentStart, dashboardContentEnd);
  
  const wrappedDashboard = `      {activeTab === 'overview' && (
        <div className="space-y-6">
${originalDashboard}
        </div>
      )}

      {activeTab === 'products' && (
        <div className="p-6 bg-white dark:bg-card-dark rounded-3xl border border-slate-200 dark:border-border-dark min-h-[60vh]">
          <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white flex items-center gap-2">
            <Boxes className="w-5 h-5 text-brand-blue" />
            My Products & Subscriptions
          </h2>
          <div className="space-y-4">
            {orders.map(o => (
              <div key={o.id} className="p-4 border border-slate-200 dark:border-border-dark rounded-xl flex justify-between items-center bg-slate-50 dark:bg-surface-dark-subtle">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{o.productName}</div>
                  <div className="text-xs text-slate-500">Qty: {o.quantity}</div>
                </div>
                <Badge variant="success" size="sm">{o.orderStatus}</Badge>
              </div>
            ))}
            {orders.length === 0 && <p className="text-slate-500 text-sm">No active products or subscriptions found.</p>}
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="p-6 bg-white dark:bg-card-dark rounded-3xl border border-slate-200 dark:border-border-dark min-h-[60vh]">
          <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-brand-blue" />
            Orders & Invoices
          </h2>
          <div className="overflow-x-auto border border-slate-200 dark:border-border-dark rounded-xl">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-border-dark">
                <tr>
                  <th className="p-4 font-semibold text-slate-700 dark:text-slate-300">Item</th>
                  <th className="p-4 font-semibold text-slate-700 dark:text-slate-300">Date</th>
                  <th className="p-4 font-semibold text-slate-700 dark:text-slate-300">Amount</th>
                  <th className="p-4 font-semibold text-slate-700 dark:text-slate-300">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-border-dark bg-white dark:bg-card-dark">
                {orders.map(o => (
                  <tr key={o.id}>
                    <td className="p-4 text-slate-900 dark:text-white font-medium">{o.productName}</td>
                    <td className="p-4 text-slate-600 dark:text-slate-400">{new Date(o.createdAt).toLocaleDateString()}</td>
                    <td className="p-4 text-slate-900 dark:text-white font-bold">\${o.finalAmount.toLocaleString()}</td>
                    <td className="p-4"><Badge variant={o.paymentStatus === 'PAID' ? 'success' : 'warning'} size="sm">{o.paymentStatus}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {orders.length === 0 && <p className="p-6 text-slate-500 text-sm text-center">No orders found.</p>}
          </div>
        </div>
      )}

      {activeTab === 'tickets' && (
        <div className="p-6 bg-white dark:bg-card-dark rounded-3xl border border-slate-200 dark:border-border-dark min-h-[60vh]">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <LifeBuoy className="w-5 h-5 text-brand-blue" />
              Support Center
            </h2>
            <Button variant="primary" size="sm" onClick={() => setNewTicketModal(true)}>
              + New Ticket
            </Button>
          </div>
          <div className="space-y-4">
            {tickets.map(t => (
              <div key={t.id} className="p-4 border border-slate-200 dark:border-border-dark rounded-xl flex justify-between items-center bg-slate-50 dark:bg-surface-dark-subtle">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    {t.ticketNumber}
                    <Badge variant={t.priority === 'HIGH' || t.priority === 'URGENT' ? 'danger' : 'info'} size="sm">{t.priority}</Badge>
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-300 mt-1">{t.issue}</div>
                  {t.aiSuggestedSolution && (
                    <div className="mt-2 text-xs bg-brand-blue/10 text-brand-blue dark:text-cyan-400 p-2 rounded-md">
                      <strong>AI Resolution:</strong> {t.aiSuggestedSolution}
                    </div>
                  )}
                </div>
                <Badge variant={t.status === 'RESOLVED' ? 'success' : 'warning'} size="sm">{t.status}</Badge>
              </div>
            ))}
            {tickets.length === 0 && <p className="text-slate-500 text-sm">No support tickets found.</p>}
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="p-6 bg-white dark:bg-card-dark rounded-3xl border border-slate-200 dark:border-border-dark min-h-[60vh] max-w-2xl mx-auto mt-8">
          <h2 className="text-xl font-bold mb-6 text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-brand-blue" />
            Account Profile Details
          </h2>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4 border-b border-slate-200 dark:border-border-dark pb-4">
              <div className="text-slate-500 font-semibold">Company Name</div>
              <div className="col-span-2 text-slate-900 dark:text-white font-bold">{customer?.company || customer?.name}</div>
            </div>
            <div className="grid grid-cols-3 gap-4 border-b border-slate-200 dark:border-border-dark pb-4">
              <div className="text-slate-500 font-semibold">Account ID</div>
              <div className="col-span-2 text-slate-900 dark:text-white">{customer?.id || customerId}</div>
            </div>
            <div className="grid grid-cols-3 gap-4 border-b border-slate-200 dark:border-border-dark pb-4">
              <div className="text-slate-500 font-semibold">Tax ID / GST</div>
              <div className="col-span-2 text-slate-900 dark:text-white">{customer?.gstTaxId || 'N/A'}</div>
            </div>
            <div className="grid grid-cols-3 gap-4 border-b border-slate-200 dark:border-border-dark pb-4">
              <div className="text-slate-500 font-semibold">Primary Contact</div>
              <div className="col-span-2 text-slate-900 dark:text-white">{customer?.email || 'N/A'}</div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-slate-500 font-semibold">Billing Address</div>
              <div className="col-span-2 text-slate-900 dark:text-white">{customer?.billingAddress}, {customer?.city}, {customer?.state}</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'activities' && (
        <div className="p-6 bg-white dark:bg-card-dark rounded-3xl border border-slate-200 dark:border-border-dark min-h-[60vh]">
          <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-brand-blue" />
            Activities & Tasks
          </h2>
          <div className="p-12 text-center text-slate-500">
            <Clock className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>No pending activities or tasks required from your side.</p>
          </div>
        </div>
      )}

`;

  newContent = newContent.substring(0, dashboardContentStart) + wrappedDashboard + newContent.substring(dashboardContentEnd);
}

fs.writeFileSync(file, newContent);
console.log('Updated CustomerPortal!');
