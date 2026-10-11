const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

// 1. Add extra icons
const iconsToAdd = 'ArrowLeft, Landmark, Lock, CheckCircle2, QrCode, Smartphone, CreditCard, Building, Loader2, CheckCircle, ChevronRight, X, Shield';
// Remove old if exists
cp = cp.replace(/X, Smartphone, QrCode, Loader2, CheckCircle, ChevronRight, Building,/, '');
cp = cp.replace(/FileSignature,\n\} from 'lucide-react';/, `FileSignature,\n  ${iconsToAdd}\n} from 'lucide-react';`);

// 2. Update state definition
cp = cp.replace(
  /const \[paymentStep, setPaymentStep\] = useState\<'METHOD' \| 'UPI' \| 'PROCESSING' \| 'SUCCESS'\>\('METHOD'\);/,
  "const [paymentStep, setPaymentStep] = useState<'METHOD' | 'UPI' | 'CARD' | 'NET_BANKING' | 'OTP' | 'PROCESSING' | 'SUCCESS'>('METHOD');"
);

// 3. Replace the Modal entirely with a Full-Screen View
const modalStartRegex = /\{\/\* UPI Payment Modal \*\/\}/;
const startIndex = cp.search(modalStartRegex);
if (startIndex === -1) {
  console.log("Could not find Modal start index!");
  process.exit(1);
}

const beforeModal = cp.substring(0, startIndex);

