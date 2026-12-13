require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB, getDBStatus } = require('./config/db');
const { getJavaEngineStatus } = require('./services/javaDpRunner');
const campaignsRouter = require('./routes/campaigns');
const optimizeRouter = require('./routes/optimize');

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: getDBStatus(),
    javaEngine: getJavaEngineStatus(),
  });
});

app.use('/api/campaigns', campaignsRouter);
app.use('/api/optimize', optimizeRouter);

async function startServer() {
  await connectDB();
  const javaStatus = getJavaEngineStatus();
  console.log(`[Java Engine] ${javaStatus.available ? 'READY' : 'FALLBACK'} - ${javaStatus.reason}`);

  app.listen(PORT, () => {
    console.log(`[API] Smart Ad Budget Optimizer server listening on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
