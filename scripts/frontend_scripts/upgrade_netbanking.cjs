const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

// 1. Inject selectedBank state and update paymentStep type
cp = cp.replace(
  /const \[paymentStep, setPaymentStep\] = useState\<'METHOD' \| 'UPI' \| 'CARD' \| 'NET_BANKING' \| 'OTP' \| 'PROCESSING' \| 'SUCCESS'\>\('METHOD'\);/,
  "const [paymentStep, setPaymentStep] = useState<'METHOD' | 'UPI' | 'CARD' | 'NET_BANKING' | 'NET_BANKING_LOGIN' | 'OTP' | 'PROCESSING' | 'SUCCESS'>('METHOD');\n  const [selectedBank, setSelectedBank] = useState<string>('');"
);

// 2. Replace the Gateway
const parts = cp.split('{/* Full-Screen Payment Checkout Gateway */}');
if (parts.length < 2) {
  console.log("Could not find checkout gateway string");
  process.exit(1);
}

const beforeGateway = parts[0];

const newGateway = \`{/* Full-Screen Payment Checkout Gateway */}
      {purchasingProduct && (
        <div className="fixed inset-0 z-[200] bg-slate-900/70 backdrop-blur-md flex items-center justify-center p-4 md:p-8 overflow-y-auto animate-in fade-in duration-300">
          
          <div className="bg-white dark:bg-surface-dark w-full max-w-6xl rounded-[2.5rem] shadow-[0_0_60px_rgba(0,0,0,0.4)] flex flex-col lg:flex-row overflow-hidden animate-in zoom-in-95 duration-500 relative border border-white/20 dark:border-white/10">
            
            {/* Close Button (Floating) */}
            <button onClick={() => setPurchasingProduct(null)} className="absolute top-6 right-6 z-50 p-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-full transition-all text-slate-500 shadow-sm">
              <X className="w-5 h-5" />
            </button>

            {/* LEFT PANE - ORDER SUMMARY */}
            <div className="w-full lg:w-[40%] bg-slate-50 dark:bg-slate-900/60 p-10 lg:p-14 border-r border-slate-200 dark:border-border-dark flex flex-col relative overflow-hidden">
               {/* decorative blob */}
               <div className="absolute -top-32 -left-32 w-80 h-80 bg-brand-blue/10 blur-[80px] rounded-full pointer-events-none"></div>
               <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-emerald-500/10 blur-[80px] rounded-full pointer-events-none"></div>
               
               <div className="relative z-10">
                 <div className="flex items-center gap-3 text-slate-900 dark:text-white font-black text-2xl tracking-tight mb-14">
                   <Shield className="w-8 h-8 text-emerald-500" /> ARSP SecurePay 
                   <span className="hidden sm:inline text-[10px] font-bold bg-emerald-500/10 text-emerald-600 px-2.5 py-1 rounded-full uppercase tracking-widest ml-2 border border-emerald-500/20">PCI-DSS Certified</span>
                 </div>

                 <h3 className="font-extrabold text-slate-400 tracking-widest uppercase text-xs mb-6">Order Summary</h3>
                 
                 <div className="flex gap-5 items-center mb-10 bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
                    <div className="w-16 h-16 rounded-xl bg-brand-blue/5 flex items-center justify-center shrink-0">
                      <ShoppingCart className="w-8 h-8 text-brand-blue" />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg text-slate-900 dark:text-white leading-tight">{purchasingProduct.name}</h4>
                      <span className="text-xs font-bold text-brand-blue bg-brand-blue/10 px-2.5 py-1 rounded-md mt-2 inline-block">1x Enterprise License</span>
                    </div>
                 </div>

                 <div className="space-y-4 text-sm font-medium text-slate-500 border-t border-slate-200 dark:border-slate-700/50 pt-8 mb-8">
                   <div className="flex justify-between">
                     <span>Subtotal</span>
                     <span className="text-slate-900 dark:text-white font-semibold">$\{(purchasingProduct.price || 0).toLocaleString()}</span>
                   </div>
                   <div className="flex justify-between">
                     <span>GST (18%)</span>
                     <span className="text-slate-900 dark:text-white font-semibold">$\{(purchasingProduct.price * 0.18 || 0).toLocaleString()}</span>
                   </div>
                 </div>

                 <div className="border-t border-dashed border-slate-300 dark:border-slate-700 pt-8 flex justify-between items-end">
                   <div>
                     <div className="text-sm font-bold text-slate-500 mb-1">Total Amount</div>
                     <div className="text-xs text-slate-400">Includes all taxes</div>
                   </div>
                   <div className="font-black text-4xl text-slate-900 dark:text-white tracking-tight">
                     $\{(purchasingProduct.price * 1.18 || 0).toLocaleString()}
                   </div>
                 </div>
               </div>
               
               <div className="mt-auto pt-16 relative z-10 flex items-center gap-2 text-xs font-bold text-slate-400">
                 <Lock className="w-4 h-4 text-slate-400" /> End-to-end 256-bit encrypted connection
               </div>
            </div>

            {/* RIGHT PANE - PAYMENT GATEWAY */}
            <div className="w-full lg:w-[60%] p-10 lg:p-14 relative min-h-[600px] flex flex-col justify-center bg-white dark:bg-surface-dark">
              
              {/* METHOD SELECTION */}
              {paymentStep === 'METHOD' && (
                <div className="animate-in slide-in-from-right-8 fade-in duration-300 w-full max-w-xl mx-auto">
                  <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">Select Payment Method</h3>
                  <p className="text-slate-500 text-lg mb-10">Choose how you want to pay securely.</p>

                  <div className="flex flex-col gap-5">
                    <button onClick={() => setPaymentStep('UPI')} className="flex items-center p-6 bg-white dark:bg-slate-800/50 border-2 border-slate-100 dark:border-slate-700 rounded-[1.5rem] hover:border-emerald-500 hover:shadow-xl hover:shadow-emerald-500/10 transition-all text-left group">
                      <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mr-6 group-hover:scale-110 transition-transform duration-300 shrink-0">
                        <Smartphone className="w-8 h-8 text-emerald-500" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-extrabold text-xl text-slate-900 dark:text-white mb-1">Pay via UPI</h4>
                        <p className="text-sm font-medium text-slate-500">Google Pay, PhonePe, Paytm, BHIM</p>
                      </div>
                      <ChevronRight className="w-6 h-6 text-emerald-500 opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-1" />
                    </button>

                    <button onClick={() => setPaymentStep('CARD')} className="flex items-center p-6 bg-white dark:bg-slate-800/50 border-2 border-slate-100 dark:border-slate-700 rounded-[1.5rem] hover:border-brand-blue hover:shadow-xl hover:shadow-brand-blue/10 transition-all text-left group">
                      <div className="w-16 h-16 rounded-2xl bg-brand-blue/5 dark:bg-brand-blue/10 flex items-center justify-center mr-6 group-hover:scale-110 transition-transform duration-300 shrink-0">
                        <CreditCard className="w-8 h-8 text-brand-blue" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-extrabold text-xl text-slate-900 dark:text-white mb-1">Credit / Debit Card</h4>
                        <p className="text-sm font-medium text-slate-500">Visa, Mastercard, RuPay, Amex</p>
                      </div>
                      <ChevronRight className="w-6 h-6 text-brand-blue opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-1" />
                    </button>

                    <button onClick={() => setPaymentStep('NET_BANKING')} className="flex items-center p-6 bg-white dark:bg-slate-800/50 border-2 border-slate-100 dark:border-slate-700 rounded-[1.5rem] hover:border-purple-500 hover:shadow-xl hover:shadow-purple-500/10 transition-all text-left group">
                      <div className="w-16 h-16 rounded-2xl bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center mr-6 group-hover:scale-110 transition-transform duration-300 shrink-0">
                        <Landmark className="w-8 h-8 text-purple-600" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-extrabold text-xl text-slate-900 dark:text-white mb-1">Net Banking</h4>
                        <p className="text-sm font-medium text-slate-500">All major Indian banks supported</p>
                      </div>
                      <ChevronRight className="w-6 h-6 text-purple-500 opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-1" />
                    </button>
                  </div>
                </div>
              )}

              {/* UPI FLOW */}
              {paymentStep === 'UPI' && (
                <div className="w-full max-w-md mx-auto flex flex-col items-center text-center animate-in slide-in-from-right-8 fade-in duration-300">
                  <button onClick={() => setPaymentStep('METHOD')} className="absolute top-10 left-10 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-2 font-bold text-sm bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-xl transition-colors"><ArrowLeft className="w-4 h-4"/> Back</button>
                  
                  <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mb-6">
                    <Smartphone className="w-8 h-8 text-emerald-500" />
                  </div>
                  <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-2 tracking-tight">Scan to Pay</h3>
                  <p className="text-slate-500 mb-10 text-lg font-medium">Use any UPI app to complete the transaction.</p>

                  <div className="relative mb-10 p-5 bg-white rounded-[2rem] shadow-2xl shadow-emerald-500/10 border-4 border-slate-100">
                    {/* Animated Scanner Line */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,1)] z-20" style={{ animation: 'scan 2s ease-in-out infinite' }}></div>
                    <QrCode className="w-56 h-56 text-slate-800 z-10 relative" />
                  </div>

                  <div className="w-full flex items-center gap-4 mb-8">
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700"></div>
                    <span className="text-xs text-slate-400 font-extrabold tracking-widest uppercase">Or Enter UPI ID</span>
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700"></div>
                  </div>

                  <div className="w-full flex gap-3">
                    <input type="text" placeholder="username@bank" className="flex-1 px-5 py-4 rounded-xl border-2 border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-slate-800 font-medium focus:outline-none focus:border-emerald-500 focus:ring-0 text-lg" defaultValue="demo@ybl" />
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
                    }} className="px-8 py-4 bg-emerald-500 text-white font-extrabold text-lg rounded-xl hover:bg-emerald-600 shadow-xl shadow-emerald-500/30 transition-all">
                      Verify
                    </button>
                  </div>
                </div>
              )}

              {/* CARD FLOW */}
              {paymentStep === 'CARD' && (
                <div className="w-full max-w-md mx-auto animate-in slide-in-from-right-8 fade-in duration-300">
                  <button onClick={() => setPaymentStep('METHOD')} className="absolute top-10 left-10 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-2 font-bold text-sm bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-xl transition-colors"><ArrowLeft className="w-4 h-4"/> Back</button>
                  
                  <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-2 tracking-tight">Card Details</h3>
                  <p className="text-slate-500 mb-10 text-lg font-medium">Enter your Credit or Debit card information securely.</p>
                  
                  <div className="space-y-6">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-2 tracking-wide uppercase">Card Number</label>
                      <div className="relative">
                        <CreditCard className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-400" />
                        <input type="text" placeholder="4242 4242 4242 4242" className="w-full pl-14 pr-5 py-4 rounded-xl border-2 border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-slate-800 focus:outline-none focus:border-brand-blue font-mono text-lg transition-all" />
                      </div>
                    </div>
                    <div className="flex gap-6">
                      <div className="w-1/2">
                        <label className="block text-xs font-bold text-slate-500 mb-2 tracking-wide uppercase">Expiry Date</label>
                        <input type="text" placeholder="MM/YY" className="w-full px-5 py-4 rounded-xl border-2 border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-slate-800 focus:outline-none focus:border-brand-blue text-lg transition-all" />
                      </div>
                      <div className="w-1/2">
                        <label className="block text-xs font-bold text-slate-500 mb-2 tracking-wide uppercase">CVV</label>
                        <input type="password" placeholder="•••" maxLength={3} className="w-full px-5 py-4 rounded-xl border-2 border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-slate-800 focus:outline-none focus:border-brand-blue text-lg transition-all" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-2 tracking-wide uppercase">Name on Card</label>
                      <input type="text" placeholder="John Doe" className="w-full px-5 py-4 rounded-xl border-2 border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-slate-800 focus:outline-none focus:border-brand-blue text-lg transition-all" />
                    </div>
                    <button onClick={() => setPaymentStep('OTP')} className="w-full mt-10 py-5 bg-brand-blue text-white font-black text-xl rounded-xl hover:bg-brand-blue/90 shadow-xl shadow-brand-blue/30 transition-all flex justify-center items-center gap-3">
                      <Lock className="w-5 h-5" /> Pay securely ${(purchasingProduct.price * 1.18 || 0).toLocaleString()}
                    </button>
                  </div>
                </div>
              )}

              {/* NET BANKING - BANK SELECTION FLOW */}
              {paymentStep === 'NET_BANKING' && (
                <div className="w-full max-w-2xl mx-auto animate-in slide-in-from-right-8 fade-in duration-300">
                  <button onClick={() => setPaymentStep('METHOD')} className="absolute top-10 left-10 text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-2 font-bold text-sm bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-xl transition-colors"><ArrowLeft className="w-4 h-4"/> Back</button>
                  
                  <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-2 text-center tracking-tight">Select your Bank</h3>
                  <p className="text-slate-500 text-lg mb-10 text-center">We support all major Indian banks for instant transfers.</p>
                  
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-5 mb-8">
                    {[
                      { name: 'HDFC Bank', color: 'text-blue-700', bg: 'bg-blue-50 dark:bg-blue-900/20' },
                      { name: 'ICICI Bank', color: 'text-orange-600', bg: 'bg-orange-50 dark:bg-orange-900/20' },
                      { name: 'State Bank of India', color: 'text-sky-500', bg: 'bg-sky-50 dark:bg-sky-900/20' },
                      { name: 'Axis Bank', color: 'text-rose-700', bg: 'bg-rose-50 dark:bg-rose-900/20' },
                      { name: 'Kotak Mahindra', color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-900/20' },
                      { name: 'Yes Bank', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' }
                    ].map(bank => (
                      <button key={bank.name} onClick={() => {
                        setSelectedBank(bank.name);
                        setPaymentStep('NET_BANKING_LOGIN');
                      }} className="p-6 bg-white dark:bg-slate-800/50 rounded-2xl border-2 border-slate-100 dark:border-slate-700 hover:border-brand-blue hover:shadow-xl hover:shadow-brand-blue/10 hover:-translate-y-1 transition-all font-bold text-slate-700 dark:text-slate-300 flex flex-col items-center justify-center gap-4 text-center h-40 group">
                        <div className={\`w-14 h-14 \${bank.bg} rounded-full flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform\`}>
                          <Landmark className={\`w-7 h-7 \${bank.color}\`} />
                        </div>
                        <span className="text-sm font-extrabold">{bank.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* NET BANKING - ACCOUNT LOGIN SELECTION */}
              {paymentStep === 'NET_BANKING_LOGIN' && (
                <div className="w-full max-w-lg mx-auto animate-in slide-in-from-right-8 fade-in duration-300">
                  <button onClick={() => setPaymentStep('NET_BANKING')} className="absolute top-10 left-10 text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-2 font-bold text-sm bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-xl transition-colors"><ArrowLeft className="w-4 h-4"/> Back</button>
                  
                  <div className="flex items-center justify-center mb-6 gap-4">
                     <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center border-2 border-slate-200 dark:border-slate-700 shadow-inner">
                       <Landmark className="w-8 h-8 text-slate-600 dark:text-slate-400" />
                     </div>
                     <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{selectedBank}</h3>
                  </div>
                  
                  <p className="text-slate-500 text-center mb-10 text-lg font-medium">Please select an account to authorize the debit of <span className="font-extrabold text-slate-900 dark:text-white">${(purchasingProduct.price * 1.18 || 0).toLocaleString()}</span></p>

                  <div className="space-y-5 mb-10">
                    <label className="flex items-start gap-5 p-6 rounded-2xl border-2 border-brand-blue bg-brand-blue/5 cursor-pointer shadow-sm transition-all hover:shadow-md">
                      <div className="mt-1 w-6 h-6 rounded-full border-[5px] border-brand-blue bg-white shrink-0"></div>
                      <div className="flex-1">
                        <div className="flex justify-between items-center mb-2">
                          <h4 className="font-extrabold text-slate-900 dark:text-white text-lg">Corporate Current A/C</h4>
                          <span className="text-xs font-black text-emerald-600 bg-emerald-100 px-2.5 py-1 rounded-md uppercase tracking-widest">Active</span>
                        </div>
                        <p className="text-sm font-medium text-slate-500 font-mono mb-3">**** **** 4567</p>
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 inline-block px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">Available Balance: $450,230.50</p>
                      </div>
                    </label>

                    <label className="flex items-start gap-5 p-6 rounded-2xl border-2 border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-slate-300 cursor-pointer transition-all opacity-70 hover:opacity-100">
                      <div className="mt-1 w-6 h-6 rounded-full border-2 border-slate-300 bg-transparent shrink-0"></div>
                      <div className="flex-1">
                        <div className="flex justify-between items-center mb-2">
                          <h4 className="font-extrabold text-slate-900 dark:text-white text-lg">Savings A/C</h4>
                        </div>
                        <p className="text-sm font-medium text-slate-500 font-mono mb-3">**** **** 8901</p>
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 inline-block px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">Available Balance: $12,400.00</p>
                      </div>
                    </label>
                  </div>

                  <button onClick={() => setPaymentStep('OTP')} className="w-full py-5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black text-xl rounded-xl hover:bg-slate-800 dark:hover:bg-slate-100 shadow-xl shadow-slate-900/20 dark:shadow-white/10 transition-all flex justify-center items-center gap-3">
                    <Lock className="w-5 h-5" /> Authorize Payment
                  </button>
                </div>
              )}

              {/* OTP FLOW (Bank Verification) */}
              {paymentStep === 'OTP' && (
                <div className="w-full max-w-md mx-auto flex flex-col items-center justify-center text-center animate-in zoom-in-95 fade-in duration-300">
                  <div className="w-24 h-24 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-8 shadow-inner border border-slate-200 dark:border-slate-700">
                    <Building className="w-12 h-12 text-slate-600 dark:text-slate-400" />
                  </div>
                  <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-3 tracking-tight">Bank Authentication</h3>
                  <p className="text-slate-500 text-lg mb-10 max-w-sm">We've sent a 6-digit OTP to your registered mobile number ending in **45.</p>
                  
                  <input type="text" placeholder="• • • • • •" maxLength={6} className="w-full max-w-[300px] text-center text-4xl tracking-[0.5em] px-4 py-5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 mb-10 bg-slate-50 dark:bg-slate-900 font-mono focus:outline-none focus:border-brand-blue transition-all" />
                  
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
                  }} className="w-full max-w-[300px] py-5 bg-emerald-500 text-white font-black text-xl rounded-xl hover:bg-emerald-600 shadow-xl shadow-emerald-500/30 transition-all">
                    Submit & Pay
                  </button>
                  <p className="mt-8 text-sm text-brand-blue font-bold cursor-pointer hover:underline">Resend OTP</p>
                </div>
              )}

              {/* PROCESSING FLOW */}
              {paymentStep === 'PROCESSING' && (
                <div className="h-full flex flex-col items-center justify-center text-center animate-in fade-in duration-300 w-full">
                  <div className="relative mb-12">
                    <div className="absolute inset-0 bg-brand-blue/20 blur-3xl rounded-full"></div>
                    <Loader2 className="relative w-24 h-24 text-brand-blue animate-spin" />
                  </div>
                  <h3 className="font-black text-4xl text-slate-900 dark:text-white mb-4 tracking-tight">Processing Transaction</h3>
                  <p className="text-slate-500 text-xl max-w-md leading-relaxed">We are securely communicating with the bank. Please do not close or refresh this window.</p>
                </div>
              )}

              {/* SUCCESS FLOW */}
              {paymentStep === 'SUCCESS' && (
                <div className="h-full flex flex-col items-center justify-center text-center animate-in zoom-in-50 duration-500 w-full">
                  <div className="relative mb-12">
                    <div className="absolute inset-0 bg-emerald-500/40 blur-[50px] rounded-full animate-pulse"></div>
                    <div className="relative w-32 h-32 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-2xl shadow-emerald-500/50 scale-in">
                      <CheckCircle2 className="w-16 h-16" />
                    </div>
                  </div>
                  <h3 className="font-black text-4xl text-slate-900 dark:text-white mb-4 text-center tracking-tight">Payment Successful!</h3>
                  <p className="text-slate-500 text-center mb-12 max-w-md text-xl leading-relaxed">Your enterprise license has been provisioned and is now fully active.</p>
                  <div className="w-full max-w-md p-8 bg-slate-50 dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-col gap-5 shadow-inner">
                    <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-5">
                      <span className="text-sm font-bold text-slate-400 uppercase tracking-wider">Amount Paid</span>
                      <span className="text-xl font-black text-slate-900 dark:text-white">$\{(purchasingProduct.price * 1.18 || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-bold text-slate-400 uppercase tracking-wider">Transaction ID</span>
                      <span className="text-lg font-mono font-bold text-brand-blue">ARSP-{Math.floor(1000000000 + Math.random() * 9000000000)}</span>
                    </div>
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
\`

const writer = fs.openSync('src/pages/dashboards/CustomerPortal.tsx', 'w');
fs.writeSync(writer, beforeGateway);
fs.writeSync(writer, newGateway);
fs.closeSync(writer);
console.log('Net Banking Upgrade Applied');
