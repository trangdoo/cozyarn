import { Palette, ShoppingBag } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import { useTheme } from './providers';

export function AppLayout() {
  const { theme, cycleTheme } = useTheme();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <ShoppingBag className="h-5 w-5 text-[var(--brand-primary)]" />
            <span>CozyYarn V3</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium sm:flex">
            <Link to="/" className="hover:text-[var(--brand-primary)]">
              Trang chủ
            </Link>
            <a
              href="/api/v1/docs"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--brand-primary)]"
            >
              OpenAPI Docs
            </a>
          </nav>

          <button
            type="button"
            onClick={cycleTheme}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium hover:border-[var(--brand-primary)]"
          >
            <Palette className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
            <span className="capitalize">{theme}</span>
          </button>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-6 text-center text-xs text-[var(--text-muted)]">
        CozyYarn V3 — Phương án C (React/Vite SPA + Express + MySQL Raw SQL)
      </footer>
    </div>
  );
}
