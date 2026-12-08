import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import { formatVnd, type HealthResponse } from '@cozyarn/contracts';
import { httpRequest } from '@/lib/http';
import { queryKeys } from '@/lib/query-keys';

export function HomePage() {
  const healthQuery = useQuery({
    queryKey: queryKeys.health,
    queryFn: () => httpRequest<HealthResponse>('/health'),
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center sm:p-12">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-1 text-xs font-medium text-[var(--brand-primary)]">
          <Sparkles className="h-3.5 w-3.5" />
          Phase 0 &amp; Phase 1 Foundation Ready (Plan C)
        </span>

        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          CozyYarn V3 — React SPA + Express + Raw SQL
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-[var(--text-muted)]">
          Nền tảng thương mại điện tử len sợi handmade sử dụng TypeScript, React + Vite + Tailwind
          CSS + TanStack Query, Express.js + Zod, MySQL 8 (`mysql2/promise`), Redis/BullMQ và
          Custom AI Agent Harness.
        </p>

        <div className="mt-8 grid gap-4 text-left sm:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
            <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">
              Trạng thái Express API (/api/v1/health)
            </p>
            <div className="mt-2 flex items-center gap-2 text-sm font-medium">
              {healthQuery.isPending && <span>Đang kiểm tra kết nối API...</span>}
              {healthQuery.isSuccess && (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>
                    {healthQuery.data.service} v{healthQuery.data.version} —{' '}
                    <strong className="text-emerald-600">{healthQuery.data.status}</strong>
                  </span>
                </>
              )}
              {healthQuery.isError && (
                <>
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  <span>Chưa kết nối được API (chạy npm run dev:backend)</span>
                </>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
            <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">
              Shared Contracts (@cozyarn/contracts)
            </p>
            <p className="mt-2 text-sm">
              Định dạng tiền tệ VND:{' '}
              <strong className="text-[var(--brand-primary)]">{formatVnd(135000)}</strong>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
