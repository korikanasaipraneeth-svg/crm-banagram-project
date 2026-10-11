const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

// Use regex to capture the lucide-react import
const lucideRegex = /import\s+\{[\s\S]*?\}\s+from\s+'lucide-react';/;

const newLucideImport = `import {
  Building2,
  FileText,
  CreditCard,
  LifeBuoy,
  Plus,
  Boxes,
  CheckCircle2,
  Clock,
  ArrowRight,
  Shield,
  Send,
  MessageSquare,
  RefreshCw,
  Package,
  Layers,
  Calendar,
  Settings,
  Zap,
  ShoppingCart,
  Handshake,
  FileSignature,
  X, 
  Smartphone, 
  QrCode, 
  Loader2, 
  CheckCircle, 
  ChevronRight, 
  Building,
  ArrowLeft,
  Landmark,
  Lock
} from 'lucide-react';`;

cp = cp.replace(lucideRegex, newLucideImport);

fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
console.log('Fixed lucide-react imports');
