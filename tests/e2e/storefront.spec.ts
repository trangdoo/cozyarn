/**
 * Playwright E2E Smoke Suite (Plan C — P11)
 * Run with: npx playwright test tests/e2e/storefront.spec.ts
 * Requires frontend (http://localhost:5173) and backend (http://localhost:4000) running.
 */

export const E2E_SCENARIOS = [
  {
    name: 'Guest browse -> Shop -> Product Detail',
    steps: ['GET /', 'GET /shop', 'Click first product card', 'Verify price & Add to Cart button'],
  },
  {
    name: 'Customer Login -> Cart -> Checkout COD -> Order Tracking',
    steps: [
      'POST /login (khachhang@cozyarn.vn / user123456)',
      'Add product to cart',
      'Navigate to /gio-hang -> /thanh-toan',
      'Apply COZY10 coupon & place COD order',
      'Verify redirect to /dat-hang-thanh-cong/:id and listing on /don-hang',
    ],
  },
  {
    name: 'Admin Portal & HITL Approval Gate',
    steps: [
      'Login as admin@cozyarn.vn / admin123456',
      'Verify /admin dashboard KPIs and order status update',
      'Open AI Agent widget and verify approval_required card on write tool',
    ],
  },
];
