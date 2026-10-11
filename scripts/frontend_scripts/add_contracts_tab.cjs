const fs = require('fs');
let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

// 1. Add Deal import if missing (it might be exported from types/crm)
if (!cp.includes('Deal,')) {
    cp = cp.replace('SupportTicket, Product', 'SupportTicket, Product, Deal');
}

// 2. Add Deals state
const stateMarker = "const [invoices, setInvoices] = useState<Invoice[]>(() =>";
if (!cp.includes('const [deals, setDeals]')) {
    cp = cp.replace(stateMarker, `const [deals, setDeals] = useState<Deal[]>(() =>
    crmStorage.getDeals(tenantId, isPlatformAdmin).filter(d => d.customerId === customerId)
  );\n  ${stateMarker}`);
}

// 3. Update refreshData
const refreshMarker = "setInvoices(crmStorage.getInvoices(tenantId, isPlatformAdmin).filter(i => i.customerId === customerId));";
if (!cp.includes('setDeals(crmStorage.getDeals(')) {
    cp = cp.replace(refreshMarker, `${refreshMarker}\n    setDeals(crmStorage.getDeals(tenantId, isPlatformAdmin).filter(d => d.customerId === customerId));`);
}

// 4. Update the buttons (remove alert and add setSearchParams)
// Let's replace the Negotiate button onClick
cp = cp.replace(/alert\('Negotiation request sent! The sales dashboard has been notified in real-time.'\);/g, "setSearchParams({ tab: 'contracts' });");

// Replace the Contract Buy button onClick
cp = cp.replace(/alert\('Contract buying initiated! A formal draft will be mapped to your organization.'\);/g, "setSearchParams({ tab: 'contracts' });");

// 5. Add Contracts Tab content
const contractsTab = `
      {/* CONTRACTS & NEGOTIATIONS TAB */}
      {activeTab === 'contracts' && (
        <div className="space-y-12 animate-in fade-in duration-700">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
              <div>
                <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 tracking-tight flex items-center gap-3">
                  <Handshake className="w-10 h-10 text-brand-blue" />
                  Negotiations & Contracts
                </h2>
                <p className="text-slate-500 text-lg font-medium mt-3">Track your active negotiations, draft contracts, and finalized agreements.</p>
              </div>
              <Button variant="outline" onClick={() => setSearchParams({ tab: 'products' })} icon={<ArrowLeft className="w-4 h-4" />}>
                Back to Catalog
              </Button>
            </div>
            
            <div className="grid grid-cols-1 gap-6">
              {deals.length === 0 ? (
                <div className="col-span-full p-12 bg-white/50 dark:bg-slate-900/50 rounded-[2rem] border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                    <FileSignature className="w-8 h-8 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">No Active Negotiations</h3>
                  <p className="text-slate-500 dark:text-slate-400 max-w-sm">When you request to negotiate or initiate a contract buy from the catalog, it will appear here.</p>
                </div>
              ) : (
                deals.map(deal => (
                  <div key={deal.id} className="group relative p-8 bg-white dark:bg-slate-900/80 backdrop-blur-sm rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none hover:shadow-xl transition-all duration-500 overflow-hidden flex flex-col md:flex-row justify-between gap-6 items-start md:items-center">
                    
                    <div className="flex items-center gap-6 relative z-10 w-full md:w-auto">
                      <div className="w-16 h-16 rounded-[1.25rem] bg-brand-gold/10 border border-brand-gold/20 flex items-center justify-center shrink-0">
                        {deal.stage === 'OPEN' ? <Handshake className="w-8 h-8 text-brand-gold" /> : <FileSignature className="w-8 h-8 text-brand-gold" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-extrabold text-xl text-slate-900 dark:text-white leading-tight">{deal.productName || 'Custom Enterprise Plan'}</h3>
                          <Badge variant={deal.stage === 'CLOSED_WON' ? 'success' : deal.stage === 'CLOSED_LOST' ? 'danger' : 'warning'} size="sm">
                            {deal.stage.replace('_', ' ')}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-bold uppercase tracking-widest">
                          <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4 text-slate-400" /> Initiated: {new Date(deal.createdAt).toLocaleDateString()}</span>
                          <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-slate-400" /> Last Updated: {new Date(deal.updatedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-end gap-3 relative z-10 w-full md:w-auto">
                      <div className="text-2xl font-black text-slate-900 dark:text-white">
                        $\{(deal.value || 0).toLocaleString()}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" className="text-xs">View Draft</Button>
                        <Button size="sm" variant="primary" className="text-xs">Contact Sales</Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
`;

// Insert the Contracts Tab before the Full-Screen Payment Checkout Gateway
const gatewayMarker = "{/* Full-Screen Payment Checkout Gateway */}";
if (cp.includes(gatewayMarker)) {
  cp = cp.replace(gatewayMarker, contractsTab + "\n" + gatewayMarker);
}

fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
console.log('Contracts Tab added successfully');
