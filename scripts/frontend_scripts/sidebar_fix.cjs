const fs = require('fs');
const file = 'src/components/navigation/RoleSidebar.tsx';
let content = fs.readFileSync(file, 'utf8');

const regex = /const customerAccountNavSections.*?\];\n/s;
const replacement = `  const customerAccountNavSections: { title: string; items: SidebarItem[] }[] = [
    {
      title: 'Portal Overview',
      items: [
        {
          name: 'Dashboard',
          path: '/app/dashboard?tab=overview',
          icon: <LayoutDashboard className="w-4 h-4 text-brand-blue" />,
        }
      ],
    },
    {
      title: 'Commercial',
      items: [
        {
          name: 'Products & Subscriptions',
          path: '/app/dashboard?tab=products',
          icon: <Boxes className="w-4 h-4 text-emerald-400" />,
        },
        {
          name: 'Orders & Invoices',
          path: '/app/dashboard?tab=orders',
          icon: <CreditCard className="w-4 h-4 text-purple-400" />,
        },
      ],
    },
    {
      title: 'Support & Success',
      items: [
        {
          name: 'Support Tickets',
          path: '/app/dashboard?tab=tickets',
          icon: <LifeBuoy className="w-4 h-4 text-brand-gold" />,
        },
        {
          name: 'Account Profile',
          path: '/app/dashboard?tab=profile',
          icon: <Building2 className="w-4 h-4 text-cyan-400" />,
        },
        {
          name: 'Activities & Tasks',
          path: '/app/dashboard?tab=activities',
          icon: <CheckSquare className="w-4 h-4 text-amber-400" />,
        },
      ],
    }
  ];\n`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Updated RoleSidebar');
