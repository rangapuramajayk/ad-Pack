const { execFileSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const JAVA_DIR = path.resolve(__dirname, '..', '..', 'java-engine');
const JAVA_SRC = path.join(JAVA_DIR, 'KnapsackOptimizer.java');
const JAVA_CLASS = path.join(JAVA_DIR, 'KnapsackOptimizer.class');

let javaStatusCache = null;

/**
 * Checks whether `java` and `javac` are available and compiles KnapsackOptimizer.java if needed.
 */
function ensureJavaCompiled() {
  if (javaStatusCache && javaStatusCache.checkedAt > Date.now() - 30_000) {
    return javaStatusCache;
  }

  try {
    execFileSync('java', ['-version'], { stdio: 'pipe' });
  } catch {
    javaStatusCache = { available: false, reason: 'Java runtime (java) not found in PATH', checkedAt: Date.now() };
    return javaStatusCache;
  }

  const needsCompile =
    !fs.existsSync(JAVA_CLASS) ||
    (fs.existsSync(JAVA_SRC) && fs.statSync(JAVA_SRC).mtimeMs > fs.statSync(JAVA_CLASS).mtimeMs);

  if (needsCompile) {
    try {
      execFileSync('javac', [JAVA_SRC], { cwd: JAVA_DIR, stdio: 'pipe' });
    } catch (err) {
      javaStatusCache = {
        available: false,
        reason: `javac compilation failed: ${err.message}`,
        checkedAt: Date.now(),
      };
      return javaStatusCache;
    }
  }

  javaStatusCache = { available: true, reason: 'Compiled & ready', checkedAt: Date.now() };
  return javaStatusCache;
}

/**
 * Fallback pure-JS mirror of the exact GCD-scaled 0/1 Knapsack DP engine
 * used ONLY when no Java JDK/JRE is installed on the host machine.
 */
function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a;
}

function solveDpFallback(budget, items, includeTable) {
  const startNs = process.hrtime.bigint();
  const n = items.length;

  if (n === 0 || budget <= 0) {
    const endNs = process.hrtime.bigint();
    const ns = Number(endNs - startNs);
    return {
      engine: 'node-dp-fallback',
      optimalRevenue: 0,
      totalCost: 0,
      remainingBudget: Math.max(0, budget),
      executionTimeMs: Number((ns / 1_000_000).toFixed(4)),
      executionTimeNs: ns,
      operationsCount: 0,
      scaleFactor: 1,
      scaledBudget: 0,
      tableRows: n + 1,
      tableCols: 1,
      tableTruncated: false,
      selectedIndices: [],
      backtrackPath: [],
      dpTable: Array.from({ length: n + 1 }, () => [0]),
    };
  }

  let g = budget;
  for (const item of items) {
    if (item.cost > 0) g = gcd(g, item.cost);
  }
  if (g <= 0) g = 1;

  let effectiveScale = g;
  let scaledBudget = Math.floor(budget / g);
  if (scaledBudget > 250_000) {
    effectiveScale = Math.ceil(budget / 50_000);
    scaledBudget = Math.floor(budget / effectiveScale);
  }

  const scaledCosts = items.map((it) => (it.cost <= 0 ? 0 : Math.ceil(it.cost / effectiveScale)));
  const dp = Array.from({ length: n + 1 }, () => new Float64Array(scaledBudget + 1));

  let ops = 0;
  for (let i = 1; i <= n; i++) {
    const wCost = scaledCosts[i - 1];
    const val = items[i - 1].revenue;
    const prev = dp[i - 1];
    const curr = dp[i];
    for (let w = 0; w <= scaledBudget; w++) {
      ops++;
      const exclude = prev[w];
      if (wCost <= w) {
        const include = prev[w - wCost] + val;
        curr[w] = include > exclude ? include : exclude;
      } else {
        curr[w] = exclude;
      }
    }
  }

  const selectedIndices = [];
  const backtrackPath = [];
  let remW = scaledBudget;
  let actualCost = 0;

  for (let i = n; i >= 1; i--) {
    const wCost = scaledCosts[i - 1];
    const rev = items[i - 1].revenue;
    if (
      wCost <= remW &&
      Math.abs(dp[i][remW] - (dp[i - 1][remW - wCost] + rev)) < 1e-6 &&
      dp[i][remW] > dp[i - 1][remW] + 1e-9
    ) {
      selectedIndices.push(i - 1);
      backtrackPath.push({ row: i, col: remW, taken: true });
      remW -= wCost;
      actualCost += items[i - 1].cost;
    } else {
      backtrackPath.push({ row: i, col: remW, taken: false });
    }
  }
  backtrackPath.push({ row: 0, col: remW, taken: false });
  selectedIndices.reverse();
  backtrackPath.reverse();

  let dpTable = [];
  let finalPath = [];
  let tableTruncated = false;

  if (includeTable) {
    if (scaledBudget <= 40) {
      dpTable = dp.map((row) => Array.from(row, (v) => Number(v.toFixed(2))));
      finalPath = backtrackPath;
    } else {
      const maxCols = 25;
      dpTable = dp.map((row) => {
        const sampled = [];
        for (let c = 0; c <= maxCols; c++) {
          const srcCol = Math.round((c / maxCols) * scaledBudget);
          sampled.push(Number(row[srcCol].toFixed(2)));
        }
        return sampled;
      });
      finalPath = backtrackPath.map((step) => ({
        row: step.row,
        col: Math.round((step.col / scaledBudget) * maxCols),
        taken: step.taken,
      }));
      tableTruncated = true;
    }
  }

  const endNs = process.hrtime.bigint();
  const ns = Number(endNs - startNs);

  return {
    engine: 'node-dp-fallback',
    optimalRevenue: Number(dp[n][scaledBudget].toFixed(2)),
    totalCost: actualCost,
    remainingBudget: Math.max(0, budget - actualCost),
    executionTimeMs: Number((ns / 1_000_000).toFixed(4)),
    executionTimeNs: ns,
    operationsCount: ops,
    scaleFactor: effectiveScale,
    scaledBudget,
    tableRows: n + 1,
    tableCols: scaledBudget + 1,
    tableTruncated,
    selectedIndices,
    backtrackPath: finalPath,
    dpTable,
  };
}

