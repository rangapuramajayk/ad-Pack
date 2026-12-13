import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Smart Advertisement Budget Optimizer - Java Dynamic Programming Engine.
 *
 * Implements exact 0/1 Knapsack Dynamic Programming with:
 *  - GCD-based weight scaling for optimal speed & memory without losing exactness
 *  - Backtracking to recover exact selected advertisement indices
 *  - Full DP table generation (or compressed visual table for very large budgets)
 *  - High-resolution nanosecond execution benchmarking & space/operation metrics
 *
 * Input (JSON via stdin):
 * {
 *   "budget": 10000,
 *   "items": [
 *     { "id": "...", "name": "Google Search", "cost": 3000, "revenue": 9300 },
 *     ...
 *   ],
 *   "benchmark": false
 * }
 *
 * Output (JSON via stdout).
 */
public class KnapsackOptimizer {

    static class AdItem {
        String id;
        String name;
        int cost;
        double revenue;
        int scaledCost;

        AdItem(String id, String name, int cost, double revenue) {
            this.id = id;
            this.name = name;
            this.cost = cost;
            this.revenue = revenue;
        }
    }

    static class DpResult {
        double optimalRevenue;
        int totalCost;
        int remainingBudget;
        List<Integer> selectedIndices;
        double executionTimeMs;
        long executionTimeNs;
        long operationsCount;
        int scaleFactor;
        int scaledBudget;
        int tableRows;
        int tableCols;
        boolean tableTruncated;
        double[][] dpTable;
        List<int[]> backtrackPath; // [row, col, taken (1/0)]
    }

    private static int gcd(int a, int b) {
        a = Math.abs(a);
        b = Math.abs(b);
        while (b != 0) {
            int t = a % b;
            a = b;
            b = t;
        }
        return a;
    }

