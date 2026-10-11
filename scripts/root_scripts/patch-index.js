const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'backend', 'src', 'index.ts');
let content = fs.readFileSync(file, 'utf8');

// 1. Add helmet import
if (!content.includes('import helmet')) {
  content = content.replace("import cors from 'cors';", "import cors from 'cors';\nimport helmet from 'helmet';");
}

// 2. Add helmet use and configure CORS
if (!content.includes('app.use(helmet())')) {
  content = content.replace(
    "app.use(requestIdMiddleware);", 
    `app.use(helmet());\napp.use(requestIdMiddleware);`
  );
  
  content = content.replace(
    "app.use(cors());",
    `const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3000').split(',');
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));`
  );
}

// 3. Add dynamic route protection
content = content.replace(
  "app.use('/api/v1/dynamic', dynamicRouter);",
  "app.use('/api/v1/dynamic', authenticateToken, dynamicRouter);"
);

fs.writeFileSync(file, content, 'utf8');
console.log('index.ts patched!');