/**
 * Invokes the Java KnapsackOptimizer process via stdin/stdout JSON,
 * or falls back cleanly when Java is unavailable in the runtime environment.
 */
async function runJavaKnapsackDP(budget, campaigns, includeTable = true) {
  const cleanBudget = Math.max(0, Math.round(Number(budget) || 0));
  const items = campaigns.map((c, idx) => ({
    id: String(c.id || idx),
    name: String(c.name || `Campaign ${idx + 1}`),
    cost: Math.max(0, Math.round(Number(c.cost) || 0)),
    revenue: Math.max(0, Number(c.expectedRevenue ?? c.revenue ?? 0)),
  }));

  const status = ensureJavaCompiled();
  if (!status.available) {
    const fallback = solveDpFallback(cleanBudget, items, includeTable);
    fallback.javaStatus = status.reason;
    return fallback;
  }

  return new Promise((resolve) => {
    const child = spawn('java', ['-cp', JAVA_DIR, 'KnapsackOptimizer'], {
      cwd: JAVA_DIR,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('error', (err) => {
      const fallback = solveDpFallback(cleanBudget, items, includeTable);
      fallback.javaStatus = `Java spawn error (${err.message}); used Node DP fallback`;
      resolve(fallback);
    });

    child.on('close', (code) => {
      if (code !== 0 || !stdout.trim()) {
        const fallback = solveDpFallback(cleanBudget, items, includeTable);
        fallback.javaStatus = `Java exited with code ${code}: ${stderr || 'no output'}`;
        resolve(fallback);
        return;
      }
      try {
        const parsed = JSON.parse(stdout.trim());
        parsed.javaStatus = 'Java 0/1 Knapsack DP Engine active';
        resolve(parsed);
      } catch (parseErr) {
        const fallback = solveDpFallback(cleanBudget, items, includeTable);
        fallback.javaStatus = `Failed parsing Java JSON (${parseErr.message})`;
        resolve(fallback);
      }
    });

    const payload = JSON.stringify({
      budget: cleanBudget,
      includeTable,
      items,
    });
    child.stdin.write(payload);
    child.stdin.end();
  });
}

function getJavaEngineStatus() {
  return ensureJavaCompiled();
}

module.exports = { runJavaKnapsackDP, getJavaEngineStatus };
