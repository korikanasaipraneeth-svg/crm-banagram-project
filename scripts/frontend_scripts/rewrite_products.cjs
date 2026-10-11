const fs = require('fs');
const file = 'src/pages/dashboards/CustomerPortal.tsx';
let content = fs.readFileSync(file, 'utf8');

const regex = /\{activeTab === 'products' && \([\s\S]*?(?=\{activeTab === 'orders')/g;

const newProductsTab = `{activeTab === 'products' && (
        <div className="space-y-8">
          {/* Purchased Products / Active Subscriptions */}
          <div className="p-6 bg-white dark:bg-card-dark rounded-3xl border border-slate-200 dark:border-border-dark min-h-[30vh]">
            <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white flex items-center gap-2">
              <Boxes className="w-5 h-5 text-brand-blue" />
              My Active Products & Subscriptions
            </h2>
            <div className="space-y-4">
              {orders.map(o => (
                <div key={o.id} className="p-4 border border-slate-200 dark:border-border-dark rounded-xl flex justify-between items-center bg-slate-50 dark:bg-surface-dark-subtle">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{o.productName}</div>
                    <div className="text-xs text-slate-500 mt-1">Quantity: {o.quantity} &nbsp;&bull;&nbsp; Purchased: {new Date(o.createdAt).toLocaleDateString()}</div>
                  </div>
                  <Badge variant="success" size="sm">{o.orderStatus}</Badge>
                </div>
              ))}
              {orders.length === 0 && <p className="text-slate-500 text-sm py-4">No active products or subscriptions found.</p>}
            </div>
          </div>

          {/* Product Catalog */}
          <div className="p-6 bg-white dark:bg-card-dark rounded-3xl border border-slate-200 dark:border-border-dark min-h-[40vh]">
            <h2 className="text-xl font-bold mb-2 text-slate-900 dark:text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-brand-blue" />
              Enterprise Catalog
            </h2>
            <p className="text-slate-500 text-sm mb-6">Discover additional products and services. Actions taken here are connected in real-time to your dedicated sales team.</p>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {crmStorage.getProducts(tenantId, isPlatformAdmin).map(p => (
                <div key={p.id} className="p-5 border border-slate-200 dark:border-border-dark rounded-2xl flex flex-col justify-between bg-white dark:bg-surface-dark shadow-sm hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-lg text-slate-900 dark:text-white">{p.name}</h3>
                      <Badge variant="info" size="sm" className="bg-brand-blue/10 text-brand-blue">{p.category}</Badge>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 line-clamp-2">{p.description}</p>
                    <div className="font-bold text-xl text-slate-900 dark:text-white mb-6">
                      $\{(p.price || 0).toLocaleString()} <span className="text-xs font-normal text-slate-500">/ license</span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2">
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
                      className="px-3 py-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-bold rounded-lg hover:shadow-lg transition-all text-center"
                    >
                      Buy Now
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
                          stage: 'DISCOVERY'
                        });
                        alert('Negotiation request sent! The sales dashboard has been notified in real-time. A representative will contact you shortly.');
                      }}
                      className="px-3 py-2 bg-slate-100 dark:bg-surface-dark-subtle text-slate-700 dark:text-white text-xs font-bold rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-all text-center"
                    >
                      Negotiate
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
                          stage: 'PROPOSAL_SUBMITTED' // Skipping directly to proposal for contract buying
                        });
                        alert('Contract buying initiated! A formal draft will be mapped to your organization automatically.');
                      }}
                      className="px-3 py-2 border border-brand-blue/30 text-brand-blue dark:text-cyan-400 text-xs font-bold rounded-lg hover:bg-brand-blue/5 transition-all text-center whitespace-nowrap"
                    >
                      Contract Buy
                    </button>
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
console.log('Replaced products tab');
