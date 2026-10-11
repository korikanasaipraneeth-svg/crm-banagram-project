const fs = require('fs');
const file = 'src/components/navigation/RoleSidebar.tsx';
let content = fs.readFileSync(file, 'utf8');

const regex = /const customerAccountNavSections.*?\];\n/s;

const newNav = `  const customerAccountNavSections: { title: string; items: SidebarItem[] }[] = [
    {
      title: 'Portal Overview',
      items: [
        {
          name: 'Dashboard',
          path: '/app/dashboard',
          icon: <LayoutDashboard className="w-4 h-4 text-brand-blue" />,
        }
      ],
    },
    {
      title: 'Commercial',
      items: [
        {
          name: 'Products & Subscriptions',
          path: '/app/customer-360?tab=products',
          icon: <Boxes className="w-4 h-4 text-emerald-400" />,
        },
        {
          name: 'Orders & Invoices',
          path: '/app/customer-360?tab=orders',
          icon: <CreditCard className="w-4 h-4 text-purple-400" />,
        },
      ],
    },
    {
      title: 'Support & Success',
      items: [
        {
          name: 'Support Tickets',
          path: '/app/customer-360?tab=tickets',
          icon: <LifeBuoy className="w-4 h-4 text-brand-gold" />,
        },
        {
          name: 'Account Profile',
          path: '/app/customer-360?tab=details',
          icon: <Building2 className="w-4 h-4 text-cyan-400" />,
        },
      ],
    }
  ];
`;

content = content.replace(regex, newNav);
fs.writeFileSync(file, content);
