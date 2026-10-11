const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

// 1. Add states
const stateMarker = "const [purchasingProduct, setPurchasingProduct] = useState<Product | null>(null);";
if (!cp.includes("const [negotiationProduct,")) {
  cp = cp.replace(stateMarker, `${stateMarker}
  const [negotiationProduct, setNegotiationProduct] = useState<Product | null>(null);
  const [contactSalesDeal, setContactSalesDeal] = useState<Deal | null>(null);`);
}

// 2. Replace Negotiate button onClick
// We use a regex that matches the block regardless of exact whitespace
cp = cp.replace(/onClick=\{\(\) => \{\s*crmStorage\.createDeal\(\{\s*tenantId,\s*customerId:\s*customerId,\s*customerName:[^\}]+stage:\s*'OPEN'\s*\}\);\s*setSearchParams\(\{\s*tab:\s*'contracts'\s*\}\);\s*\}\}/g, "onClick={() => setNegotiationProduct(p)}");

// 3. Replace Contact Sales button
cp = cp.replace(/<Button size="sm" variant="primary" className="text-xs">Contact Sales<\/Button>/g, '<Button size="sm" variant="primary" className="text-xs" onClick={() => setContactSalesDeal(deal)}>Contact Sales</Button>');

// 4. Modals UI
const modals = `
      {/* NEGOTIATION INTAKE MODAL */}
      {negotiationProduct && (
        <div className="fixed inset-0 z-[250] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 md:p-8 overflow-y-auto animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 relative border border-slate-200 dark:border-slate-800 flex flex-col">
            
            <button onClick={() => setNegotiationProduct(null)} className="absolute top-6 right-6 z-10 p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-all text-slate-500">
              <X className="w-5 h-5" />
            </button>

            <div className="p-8 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-brand-blue/10 flex items-center justify-center border border-brand-blue/20">
                  <Handshake className="w-6 h-6 text-brand-blue" />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Initiate Enterprise Negotiation</h3>
                  <p className="text-sm font-medium text-slate-500">Connect with our enterprise sales team to tailor a package.</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm mt-6">
                <div>
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Target Product</div>
                  <div className="font-bold text-slate-900 dark:text-white">{negotiationProduct.name}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Listed Price</div>
                  <div className="font-black text-slate-900 dark:text-white">$\{(negotiationProduct.price || 0).toLocaleString()} <span className="text-xs font-normal">/ license</span></div>
                </div>
              </div>
            </div>

            <div className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Contact Name</label>
                  <input type="text" defaultValue={customer?.name || ''} className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:ring-2 focus:ring-brand-blue focus:outline-none font-medium" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Company / Organization</label>
                  <input type="text" defaultValue={customer?.company || ''} className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:ring-2 focus:ring-brand-blue focus:outline-none font-medium" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Work Email</label>
                  <input type="email" defaultValue={customer?.email || ''} className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:ring-2 focus:ring-brand-blue focus:outline-none font-medium" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Phone Number</label>
                  <input type="tel" placeholder="+1 (555) 000-0000" className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:ring-2 focus:ring-brand-blue focus:outline-none font-medium" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Project Requirements & Use Case</label>
                <textarea rows={3} placeholder="Tell us about your deployment scale, compliance needs, or target pricing..." className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:ring-2 focus:ring-brand-blue focus:outline-none font-medium resize-none"></textarea>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Supporting Documents (Optional)</label>
                <div className="w-full border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 flex flex-col items-center justify-center text-slate-500 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer">
                  <FileText className="w-8 h-8 mb-2 text-slate-400" />
                  <span className="font-bold text-sm text-slate-600 dark:text-slate-300">Click to upload RFPs or spec sheets</span>
                  <span className="text-xs mt-1">PDF, DOCX, or ZIP (Max 25MB)</span>
                </div>
              </div>
            </div>

            <div className="p-6 bg-slate-50 dark:bg-slate-800 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 mt-auto">
              <Button variant="outline" onClick={() => setNegotiationProduct(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                crmStorage.createDeal({
                  tenantId, customerId: customerId, customerName: customer?.company || customer?.name || 'Customer',
                  productId: negotiationProduct.id, productName: negotiationProduct.name, value: negotiationProduct.price, stage: 'OPEN'
                });
                setNegotiationProduct(null);
                setSearchParams({ tab: 'contracts' });
              }}>Submit Request to Sales</Button>
            </div>
          </div>
        </div>
      )}

      {/* CONTACT SALES MODAL */}
      {contactSalesDeal && (
        <div className="fixed inset-0 z-[250] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 relative border border-slate-200 dark:border-slate-800 flex flex-col">
            
            <button onClick={() => setContactSalesDeal(null)} className="absolute top-6 right-6 z-10 p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-all text-slate-500">
              <X className="w-5 h-5" />
            </button>

            <div className="p-8 pb-4">
              <div className="w-12 h-12 rounded-full bg-brand-blue/10 flex items-center justify-center mb-4">
                <Send className="w-6 h-6 text-brand-blue" />
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-2">Message Sales Rep</h3>
              <p className="text-sm font-medium text-slate-500">Send a direct message regarding your <span className="font-bold text-slate-700 dark:text-slate-300">{contactSalesDeal.productName}</span> negotiation.</p>
            </div>

            <div className="p-8 pt-4 space-y-4">
              <textarea rows={4} placeholder="Type your message or follow-up question here..." className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:ring-2 focus:ring-brand-blue focus:outline-none font-medium resize-none"></textarea>
            </div>

            <div className="p-6 bg-slate-50 dark:bg-slate-800 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 mt-auto">
              <Button variant="outline" onClick={() => setContactSalesDeal(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                alert('Message securely routed to the assigned Enterprise Sales Representative.');
                setContactSalesDeal(null);
              }} icon={<Send className="w-4 h-4" />}>Send Message</Button>
            </div>
          </div>
        </div>
      )}
`;

const gatewayMarker = "{/* Full-Screen Payment Checkout Gateway */}";
if (!cp.includes("NEGOTIATION INTAKE MODAL") && cp.includes(gatewayMarker)) {
  cp = cp.replace(gatewayMarker, modals + "\n" + gatewayMarker);
}

fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
console.log('Modals injected successfully');
