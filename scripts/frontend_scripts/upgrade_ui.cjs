const fs = require('fs');
const file = 'src/pages/dashboards/CustomerPortal.tsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Update Imports
const newIcons = `
  Package,
  Layers,
  Calendar,
  Settings,
  Zap,
  ShoppingCart,
  Handshake,
  FileSignature,`;

if (!content.includes('ShoppingCart')) {
  content = content.replace(/RefreshCw\n\} from 'lucide-react';/, `RefreshCw,${newIcons}\n} from 'lucide-react';`);
}

// 2. Rewrite products tab
const regex = /\{activeTab === 'products' && \([\s\S]*?(?=\{activeTab === 'orders')/g;

const newProductsTab = `{activeTab === 'products' && (
        <div className="space-y-10 animate-in fade-in duration-500">
          {/* Purchased Products / Active Subscriptions */}
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-blue/10 flex items-center justify-center">
                  <Boxes className="w-5 h-5 text-brand-blue" />
                </div>
                My Active Products & Subscriptions
              </h2>
              <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">Manage and review your currently deployed enterprise services.</p>
            </div>
            
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {orders.map(o => (
                <div key={o.id} className="group relative p-5 bg-white dark:bg-surface-dark rounded-[1.5rem] border border-slate-200 dark:border-border-dark hover:shadow-xl hover:shadow-brand-blue/5 hover:border-brand-blue/30 transition-all duration-300 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 overflow-hidden">
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-brand-blue to-cyan-400 opacity-80 group-hover:w-2 transition-all"></div>
                  
                  <div className="flex items-center gap-4 pl-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 flex items-center justify-center text-brand-blue shrink-0 group-hover:scale-110 transition-transform">
                      <Package className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white text-base leading-tight group-hover:text-brand-blue transition-colors">{o.productName}</h3>
                      <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
                        <span className="flex items-center gap-1.5"><Layers className="w-3.5 h-3.5" /> Qty: {o.quantity}</span>
                        <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600"></span>
                        <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {new Date(o.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end pl-3 sm:pl-0">
                    <Badge variant="success" className="shadow-sm shadow-emerald-500/10 font-bold uppercase tracking-wider">{o.orderStatus}</Badge>
                    <button className="text-slate-400 hover:text-brand-blue transition-colors p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl hover:bg-brand-blue/10 border border-transparent hover:border-brand-blue/20">
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {orders.length === 0 && (
                <div className="col-span-full p-12 bg-white/50 dark:bg-surface-dark/50 rounded-[2rem] border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                    <Package className="w-8 h-8 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">No Active Products</h3>
                  <p className="text-slate-500 dark:text-slate-400 max-w-sm">You haven't purchased any products yet. Browse the Enterprise Catalog below to get started.</p>
                </div>
              )}
            </div>
          </div>

          <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-200 dark:via-border-dark to-transparent my-8"></div>

          {/* Product Catalog */}
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
                Enterprise Catalog
              </h2>
              <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">Discover tailored products and services. Actions taken here immediately connect to your dedicated sales team.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {crmStorage.getProducts(tenantId, isPlatformAdmin).map(p => (
                <div key={p.id} className="relative group p-7 bg-white dark:bg-surface-dark rounded-[2rem] border border-slate-200 dark:border-border-dark hover:shadow-2xl hover:shadow-brand-blue/10 hover:-translate-y-1.5 hover:border-brand-blue/40 transition-all duration-300 flex flex-col justify-between overflow-hidden">
                  
                  {/* Decorative background flair */}
                  <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl from-brand-blue/5 via-indigo-500/5 to-transparent rounded-bl-full -z-0 group-hover:scale-110 transition-transform duration-500"></div>

                  <div className="relative z-10">
                    <div className="flex justify-between items-start mb-5">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-blue to-indigo-500 text-white flex items-center justify-center shadow-lg shadow-brand-blue/30 group-hover:rotate-6 transition-transform">
                        <Zap className="w-6 h-6 fill-white/20" />
                      </div>
                      <Badge variant="info" className="bg-brand-blue/10 text-brand-blue border border-brand-blue/20 font-bold backdrop-blur-md">
                        {p.category}
                      </Badge>
                    </div>
                    
                    <h3 className="font-extrabold text-xl text-slate-900 dark:text-white leading-tight mb-2.5 group-hover:text-brand-blue transition-colors">{p.name}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-8 line-clamp-2 leading-relaxed">{p.description}</p>
                    
                    <div className="mb-8 flex items-baseline">
                      <span className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                        $\{(p.price || 0).toLocaleString()}
                      </span>
                      <span className="text-sm font-semibold text-slate-400 ml-1.5">/ license</span>
                    </div>
                  </div>
                  
                  <div className="space-y-3 relative z-10">
                    <button 
                      onClick={() => {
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
                      }}
                      className="w-full py-3.5 px-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold rounded-xl flex items-center justify-center gap-2.5 hover:bg-brand-blue dark:hover:bg-brand-blue hover:text-white transition-all shadow-md hover:shadow-brand-blue/30"
                    >
                      <ShoppingCart className="w-5 h-5" /> Direct Purchase
                    </button>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <button 
                        onClick={() => {
                          crmStorage.createDeal({
                            tenantId,
                            customerId: customerId,
                            customerName: customer?.company || customer?.name || 'Customer',
                            productId: p.id,
                            productName: p.name,
                            value: p.price,
                            stage: 'OPEN'
                          });
                          alert('Negotiation request sent! The sales dashboard has been notified in real-time. A representative will contact you shortly.');
                        }}
                        className="py-2.5 px-2 bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-all flex items-center justify-center gap-2"
                      >
                        <Handshake className="w-4 h-4 text-brand-gold" /> Negotiate
                      </button>
                      
                      <button 
                        onClick={() => {
                          crmStorage.createDeal({
                            tenantId,
                            customerId: customerId,
                            customerName: customer?.company || customer?.name || 'Customer',
                            productId: p.id,
                            productName: p.name,
                            value: p.price,
                            stage: 'PROPOSAL_SUBMITTED'
                          });
                          alert('Contract buying initiated! A formal draft will be mapped to your organization automatically.');
                        }}
                        className="py-2.5 px-2 bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-all flex items-center justify-center gap-2"
                      >
                        <FileSignature className="w-4 h-4 text-emerald-500" /> Contract Buy
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      `;

content = content.replace(regex, newProductsTab);
fs.writeFileSync(file, content);
console.log('UI Enhancement applied');
