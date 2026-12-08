/**
 * k6 Load Smoke Test (Plan C Section 11 — 20 VUs, p95 <= 500ms, error rate < 1%)
 * Run with: k6 run tests/load/k6-smoke.js
 */
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 20,
  duration: '30s',
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.API_BASE_URL || 'http://localhost:4000/api/v1';

export default function () {
  const health = http.get(`${BASE_URL}/health`);
  check(health, { 'health status 200': (r) => r.status === 200 });

  const products = http.get(`${BASE_URL}/catalog/products?limit=12`);
  check(products, { 'products status 200': (r) => r.status === 200 });

  sleep(0.5);
}
