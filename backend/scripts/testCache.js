const dotenv = require('dotenv');
const mongoose = require('mongoose');
const Customer = require('../models/Customer');

dotenv.config();

const BASE_URL = 'http://localhost:5000/api/v1';
const HUBS_URL = `${BASE_URL}/hubs`;
const BENCHMARK_AGENT = {
  name: 'Cache Benchmark Agent',
  email: 'cache.benchmark.agent@swiftparcel.local',
  password: 'BenchmarkPassword123',
  role: 'agent',
};

const measureHubsRequest = async (label) => {
  const start = process.hrtime.bigint();
  const response = await fetch(HUBS_URL);
  const body = await response.json();
  const end = process.hrtime.bigint();

  if (!response.ok) {
    throw new Error(`${label} failed with HTTP ${response.status}: ${body.message || 'Unknown error'}`);
  }

  const durationMs = Number(end - start) / 1_000_000;
  const cacheHeader = response.headers.get('x-cache') || 'NONE';

  return {
    label,
    cacheHeader,
    durationMs,
    hubs: body.hubs || [],
  };
};

const getAgentToken = async () => {
  await Customer.deleteMany({ email: BENCHMARK_AGENT.email });
  await Customer.create(BENCHMARK_AGENT);

  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: BENCHMARK_AGENT.email,
      password: BENCHMARK_AGENT.password,
    }),
  });
  const loginData = await loginRes.json();

  if (!loginRes.ok || !loginData.token) {
    throw new Error(`Failed to authenticate benchmark agent: ${loginData.message || loginRes.status}`);
  }

  return loginData.token;
};

const toggleHub = async (hubId, token) => {
  const res = await fetch(`${HUBS_URL}/${hubId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(`Hub PATCH failed (HTTP ${res.status}): ${data.message || 'Unknown error'}`);
  }

  return data.hub;
};

const runCacheBenchmark = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not configured in backend/.env');
  }

  await mongoose.connect(process.env.MONGO_URI);

  let agentToken = null;
  let targetHubId = null;
  let originalIsOperational = null;
  let currentIsOperational = null;

  try {
    agentToken = await getAgentToken();

    // Read current hubs to identify a target hub and preserve its original operational state
    const initialRes = await fetch(HUBS_URL);
    const initialData = await initialRes.json();
    if (!initialRes.ok || !initialData.hubs || initialData.hubs.length === 0) {
      throw new Error('No hubs found in MongoDB. Run `npm run seed` before benchmarking.');
    }

    const targetHub = initialData.hubs[0];
    targetHubId = targetHub._id;
    originalIsOperational = targetHub.isOperational;
    currentIsOperational = targetHub.isOperational;

    console.log(`Measuring GET ${HUBS_URL} cache performance (3 MISS + 3 HIT)...`);
    console.log(
      `Target hub for cache invalidation: "${targetHub.name}" (original isOperational=${originalIsOperational})\n`
    );

    const results = [];

    console.log('--- Phase 1: 3 Cache MISS Measurements (each after genuine PATCH invalidation) ---');
    for (let i = 1; i <= 3; i += 1) {
      const updatedHub = await toggleHub(targetHubId, agentToken);
      currentIsOperational = updatedHub.isOperational;

      const measurement = await measureHubsRequest(`Request ${i}`);
      if (measurement.cacheHeader !== 'MISS') {
        throw new Error(
          `Expected X-Cache: MISS for ${measurement.label} after hub invalidation, but received X-Cache: ${measurement.cacheHeader}`
        );
      }
      results.push(measurement);
      console.log(
        `${measurement.label}: X-Cache=${measurement.cacheHeader} | Time=${measurement.durationMs.toFixed(2)} ms`
      );
    }

    console.log('\n--- Phase 2: 3 Cache HIT Measurements (reading populated cache) ---');
    for (let i = 4; i <= 6; i += 1) {
      const measurement = await measureHubsRequest(`Request ${i}`);
      if (measurement.cacheHeader !== 'HIT') {
        throw new Error(
          `Expected X-Cache: HIT for ${measurement.label} while cache is populated, but received X-Cache: ${measurement.cacheHeader}`
        );
      }
      results.push(measurement);
      console.log(
        `${measurement.label}: X-Cache=${measurement.cacheHeader} | Time=${measurement.durationMs.toFixed(2)} ms`
      );
    }

    const missTimes = results.filter((r) => r.cacheHeader === 'MISS').map((r) => r.durationMs);
    const hitTimes = results.filter((r) => r.cacheHeader === 'HIT').map((r) => r.durationMs);

    if (missTimes.length !== 3 || hitTimes.length !== 3) {
      throw new Error(
        `Benchmark requirement failed: expected 3 MISS and 3 HIT responses, got ${missTimes.length} MISS and ${hitTimes.length} HIT.`
      );
    }

    const avgMiss = missTimes.reduce((sum, val) => sum + val, 0) / missTimes.length;
    const avgHit = hitTimes.reduce((sum, val) => sum + val, 0) / hitTimes.length;

    console.log('\n--- Summary ---');
    console.log(`MISS count: ${missTimes.length} | Average MISS response time: ${avgMiss.toFixed(2)} ms`);
    console.log(`HIT count:  ${hitTimes.length} | Average HIT response time:  ${avgHit.toFixed(2)} ms`);
  } finally {
    if (
      targetHubId &&
      agentToken &&
      originalIsOperational !== null &&
      currentIsOperational !== originalIsOperational
    ) {
      const restoredHub = await toggleHub(targetHubId, agentToken);
      console.log(
        `\nRestored "${restoredHub.name}" operational status to original value: isOperational=${restoredHub.isOperational}`
      );
    }

    await Customer.deleteMany({ email: BENCHMARK_AGENT.email });
    await mongoose.connection.close();
  }
};

runCacheBenchmark().catch((error) => {
  console.error('Cache benchmark failed:', error.message);
  process.exit(1);
});
