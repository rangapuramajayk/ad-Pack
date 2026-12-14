# ad-Pack

## Smart Advertisement Budget Optimizer (0/1 Knapsack DP) 

A full-stack advertisement budget allocation platform comparing **Greedy ROI Heuristic** against an exact **Java 0/1 Knapsack Dynamic Programming** engine.

## Architecture & Tech Stack
- **Frontend**: React.js, Tailwind CSS, Chart.js (`react-chartjs-2`), Lucide Icons
- **Backend API**: Node.js, Express
- **Optimization Engine**: Java (`java-engine/KnapsackOptimizer.java`) for exact 0/1 Knapsack DP with GCD-based state compression, DP matrix capture, and optimal backtracking (with automatic Node DP fallback if JDK is absent)
- **Database**: MongoDB via Mongoose (`Campaign` and `OptimizationRun` models), with automatic local JSON fallback if `mongod` is offline

## Implemented Features
1. **Campaign Management** — Add, edit, toggle, delete, and reset advertisement slots with cost, expected revenue, channel, and reach.
2. **Budget Configuration** — Interactive budget input, slider, and presets defining knapsack capacity `W`.
3. **Greedy vs DP Comparison** — Backend executes both Greedy `O(n log n)` and Java 0/1 Knapsack DP `O(n × W)` and highlights the winning portfolio & revenue lift.
4. **DP Table Visualization** — Interactive 2D `dp[i][w]` state matrix with optimal backtracking path highlighting and cell-level recurrence inspection.
5. **Revenue Analytics** — Financial comparison bar charts, channel revenue doughnut breakdown, per-campaign cost vs revenue chart, and optimization run history.
6. **Performance Benchmark** — Live benchmarking suite across varying campaign pool sizes (`5 → 60` ads) and budget capacities (`$2,500 → $40,000`).

## Quick Start

### 1. Install dependencies
```bash
npm run install:all
```

### 2. Optional: Configure MongoDB & Compile Java
Make sure JDK (`javac`/`java`) and MongoDB (`mongod` or Atlas URI) are installed, then:
```bash
npm run compile:java
cp backend/.env.example backend/.env
```

### 3. Run Backend & Frontend
```bash
# Terminal 1
npm run dev:backend

# Terminal 2
npm run dev:frontend
```
Open `http://localhost:5173`.