const newFullScreenCheckout = `
      {/* Full-Screen Payment Checkout Gateway */}
      {purchasingProduct && (
        <div className="fixed inset-0 z-[200] bg-slate-50 dark:bg-slate-900 flex flex-col animate-in fade-in zoom-in-95 duration-300">
          
          {/* Gateway Header */}
          <div className="h-16 bg-white dark:bg-surface-dark border-b border-slate-200 dark:border-border-dark flex items-center justify-between px-4 md:px-8 shadow-sm relative z-10">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white font-black text-xl tracking-tight">
              <Shield className="w-6 h-6 text-emerald-500" /> ARSP SecurePay <span className="hidden sm:inline text-xs font-bold bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded-full uppercase tracking-widest ml-2">PCI-DSS Certified</span>
            </div>
            <button onClick={() => setPurchasingProduct(null)} className="text-slate-500 hover:text-slate-900 dark:hover:text-white font-bold text-sm flex items-center gap-1.5 transition-colors px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
              <X className="w-4 h-4" /> Cancel Checkout
            </button>
          </div>

          {/* Main Content Area */}
          <div className="flex-1 overflow-y-auto p-4 md:p-8 flex justify-center w-full">
            <div className="w-full max-w-5xl flex flex-col lg:flex-row gap-8 items-start">
              
              {/* Left Column: Order Summary */}
              <div className="w-full lg:w-1/3 bg-white dark:bg-surface-dark rounded-[2rem] p-8 shadow-sm border border-slate-200 dark:border-border-dark">
                <div className="w-12 h-12 rounded-xl bg-brand-blue/10 flex items-center justify-center mb-6">
                  <ShoppingCart className="w-6 h-6 text-brand-blue" />
                </div>
                <h3 className="font-extrabold text-xl text-slate-900 dark:text-white mb-2">Order Summary</h3>
                <p className="text-sm text-slate-500 mb-8">Review your items before proceeding.</p>

                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white mb-1">{purchasingProduct.name}</div>
                    <div className="text-xs font-semibold text-slate-500 bg-slate-100 dark:bg-slate-800 inline-block px-2 py-1 rounded-md">1x Enterprise License</div>
                  </div>
                </div>

                <div className="w-full h-px bg-slate-200 dark:bg-slate-800 my-6"></div>

                <div className="space-y-3 mb-6 text-sm">
                  <div className="flex justify-between text-slate-500">
                    <span>Subtotal</span>
                    <span>$\{(purchasingProduct.price || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>GST (18%)</span>
                    <span>$\{(purchasingProduct.price * 0.18 || 0).toLocaleString()}</span>
                  </div>
                </div>

                <div className="w-full h-px bg-slate-200 dark:bg-slate-800 my-6 border-dashed"></div>

                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900 dark:text-white">Total Amount</span>
                  <span className="font-black text-2xl text-brand-blue">$\{(purchasingProduct.price * 1.18 || 0).toLocaleString()}</span>
                </div>
              </div>

              {/* Right Column: Payment Gateway Interactive Container */}
              <div className="w-full lg:w-2/3 bg-white dark:bg-surface-dark rounded-[2rem] shadow-2xl shadow-brand-blue/5 border border-slate-200 dark:border-border-dark overflow-hidden min-h-[500px] relative">
                
                {/* METHOD SELECTION */}
                {paymentStep === 'METHOD' && (
                  <div className="p-8 animate-in slide-in-from-right-8 fade-in duration-300">
                    <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">Select Payment Method</h3>
                    <p className="text-slate-500 mb-8">Choose how you want to pay securely.</p>

                    <div className="space-y-4">
                      <button onClick={() => setPaymentStep('UPI')} className="w-full flex items-center justify-between p-5 rounded-2xl border-2 border-transparent hover:border-emerald-500 bg-slate-50 dark:bg-slate-800/50 hover:bg-emerald-50 dark:hover:bg-emerald-900/10 transition-all group">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                            <Smartphone className="w-7 h-7 text-emerald-600" />
                          </div>
                          <div className="text-left">
                            <div className="font-extrabold text-slate-900 dark:text-white text-lg">Pay via UPI</div>
                            <div className="text-sm font-medium text-slate-500">GPay, PhonePe, Paytm, BHIM</div>
                          </div>
                        </div>
                        <ChevronRight className="w-6 h-6 text-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>

                      <button onClick={() => setPaymentStep('CARD')} className="w-full flex items-center justify-between p-5 rounded-2xl border-2 border-transparent hover:border-brand-blue bg-slate-50 dark:bg-slate-800/50 hover:bg-brand-blue/5 transition-all group">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                            <CreditCard className="w-7 h-7 text-brand-blue" />
                          </div>
                          <div className="text-left">
                            <div className="font-extrabold text-slate-900 dark:text-white text-lg">Credit / Debit Card</div>
                            <div className="text-sm font-medium text-slate-500">Visa, Mastercard, RuPay, Amex</div>
                          </div>
                        </div>
                        <ChevronRight className="w-6 h-6 text-brand-blue opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>

                      <button onClick={() => setPaymentStep('NET_BANKING')} className="w-full flex items-center justify-between p-5 rounded-2xl border-2 border-transparent hover:border-purple-500 bg-slate-50 dark:bg-slate-800/50 hover:bg-purple-50 dark:hover:bg-purple-900/10 transition-all group">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                            <Landmark className="w-7 h-7 text-purple-600" />
                          </div>
                          <div className="text-left">
                            <div className="font-extrabold text-slate-900 dark:text-white text-lg">Net Banking</div>
                            <div className="text-sm font-medium text-slate-500">All major Indian banks supported</div>
                          </div>
                        </div>
                        <ChevronRight className="w-6 h-6 text-purple-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    </div>
                  </div>
                )}

                {/* UPI FLOW */}
                {paymentStep === 'UPI' && (
                  <div className="p-8 h-full flex flex-col items-center justify-center text-center animate-in slide-in-from-right-8 fade-in duration-300">
                    <button onClick={() => setPaymentStep('METHOD')} className="absolute top-6 left-6 text-slate-500 hover:text-slate-900 flex items-center gap-1 font-bold text-sm"><ArrowLeft className="w-4 h-4"/> Back</button>
                    
                    <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">Scan to Pay</h3>
                    <p className="text-slate-500 mb-8">Use any UPI app to complete the transaction.</p>

                    <div className="relative mb-8 p-4 bg-white rounded-3xl shadow-xl border border-slate-200">
                      {/* Animated Scanner Line */}
                      <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.8)] z-20" style={{ animation: 'scan 2s ease-in-out infinite' }}></div>
                      <style dangerouslySetInnerHTML={{__html: \`
                        @keyframes scan {
                          0%, 100% { transform: translateY(0); }
                          50% { transform: translateY(200px); }
                        }
                      \`}} />
                      <QrCode className="w-48 h-48 text-slate-800 z-10 relative" />
                    </div>

                    <div className="w-full max-w-sm flex items-center gap-4 mb-6">
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700"></div>
                      <span className="text-xs text-slate-400 font-extrabold tracking-widest uppercase">Or Enter UPI ID</span>
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700"></div>
                    </div>

                    <div className="w-full max-w-sm flex gap-2">
                      <input type="text" placeholder="username@bank" className="flex-1 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue" defaultValue="demo@ybl" />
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
                      }} className="px-6 py-3.5 bg-brand-blue text-white font-extrabold rounded-xl hover:bg-brand-blue/90 shadow-lg shadow-brand-blue/30 transition-all">
                        Verify
                      </button>
                    </div>
                  </div>
                )}

                {/* CARD FLOW */}
                {paymentStep === 'CARD' && (
                  <div className="p-8 animate-in slide-in-from-right-8 fade-in duration-300">
                    <button onClick={() => setPaymentStep('METHOD')} className="mb-6 text-slate-500 hover:text-slate-900 flex items-center gap-1 font-bold text-sm"><ArrowLeft className="w-4 h-4"/> Back</button>
                    <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">Card Details</h3>
                    <p className="text-slate-500 mb-8">Enter your Credit or Debit card information securely.</p>
                    
                    <div className="space-y-4 max-w-md">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Card Number</label>
                        <div className="relative">
                          <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                          <input type="text" placeholder="4242 4242 4242 4242" className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-blue font-mono" />
                        </div>
                      </div>
                      <div className="flex gap-4">
                        <div className="w-1/2">
                          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Expiry Date</label>
                          <input type="text" placeholder="MM/YY" className="w-full px-4 py-3.5 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-blue" />
                        </div>
                        <div className="w-1/2">
                          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">CVV</label>
                          <input type="password" placeholder="•••" maxLength={3} className="w-full px-4 py-3.5 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-blue" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Name on Card</label>
                        <input type="text" placeholder="John Doe" className="w-full px-4 py-3.5 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-blue" />
                      </div>
                      <button onClick={() => setPaymentStep('OTP')} className="w-full mt-6 py-4 bg-brand-blue text-white font-extrabold text-lg rounded-xl hover:bg-brand-blue/90 shadow-xl shadow-brand-blue/30 transition-all flex justify-center items-center gap-2">
                        <Lock className="w-5 h-5" /> Pay securely $\{(purchasingProduct.price * 1.18 || 0).toLocaleString()}
                      </button>
                    </div>
                  </div>
                )}

                {/* OTP FLOW (Bank Verification) */}
                {paymentStep === 'OTP' && (
                  <div className="p-8 h-full flex flex-col items-center justify-center text-center animate-in zoom-in-95 fade-in duration-300">
                    <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
                      <Building className="w-10 h-10 text-slate-600 dark:text-slate-400" />
                    </div>
                    <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">Bank Authentication</h3>
                    <p className="text-slate-500 mb-8 max-w-sm">We've sent a 6-digit OTP to your registered mobile number ending in **45.</p>
                    
                    <input type="text" placeholder="• • • • • •" maxLength={6} className="w-64 text-center text-3xl tracking-[1em] px-4 py-4 rounded-xl border-2 border-slate-200 dark:border-border-dark mb-8 bg-slate-50 dark:bg-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-brand-blue" />
                    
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
                    }} className="w-64 py-4 bg-emerald-500 text-white font-extrabold text-lg rounded-xl hover:bg-emerald-600 shadow-xl shadow-emerald-500/30 transition-all">
                      Submit & Pay
                    </button>
                    <p className="mt-6 text-sm text-brand-blue font-bold cursor-pointer hover:underline">Resend OTP</p>
                  </div>
                )}

                {/* NET BANKING FLOW */}
                {paymentStep === 'NET_BANKING' && (
                  <div className="p-8 animate-in slide-in-from-right-8 fade-in duration-300">
                    <button onClick={() => setPaymentStep('METHOD')} className="mb-6 text-slate-500 hover:text-slate-900 flex items-center gap-1 font-bold text-sm"><ArrowLeft className="w-4 h-4"/> Back</button>
                    <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">Select your Bank</h3>
                    <p className="text-slate-500 mb-8">You will be securely redirected to your bank's website.</p>
                    
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
                      {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra', 'Yes Bank'].map(bank => (
                        <button key={bank} onClick={() => {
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
                        }} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-border-dark hover:border-brand-blue hover:shadow-md hover:text-brand-blue transition-all font-bold text-slate-700 dark:text-slate-300 flex flex-col items-center justify-center gap-3 text-center h-32">
                          <Landmark className="w-8 h-8 opacity-50" />
                          <span className="text-sm">{bank}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* PROCESSING FLOW */}
                {paymentStep === 'PROCESSING' && (
                  <div className="p-8 h-full flex flex-col items-center justify-center text-center animate-in fade-in duration-300">
                    <div className="relative mb-8">
                      <div className="absolute inset-0 bg-brand-blue/20 blur-2xl rounded-full"></div>
                      <Loader2 className="relative w-20 h-20 text-brand-blue animate-spin" />
                    </div>
                    <h3 className="font-extrabold text-2xl text-slate-900 dark:text-white mb-3">Processing Transaction</h3>
                    <p className="text-slate-500 max-w-sm">We are securely communicating with the bank. Please do not close or refresh this window.</p>
                  </div>
                )}

                {/* SUCCESS FLOW */}
                {paymentStep === 'SUCCESS' && (
                  <div className="p-8 h-full flex flex-col items-center justify-center text-center animate-in zoom-in-50 duration-500">
                    <div className="relative mb-8">
                      <div className="absolute inset-0 bg-emerald-500/40 blur-3xl rounded-full animate-pulse"></div>
                      <div className="relative w-24 h-24 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-2xl shadow-emerald-500/50 scale-in">
                        <CheckCircle2 className="w-12 h-12" />
                      </div>
                    </div>
                    <h3 className="font-black text-3xl text-slate-900 dark:text-white mb-3 text-center">Payment Successful!</h3>
                    <p className="text-slate-500 text-center mb-10 max-w-sm text-lg">Your enterprise license has been provisioned and is now fully active.</p>
                    <div className="w-full max-w-sm p-5 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col gap-3">
                      <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Amount Paid</span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">$\{(purchasingProduct.price * 1.18 || 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Transaction ID</span>
                        <span className="text-sm font-mono font-bold text-slate-900 dark:text-white">ARSP-{Math.floor(1000000000 + Math.random() * 9000000000)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
`;

cp = beforeModal + newFullScreenCheckout;

fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
console.log('Payment Gateway UI Installed');