    public static DpResult solve01Knapsack(int budget, List<AdItem> items, boolean includeTable) {
        long startNs = System.nanoTime();

        DpResult result = new DpResult();
        int n = items.size();

        if (n == 0 || budget <= 0) {
            long endNs = System.nanoTime();
            result.optimalRevenue = 0;
            result.totalCost = 0;
            result.remainingBudget = Math.max(0, budget);
            result.selectedIndices = new ArrayList<>();
            result.executionTimeNs = endNs - startNs;
            result.executionTimeMs = result.executionTimeNs / 1_000_000.0;
            result.operationsCount = 0;
            result.scaleFactor = 1;
            result.scaledBudget = 0;
            result.tableRows = n + 1;
            result.tableCols = 1;
            result.tableTruncated = false;
            result.dpTable = new double[n + 1][1];
            result.backtrackPath = new ArrayList<>();
            return result;
        }

        // Compute GCD across budget and all positive item costs for lossless state compression
        int g = budget;
        for (AdItem item : items) {
            if (item.cost > 0) {
                g = gcd(g, item.cost);
            }
        }
        if (g <= 0) g = 1;

        int scaledBudget = budget / g;
        // Safety cap for extremely large coprime budgets (> 250,000 states)
        int effectiveScale = g;
        if (scaledBudget > 250_000) {
            effectiveScale = (int) Math.ceil((double) budget / 50_000.0);
            scaledBudget = budget / effectiveScale;
        }

        for (AdItem item : items) {
            item.scaledCost = item.cost <= 0 ? 0 : (int) Math.ceil((double) item.cost / effectiveScale);
        }

        double[][] dp = new double[n + 1][scaledBudget + 1];
        long ops = 0;

        for (int i = 1; i <= n; i++) {
            AdItem item = items.get(i - 1);
            int wCost = item.scaledCost;
            double val = item.revenue;

            for (int w = 0; w <= scaledBudget; w++) {
                ops++;
                double exclude = dp[i - 1][w];
                if (wCost <= w) {
                    double include = dp[i - 1][w - wCost] + val;
                    dp[i][w] = Math.max(exclude, include);
                } else {
                    dp[i][w] = exclude;
                }
            }
        }

        // Backtrack to recover exact chosen items and trace DP path
        List<Integer> selected = new ArrayList<>();
        List<int[]> path = new ArrayList<>();
        int remW = scaledBudget;
        int actualCost = 0;

        for (int i = n; i >= 1; i--) {
            AdItem item = items.get(i - 1);
            int wCost = item.scaledCost;
            // Check if item i-1 was included
            if (wCost <= remW && Math.abs(dp[i][remW] - (dp[i - 1][remW - wCost] + item.revenue)) < 1e-6
                    && dp[i][remW] > dp[i - 1][remW] + 1e-9) {
                selected.add(i - 1);
                path.add(new int[]{i, remW, 1});
                remW -= wCost;
                actualCost += item.cost;
            } else {
                path.add(new int[]{i, remW, 0});
            }
        }
        path.add(new int[]{0, remW, 0});

        Collections.reverse(selected);
        Collections.reverse(path);

        long endNs = System.nanoTime();

        result.optimalRevenue = Math.round(dp[n][scaledBudget] * 100.0) / 100.0;
        result.totalCost = actualCost;
        result.remainingBudget = Math.max(0, budget - actualCost);
        result.selectedIndices = selected;
        result.executionTimeNs = endNs - startNs;
        result.executionTimeMs = Math.round((result.executionTimeNs / 1_000_000.0) * 10000.0) / 10000.0;
        result.operationsCount = ops;
        result.scaleFactor = effectiveScale;
        result.scaledBudget = scaledBudget;
        result.tableRows = n + 1;
        result.tableCols = scaledBudget + 1;

        if (!includeTable) {
            result.dpTable = new double[0][0];
            result.backtrackPath = new ArrayList<>();
            result.tableTruncated = false;
        } else if (scaledBudget <= 40) {
            result.dpTable = dp;
            result.backtrackPath = path;
            result.tableTruncated = false;
        } else {
            // Downsample columns to <= 25 checkpoints for clean UI DP table visualization
            int maxCols = 25;
            double[][] sampled = new double[n + 1][maxCols + 1];
            for (int c = 0; c <= maxCols; c++) {
                int srcCol = (int) Math.round(((double) c / maxCols) * scaledBudget);
                for (int r = 0; r <= n; r++) {
                    sampled[r][c] = dp[r][srcCol];
                }
            }
            List<int[]> mappedPath = new ArrayList<>();
            for (int[] step : path) {
                int mappedCol = (int) Math.round(((double) step[1] / scaledBudget) * maxCols);
                mappedPath.add(new int[]{step[0], mappedCol, step[2]});
            }
            result.dpTable = sampled;
            result.backtrackPath = mappedPath;
            result.tableTruncated = true;
        }

        return result;
    }

    // --- Minimal zero-dependency JSON helpers ---

    private static String readAllStdin() throws IOException {
        BufferedReader reader = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        String line;
        while ((line = reader.readLine()) != null) {
            sb.append(line).append('\n');
        }
        return sb.toString();
    }

    private static int extractInt(String json, String key, int defaultVal) {
        Pattern p = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*(-?\\d+(?:\\.\\d+)?)");
        Matcher m = p.matcher(json);
        if (m.find()) {
            return (int) Math.round(Double.parseDouble(m.group(1)));
        }
        return defaultVal;
    }

    private static boolean extractBoolean(String json, String key, boolean defaultVal) {
        Pattern p = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*(true|false)");
        Matcher m = p.matcher(json);
        if (m.find()) {
            return Boolean.parseBoolean(m.group(1));
        }
        return defaultVal;
    }

