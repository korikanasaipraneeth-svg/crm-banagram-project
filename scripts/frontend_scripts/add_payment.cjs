const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

// 1. Add icons
const iconsToAdd = 'X, Smartphone, QrCode, Loader2, CheckCircle, ChevronRight, Building,';
cp = cp.replace(/FileSignature,\n\} from 'lucide-react';/, `FileSignature,\n  ${iconsToAdd}\n} from 'lucide-react';`);

// 2. Add states
const stateInjection = `
  const [purchasingProduct, setPurchasingProduct] = useState<Product | null>(null);
  const [paymentStep, setPaymentStep] = useState<'METHOD' | 'UPI' | 'PROCESSING' | 'SUCCESS'>('METHOD');
`;
cp = cp.replace(/const customerId = currentUser\?\.customerId \|\| 'cust-101';/, `const customerId = currentUser?.customerId || 'cust-101';${stateInjection}`);

// 3. Update the Direct Purchase button onClick
const oldOnClick = `onClick={() => {
                        crmStorage.createOrder({
                          tenantId,
                          customerId: customerId,
                          customerName: customer?.company || customer?.name || 'Customer',
                          productName: p.name,
                          quantity: 1,
                          finalAmount: p.price
                        });
                        alert('Order completed instantly! Your new product is now active.');
                        window.location.reload();
                      }}`;
const newOnClick = `onClick={() => { setPurchasingProduct(p); setPaymentStep('METHOD'); }}`;
cp = cp.replace(oldOnClick, newOnClick);

