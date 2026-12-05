const API = "http://localhost:5000/api/v1";
const DURATION_MS = 30000;
const CONCURRENCY = 5;
const runId = Date.now();
const start = performance.now();
const deadline = start + DURATION_MS;
const latencies = [];
let attempted = 0;
let success = 0;
let failed = 0;
async function worker() {
  while (performance.now() < deadline) {
    const index = attempted++;
    const requestStart = performance.now();
    try {
      const response = await fetch(`${API}/calls`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          callId: `VG-SUSTAIN-${runId}-${index}`,
          agentId: "AGENT-LOAD-TEST",
          transcript: "Harmless sustained ingestion benchmark call.",
          timestamp: new Date().toISOString()
        }),
        signal: AbortSignal.timeout(15000)
      });
      await response.text();
      latencies.push(performance.now() - requestStart);
      if (response.ok) success++;
      else failed++;
    } catch (error) {
      failed++;
    }
  }
}
await Promise.all(
  Array.from({ length: CONCURRENCY }, () => worker())
);
const elapsed = (performance.now() - start) / 1000;
latencies.sort((a, b) => a - b);
const avg = latencies.length
  ? latencies.reduce((a, b) => a + b, 0) / latencies.length
  : 0;
const p95 = latencies.length
  ? latencies[Math.ceil(latencies.length * 0.95) - 1]
  : 0;
console.log("\n--- 30-SECOND SUSTAINED BENCHMARK ---");
console.log(`Attempted: ${attempted}`);
console.log(`Successful: ${success}`);
console.log(`Failed: ${failed}`);
console.log(`Duration: ${elapsed.toFixed(2)} sec`);
console.log(`Throughput: ${(success / elapsed).toFixed(2)} calls/sec`);
console.log(`Average latency: ${avg.toFixed(2)} ms`);
console.log(`P95 latency: ${p95.toFixed(2)} ms`);
