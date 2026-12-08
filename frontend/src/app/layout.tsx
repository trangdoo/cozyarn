import { Outlet } from 'react-router-dom';
import { AgentWidget } from '@/components/AgentWidget';
import { BackToTop } from '@/components/BackToTop';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';

export function AppLayout() {
  return (
    <>
      <main className="home-page">
        <SiteHeader />
        <Outlet />
        <SiteFooter />
      </main>
      <BackToTop />
      <AgentWidget />
    </>
  );
}
