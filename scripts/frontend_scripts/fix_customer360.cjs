const fs = require('fs');
const file = 'src/pages/customer/Customer360WorkspacePage.tsx';
let content = fs.readFileSync(file, 'utf8');

// Ensure useSearchParams is imported
if (!content.includes('useSearchParams')) {
  content = content.replace(/useParams, useNavigate/, 'useParams, useNavigate, useSearchParams');
}

// Replace state initialization logic
const oldStateBlock = /const { accountId: routeAccountId.*?useState<string>\(routeTab \|\| 'overview'\);/s;

const newStateBlock = `const { accountId: routeAccountId, tab: routeTab } = useParams<{ accountId?: string; tab?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { tenantId, currentUser } = useAuth();

  const [accountsList, setAccountsList] = useState<CustomerAccount[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>(routeAccountId || (currentUser as any)?.customerId || 'cust-101');
  const [activeTab, setActiveTab] = useState<string>(routeTab || searchParams.get('tab') || 'overview');

  useEffect(() => {
    const currentTab = routeTab || searchParams.get('tab');
    if (currentTab) setActiveTab(currentTab);
  }, [routeTab, searchParams]);`;

if (oldStateBlock.test(content)) {
  content = content.replace(oldStateBlock, newStateBlock);
} else {
  console.log("Could not find state block to replace!");
}

fs.writeFileSync(file, content);
console.log('Customer360WorkspacePage updated!');
