const fs = require('fs');
const file = 'src/pages/dashboards/CustomerPortal.tsx';
let content = fs.readFileSync(file, 'utf8');

const missingImports = `import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { customerAccountApi } from '../../services/customerAccountApi';
import { Customer, Quotation, Proposal, Order, Invoice, SupportTicket, Product } from '../../types/crm';
import { KPICard } from '../../components/cards/KPICard';
import { PremiumKPICard } from '../../components/cards/PremiumKPICard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { ThreeDPieChart } from '../../components/analytics/ThreeDPieChart';
`;

content = content.replace(
  /import React, \{ useState, useEffect \} from 'react';\n/,
  `import React, { useState, useEffect } from 'react';\n${missingImports}`
);

fs.writeFileSync(file, content);
console.log('Restored missing imports');
