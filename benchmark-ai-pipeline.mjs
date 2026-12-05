const API = "http://localhost:5000/api/v1";
const TOTAL = 3;
const results = [];
async function request(url, options) {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(120000)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(JSON.stringify(data));
  return data;
}
const overallStart = performance.now();
for (let i = 1; i <= TOTAL; i++) {
  const callId = `VG-AI-BENCH-${Date.now()}-${i}`;
  try {
    const transcript =
      "Your bank account will be blocked in 5 minutes. Tell me your OTP immediately to prevent account blockage.";
    await request(`${API}/calls`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        callId,
        agentId: "AGENT-AI-BENCH",
        transcript,
        timestamp: new Date().toISOString()
      })
    });
    const start = performance.now();
    const analysis = await request(
      `${API}/calls/${callId}/analyze`,
      { method: "POST" }
    );
    const latency = performance.now() - start;
    results.push({
      callId,
      latency,
      success: true,
      risk: analysis.riskLevel ?? analysis.data?.riskLevel ?? "N/A",
      contextual: analysis.contextualAnalysisStatus ?? "N/A",
      ml: analysis.mlAnalysisStatus ?? "N/A"
    });
    console.log(`Call ${i}/${TOTAL}: SUCCESS | ${latency.toFixed(0)} ms`);
  } catch (error) {
    results.push({ callId, success: false, error: error.message });
    console.log(`Call ${i}/${TOTAL}: FAILED | ${error.message}`);
  }
}
const elapsed = (performance.now() - overallStart) / 1000;
const passed = results.filter(x => x.success);
const times = passed.map(x => x.latency).sort((a, b) => a - b);
const avg = times.length
  ? times.reduce((a, b) => a + b, 0) / times.length
  : 0;
const p95 = times.length
  ? times[Math.ceil(times.length * 0.95) - 1]
  : 0;
console.log("\n--- VOXGUARD FULL AI PIPELINE BENCHMARK ---");
console.log(`Total calls: ${TOTAL}`);
console.log(`Successful analyses: ${passed.length}`);
console.log(`Failed analyses: ${TOTAL - passed.length}`);
console.log(`Total elapsed: ${elapsed.toFixed(2)} sec`);
console.log(`Average analysis latency: ${avg.toFixed(2)} ms`);
console.log(`P95 analysis latency: ${p95.toFixed(2)} ms`);
console.log("\n--- PER-CALL RESULTS ---");
console.log(JSON.stringify(results, null, 2));
