const fs = require('fs');

let indexData = fs.readFileSync('backend/src/index.ts', 'utf8');

const oldCors = `const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3000').split(',');
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));`;

const newCors = `app.use(cors({ origin: true, credentials: true }));`;

if (indexData.includes('Not allowed by CORS')) {
  indexData = indexData.replace(oldCors, newCors);
  fs.writeFileSync('backend/src/index.ts', indexData);
  console.log('Fixed CORS policy in backend/src/index.ts');
} else {
  console.log('Could not find the CORS block to replace.');
}
