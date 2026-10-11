const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

// 1. Inject selectedBank state and update paymentStep type if not already updated
const oldState = "const [paymentStep, setPaymentStep] = useState<'METHOD' | 'UPI' | 'CARD' | 'NET_BANKING' | 'OTP' | 'PROCESSING' | 'SUCCESS'>('METHOD');";
const newState = "const [paymentStep, setPaymentStep] = useState<'METHOD' | 'UPI' | 'CARD' | 'NET_BANKING' | 'NET_BANKING_LOGIN' | 'OTP' | 'PROCESSING' | 'SUCCESS'>('METHOD');\n  const [selectedBank, setSelectedBank] = useState<string>('');";
cp = cp.replace(oldState, newState);

const newGateway = fs.readFileSync('netbanking_gateway.txt', 'utf8');
const parts = cp.split('{/* Full-Screen Payment Checkout Gateway */}');

if (parts.length < 2) {
  console.log("Could not find checkout gateway string");
  process.exit(1);
}

const beforeGateway = parts[0];
cp = beforeGateway + newGateway;

fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
console.log('Net Banking Advanced UI Applied');