// 4. Inject Modal
const modalJSX = `
      {/* UPI Payment Modal */}
      {purchasingProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-surface-dark w-full max-w-md rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 dark:border-border-dark flex justify-between items-center bg-slate-50 dark:bg-surface-dark-subtle">
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-emerald-500" /> Secure Checkout
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">ARSP Payments (Powered by UPI)</p>
              </div>
              <button onClick={() => setPurchasingProduct(null)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="p-6">
              {/* Order Summary */}
              <div className="mb-6 pb-6 border-b border-slate-100 dark:border-border-dark">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-slate-700 dark:text-slate-300 pr-4">{purchasingProduct.name}</span>
                  <span className="font-black text-xl text-slate-900 dark:text-white whitespace-nowrap">$\{(purchasingProduct.price || 0).toLocaleString()}</span>
                </div>
                <div className="text-xs font-semibold text-slate-500 bg-slate-100 dark:bg-slate-800 inline-block px-2 py-1 rounded-md">1x Enterprise License</div>
              </div>

              {/* Steps */}
              {paymentStep === 'METHOD' && (
                <div className="space-y-3">
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4">Select Payment Method</p>
                  <button onClick={() => setPaymentStep('UPI')} className="w-full flex items-center justify-between p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/10 transition-colors group">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                        <Smartphone className="w-6 h-6 text-emerald-600" />
                      </div>
                      <div className="text-left">
                        <div className="font-extrabold text-slate-900 dark:text-white text-base">Pay via UPI</div>
                        <div className="text-xs font-medium text-slate-500">GPay, PhonePe, Paytm, BHIM</div>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-emerald-500" />
                  </button>
                  <button disabled className="w-full flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-border-dark opacity-40 cursor-not-allowed">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                        <CreditCard className="w-6 h-6 text-slate-500" />
                      </div>
                      <div className="text-left">
                        <div className="font-bold text-slate-700 dark:text-slate-300 text-base">Credit / Debit Card</div>
                        <div className="text-xs font-medium text-slate-500">Currently unavailable</div>
                      </div>
                    </div>
                  </button>
                  <button disabled className="w-full flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-border-dark opacity-40 cursor-not-allowed">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                        <Building className="w-6 h-6 text-slate-500" />
                      </div>
                      <div className="text-left">
                        <div className="font-bold text-slate-700 dark:text-slate-300 text-base">Net Banking</div>
                        <div className="text-xs font-medium text-slate-500">Currently unavailable</div>
                      </div>
                    </div>
                  </button>
                </div>
              )}

              {paymentStep === 'UPI' && (
                <div className="flex flex-col items-center text-center animate-in slide-in-from-right-4">
                  <div className="relative mb-6">
                    <div className="absolute inset-0 bg-emerald-500/20 blur-xl rounded-full"></div>
                    <QrCode className="relative w-36 h-36 text-slate-800 dark:text-white p-3 bg-white rounded-2xl shadow-lg border border-slate-200 z-10" />
                  </div>
                  <p className="font-extrabold text-lg text-slate-900 dark:text-white mb-1">Scan with any UPI App</p>
                  <p className="text-sm font-medium text-slate-500 mb-6">Open your UPI app (GPay, PhonePe, Paytm) and scan this QR code to complete the payment.</p>
                  
                  <div className="w-full flex items-center gap-4 mb-6">
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700"></div>
                    <span className="text-xs text-slate-400 font-extrabold tracking-widest uppercase">Or Enter UPI ID</span>
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700"></div>
                  </div>

                  <input type="text" placeholder="username@upi" className="w-full px-4 py-3.5 rounded-xl border border-slate-200 dark:border-border-dark mb-4 bg-slate-50 dark:bg-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue" defaultValue="arsp.enterprise@okicici" />
                  
                  <button onClick={() => {
                    setPaymentStep('PROCESSING');
                    setTimeout(() => {
                      setPaymentStep('SUCCESS');
                      setTimeout(() => {
                        crmStorage.createOrder({
                          tenantId, customerId, customerName: customer?.company || customer?.name || 'Customer',
                          productName: purchasingProduct.name, quantity: 1, finalAmount: purchasingProduct.price
                        });
                        window.location.reload();
                      }, 2500);
                    }, 2500);
                  }} className="w-full py-3.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-extrabold text-lg rounded-xl hover:bg-slate-800 dark:hover:bg-slate-100 shadow-xl shadow-slate-900/20 dark:shadow-white/10 transition-all flex justify-center items-center gap-2">
                    Verify Payment
                  </button>
                </div>
              )}

              {paymentStep === 'PROCESSING' && (
                <div className="flex flex-col items-center justify-center py-12 animate-in fade-in">
                  <div className="relative mb-6">
                    <div className="absolute inset-0 bg-brand-blue/20 blur-xl rounded-full"></div>
                    <Loader2 className="relative w-16 h-16 text-brand-blue animate-spin" />
                  </div>
                  <h3 className="font-extrabold text-xl text-slate-900 dark:text-white mb-2">Processing Payment</h3>
                  <p className="text-sm font-medium text-slate-500 text-center max-w-xs">Securely confirming your transaction with the bank. Please do not close this window.</p>
                </div>
              )}

              {paymentStep === 'SUCCESS' && (
                <div className="flex flex-col items-center justify-center py-10 animate-in zoom-in-50 duration-500">
                  <div className="relative mb-6">
                    <div className="absolute inset-0 bg-emerald-500/30 blur-2xl rounded-full animate-pulse"></div>
                    <div className="relative w-20 h-20 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-2xl shadow-emerald-500/40 scale-in">
                      <CheckCircle className="w-10 h-10" />
                    </div>
                  </div>
                  <h3 className="font-black text-2xl text-slate-900 dark:text-white mb-2 text-center">Payment Successful!</h3>
                  <p className="text-sm font-medium text-slate-500 text-center mb-8 max-w-xs">Your enterprise license has been provisioned and is now active.</p>
                  <div className="w-full p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Transaction ID</span>
                    <span className="text-sm font-mono font-bold text-slate-900 dark:text-white">UPI-{Math.floor(10000000 + Math.random() * 90000000)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
`;

cp = cp.replace(/    <\/div>\n  \);\n};\s*$/, modalJSX);

fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
console.log('UPI Payment Modal Added');
