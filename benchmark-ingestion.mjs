const TOTAL = 100;
const CONCURRENCY = 5;
const API = "http://localhost:5000/api/v1";
const latencies = [];
let next = 0;
let success = 0;
let failed = 0;
async function worker() {
  while (true) {
    const index = next++;
    if (index >= TOTAL) return;
    const started = performance.now();
    try {
      const response = await fetch(`${API}/calls`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          callId: `VG-BENCH-${Date.now()}-${index}`,
          agentId: "AGENT-LOAD-TEST",
          transcript: "This is a harmless benchmark call for ingestion throughput testing.",
          timestamp: new Date().toISOString()
        }),
        signal: AbortSignal.timeout(15000)
      });
      await response.text();
      latencies.push(performance.now() - started);
      if (response.ok) success++;
      else failed++;
    } catch (error) {
      failed++;
      console.error(`Request ${index} failed: ${error.message}`);
    }
  }
}
const start = performance.now();
await Promise.all(
  Array.from({ length: CONCURRENCY }, () => worker())
);
const elapsed = (performance.now() - start) / 1000;
latencies.sort((a, b) => a - b);
const average = latencies.length
  ? latencies.reduce((a, b) => a + b, 0) / latencies.length
  : 0;
const p95 = latencies.length
  ? latencies[Math.ceil(latencies.length * 0.95) - 1]
  : 0;
console.log("\n--- VOXGUARD INGESTION BENCHMARK ---");
console.log(`Total requests: ${TOTAL}`);
console.log(`Concurrency: ${CONCURRENCY}`);
console.log(`Successful: ${success}`);
console.log(`Failed: ${failed}`);
console.log(`Elapsed: ${elapsed.toFixed(2)} seconds`);
console.log(`Throughput: ${(success / elapsed).toFixed(2)} calls/sec`);
console.log(`Average latency: ${average.toFixed(2)} ms`);
console.log(`P95 latency: ${p95.toFixed(2)} ms`);
