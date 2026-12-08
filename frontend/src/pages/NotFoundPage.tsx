import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <h1 className="text-4xl font-bold text-[var(--brand-primary)]">404</h1>
      <p className="mt-2 text-sm text-[var(--text-muted)]">Trang bạn tìm không tồn tại.</p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-full bg-[var(--brand-primary)] px-6 py-2.5 text-sm font-semibold text-white"
      >
        Về trang chủ
      </Link>
    </div>
  );
}
