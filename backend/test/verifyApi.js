const assert = require('assert');
const { EventEmitter } = require('events');
const http = require('http');
const { PassThrough } = require('stream');
const { app } = require('../server');
const { connectDB } = require('../config/db');

function dispatch(method, url, body = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? Buffer.from(JSON.stringify(body)) : null;
    const socket = new PassThrough();
    socket.remoteAddress = '127.0.0.1';
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;
    req.headers = {
      'content-type': 'application/json',
      ...(payload ? { 'content-length': String(payload.length) } : {}),
    };

    const chunks = [];
    const res = new EventEmitter();
    res.statusCode = 200;
    res.headers = {};
    res.setHeader = (k, v) => {
      res.headers[k.toLowerCase()] = v;
    };
    res.getHeader = (k) => res.headers[k.toLowerCase()];
    res.removeHeader = (k) => {
      delete res.headers[k.toLowerCase()];
    };
    res.writeHead = (code) => {
      res.statusCode = code;
      return res;
    };
    res.write = (chunk) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      return true;
    };
    res.end = (chunk) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      const raw = Buffer.concat(chunks).toString('utf8');
      res.emit('finish');
      try {
        resolve({ status: res.statusCode, body: JSON.parse(raw || '{}') });
      } catch (e) {
        reject(new Error(`Invalid JSON (${res.statusCode}): ${raw}`));
      }
    };

    app.handle(req, res, (err) => {
      if (err) reject(err);
    });

    process.nextTick(() => {
      if (payload) req.push(payload);
      req.push(null);
    });
  });
}

async function main() {
  await connectDB();

  // 1. Health check
  const health = await dispatch('GET', '/api/health');
  assert.strictEqual(health.status, 200);
  assert.strictEqual(health.body.status, 'ok');
  console.log('✓ GET /api/health:', health.body.database.mode, '| Java available:', health.body.javaEngine.available);

  // 2. List default campaigns
  const listRes = await dispatch('GET', '/api/campaigns');
  assert.strictEqual(listRes.status, 200);
  assert.ok(listRes.body.campaigns.length >= 8, 'Expected seeded sample campaigns');
  console.log('✓ GET /api/campaigns:', listRes.body.campaigns.length, 'campaigns loaded');

  // 3. Create, update, and delete a test campaign
  const createRes = await dispatch('POST', '/api/campaigns', {
    name: 'Temp Verification Ad',
    channel: 'Search',
    cost: 1200,
    expectedRevenue: 3900,
  });
  assert.strictEqual(createRes.status, 201);
  const createdId = createRes.body.campaign.id;

  const patchRes = await dispatch('PATCH', `/api/campaigns/${createdId}`, {
    expectedRevenue: 4100,
  });
  assert.strictEqual(patchRes.status, 200);
  assert.strictEqual(patchRes.body.campaign.expectedRevenue, 4100);

  const delRes = await dispatch('DELETE', `/api/campaigns/${createdId}`);
  assert.strictEqual(delRes.status, 200);
  console.log('✓ Campaign CRUD (POST/PATCH/DELETE) verified');

  // 4. Optimize at $5,000 budget (DP should outperform Greedy)
  const optRes = await dispatch('POST', '/api/optimize', {
    totalBudget: 5000,
    persist: true,
  });
  assert.strictEqual(optRes.status, 200);
  const { greedy, dp, winner, bestResult } = optRes.body;
  assert.ok(dp.totalRevenue >= greedy.totalRevenue, 'DP revenue must be >= Greedy revenue');
  assert.strictEqual(dp.dpTable.length, optRes.body.evaluatedCampaignsCount + 1, 'DP table rows should be n+1');
  assert.ok(dp.backtrackPath.length > 0, 'DP backtrack path should be present');
  console.log(
    `✓ POST /api/optimize ($5,000): Greedy=$${greedy.totalRevenue} vs DP=$${dp.totalRevenue} (Winner: ${winner}, Best: $${bestResult.revenue}, Table: ${dp.tableRows}x${dp.tableCols})`
  );

  // 5. History check
  const histRes = await dispatch('GET', '/api/optimize/history');
  assert.strictEqual(histRes.status, 200);
  assert.ok(histRes.body.runs.length >= 1, 'Expected persisted optimization run');
  console.log('✓ GET /api/optimize/history:', histRes.body.runs.length, 'runs saved');

  // 6. Benchmark check
  const benchRes = await dispatch('POST', '/api/optimize/benchmark', {
    budget: 10000,
  });
  assert.strictEqual(benchRes.status, 200);
  assert.strictEqual(benchRes.body.byItemCount.length, 6);
  assert.strictEqual(benchRes.body.byBudgetSize.length, 5);
  console.log('✓ POST /api/optimize/benchmark verified:', benchRes.body.byItemCount.length, 'item-count steps');
}

main().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
