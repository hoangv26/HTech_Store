import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import AdminApp from './AdminApp.jsx';
import PoliciesPage from './PoliciesPage.jsx';
import MemberPage from './MemberPage.jsx';
import TradeInPage from './TradeInPage.jsx';

function RootRouter() {
  const [pathname, setPathname] = useState(window.location.pathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (path) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setPathname(path);
    window.scrollTo({ top: 0 });
  };

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return <AdminApp onGoStore={() => navigate('/')} />;
  }

  if (pathname === '/chinh-sach' || pathname.startsWith('/chinh-sach/')) {
    return <PoliciesPage onGoStore={() => navigate('/')} />;
  }

  if (pathname === '/member' || pathname.startsWith('/member/')) {
    return <MemberPage onGoStore={() => navigate('/')} />;
  }

  if (pathname === '/thu-cu' || pathname.startsWith('/thu-cu/')) {
    return <TradeInPage onGoStore={() => navigate('/')} />;
  }

  return <App onGoAdmin={() => navigate('/admin')} />;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RootRouter />
  </StrictMode>
);