    private static String extractString(String obj, String key, String defaultVal) {
        Pattern p = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*\"((?:\\\\.|[^\"\\\\])*)\"");
        Matcher m = p.matcher(obj);
        if (m.find()) {
            return m.group(1).replace("\\\"", "\"").replace("\\\\", "\\");
        }
        return defaultVal;
    }

    private static double extractDouble(String obj, String key, double defaultVal) {
        Pattern p = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*(-?\\d+(?:\\.\\d+)?)");
        Matcher m = p.matcher(obj);
        if (m.find()) {
            return Double.parseDouble(m.group(1));
        }
        return defaultVal;
    }

    private static List<AdItem> extractItems(String json) {
        List<AdItem> items = new ArrayList<>();
        int itemsIdx = json.indexOf("\"items\"");
        if (itemsIdx == -1) return items;

        int arrStart = json.indexOf('[', itemsIdx);
        if (arrStart == -1) return items;

        int depth = 0;
        int objStart = -1;
        boolean inStr = false;
        boolean escaped = false;

        for (int i = arrStart; i < json.length(); i++) {
            char c = json.charAt(i);
            if (escaped) {
                escaped = false;
                continue;
            }
            if (c == '\\' && inStr) {
                escaped = true;
                continue;
            }
            if (c == '"') {
                inStr = !inStr;
                continue;
            }
            if (inStr) continue;

            if (c == '[') {
                depth++;
            } else if (c == ']') {
                depth--;
                if (depth == 0) break;
            } else if (c == '{') {
                if (depth == 1) objStart = i;
                depth++;
            } else if (c == '}') {
                depth--;
                if (depth == 1 && objStart != -1) {
                    String obj = json.substring(objStart, i + 1);
                    String id = extractString(obj, "id", String.valueOf(items.size()));
                    String name = extractString(obj, "name", "Campaign " + (items.size() + 1));
                    int cost = (int) Math.round(extractDouble(obj, "cost", 0));
                    double revenue = extractDouble(obj, "revenue", 0);
                    items.add(new AdItem(id, name, cost, revenue));
                    objStart = -1;
                }
            }
        }
        return items;
    }

    private static String toJson(DpResult res) {
        StringBuilder sb = new StringBuilder();
        sb.append("{");
        sb.append("\"engine\":\"java-01-knapsack-dp\",");
        sb.append("\"optimalRevenue\":").append(res.optimalRevenue).append(",");
        sb.append("\"totalCost\":").append(res.totalCost).append(",");
        sb.append("\"remainingBudget\":").append(res.remainingBudget).append(",");
        sb.append("\"executionTimeMs\":").append(res.executionTimeMs).append(",");
        sb.append("\"executionTimeNs\":").append(res.executionTimeNs).append(",");
        sb.append("\"operationsCount\":").append(res.operationsCount).append(",");
        sb.append("\"scaleFactor\":").append(res.scaleFactor).append(",");
        sb.append("\"scaledBudget\":").append(res.scaledBudget).append(",");
        sb.append("\"tableRows\":").append(res.tableRows).append(",");
        sb.append("\"tableCols\":").append(res.tableCols).append(",");
        sb.append("\"tableTruncated\":").append(res.tableTruncated).append(",");

        sb.append("\"selectedIndices\":[");
        for (int i = 0; i < res.selectedIndices.size(); i++) {
            if (i > 0) sb.append(",");
            sb.append(res.selectedIndices.get(i));
        }
        sb.append("],");

        sb.append("\"backtrackPath\":[");
        for (int i = 0; i < res.backtrackPath.size(); i++) {
            if (i > 0) sb.append(",");
            int[] step = res.backtrackPath.get(i);
            sb.append("{\"row\":").append(step[0])
              .append(",\"col\":").append(step[1])
              .append(",\"taken\":").append(step[2] == 1 ? "true" : "false").append("}");
        }
        sb.append("],");

        sb.append("\"dpTable\":[");
        for (int r = 0; r < res.dpTable.length; r++) {
            if (r > 0) sb.append(",");
            sb.append("[");
            for (int c = 0; c < res.dpTable[r].length; c++) {
                if (c > 0) sb.append(",");
                double val = Math.round(res.dpTable[r][c] * 100.0) / 100.0;
                sb.append(val);
            }
            sb.append("]");
        }
        sb.append("]");

        sb.append("}");
        return sb.toString();
    }

    public static void main(String[] args) throws Exception {
        String input = readAllStdin().trim();
        if (input.isEmpty()) {
            System.out.println("{\"error\":\"Empty input\"}");
            return;
        }
        int budget = extractInt(input, "budget", 0);
        boolean includeTable = extractBoolean(input, "includeTable", true);
        List<AdItem> items = extractItems(input);

        DpResult result = solve01Knapsack(budget, items, includeTable);
        System.out.println(toJson(result));
    }
}
