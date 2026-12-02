import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

import { getTemplate } from './templates';
import { InvitationPage } from './pages/InvitationPage';
import { InvitationRenderer } from './pages/InvitationRenderer';
import { PreviewPage } from './pages/PreviewPage';
import { GuestLinksPage } from './pages/GuestLinksPage';
import { HomePage } from './pages/HomePage';
import { AdminApp } from './pages/admin/AdminApp';
import { NotFound } from './pages/StatusPages';

// Routes
//   /                      -> list of designs (demo links)
//   /demo/<template-id>    -> sample with demo details (send this to customers to choose)
//   /admin                 -> your admin panel
//   /<slug>                -> a customer's invitation   (?prefix=Mr.&name=Perera for personal links)
//   /<slug>/links          -> guest link generator the customer can use
//   /preview               -> used inside the admin panel only
function Router() {
  const parts = window.location.pathname.split('/').filter(Boolean).map(decodeURIComponent);

  if (parts.length === 0) return <HomePage />;
  if (parts[0] === 'admin') return <AdminApp />;
  if (parts[0] === 'preview') return <PreviewPage />;
  if (parts[0] === 'demo') {
    const template = getTemplate(parts[1]);
    return template ? <InvitationRenderer config={template.defaults} preview /> : <NotFound />;
  }
  const slug = parts[0].toLowerCase();
  if (parts[1] === 'links') return <GuestLinksPage slug={slug} />;
  return <InvitationPage slug={slug} />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router />
  </StrictMode>,
);
