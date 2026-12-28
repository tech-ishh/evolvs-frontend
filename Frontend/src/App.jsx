import React, { useEffect, useState, Suspense, lazy } from 'react';
import { enableDevtoolsGuard } from './utils/devtoolsGuard';
import Hero from './components/Hero';
import Onboarding from './components/onboarding/Onboarding';
import LoginPage from './components/auth/LoginPage';
import {
  guardProtectedRoute, startSessionWatcher,
  isTokenExpired, getStoredToken, msUntilExpiry, forceLogout,
} from './services/sessionService.js';
import { adminService } from './services/adminService.js';
import { Redirect } from './utils/navigate.js';
import SkillLoader from './components/shared/SkillLoader.jsx';
import './theme-dark.css';

// ── Lazy pages (downloaded only when opened) ──
const ExploreGems = lazy(() => import('./components/explore/ExploreGems'));
const HomePage = lazy(() => import('./components/home/HomePage'));
const MessagesPage = lazy(() => import('./components/messages/MessagesPage'));
const DiscoverPage = lazy(() => import('./components/discover/DiscoverPage'));
const ProfilePage = lazy(() => import('./components/profile/ProfilePage'));
const ReelsPage = lazy(() => import('./components/reels/ReelPage.jsx'));
const NotificationsPage = lazy(() => import('./components/NotificationsPage/NotificationsPage.jsx'));
const LegalPage = lazy(() => import('./components/legal/LegalPage.jsx'));
const MyPostsViewerPage = lazy(() => import('./components/profile/MyPostsViewerPage.jsx'));
const MyPostFullScreenPage = lazy(() => import('./components/profile/MyPostFullScreenPage.jsx'));
const SearchPage = lazy(() => import('./components/search/SearchPage.jsx'));
const UserProfilePage = lazy(() => import('./components/userProfile/UserProfilePage.jsx'));
const DocumentViewerPage = lazy(() => import('./components/document/DocumentViewerPage.jsx'));
const LearningPage = lazy(() => import('./components/learning/LearningPage.jsx'));
const AboutPage = lazy(() => import('./components/about/AboutPage.jsx'));
const SeriesPage = lazy(() => import('./components/home/SeriesPage.jsx'));
const ConnectionsPage = lazy(() => import('./components/connection/ConnectionsPage.jsx'));
const PublicProfilePage = lazy(() => import('./components/profile/PublicProfilePage.jsx'));
const Report = lazy(() => import('./pages/Report.jsx'));
const SharedPostPage = lazy(() => import('./components/shared/SharedPostPage.jsx'));

// ── Lazy admin pages ──
const AdminLogin = lazy(() => import('./components/admin/AdminLogin.jsx'));
const AdminProtectedRoute = lazy(() => import('./components/admin/AdminProtectedRoute.jsx'));
const Dashboard = lazy(() => import('./components/admin/Dashboard.jsx'));
const UsersManagement = lazy(() => import('./components/admin/UsersManagement.jsx'));
const PostsManagement = lazy(() => import('./components/admin/PostsManagement.jsx'));
const ReportsManagement = lazy(() => import('./components/admin/ReportsManagement.jsx'));
const CommentsManagement = lazy(() => import('./components/admin/CommentsManagement.jsx'));
const ConnectionsManagement = lazy(() => import('./components/admin/ConnectionsManagement.jsx'));
const Analytics = lazy(() => import('./components/admin/Analytics.jsx'));
const Notifications = lazy(() => import('./components/admin/Notifications.jsx'));
const AdminSettings = lazy(() => import('./components/admin/AdminSettings.jsx'));
const Performance = lazy(() => import('./components/admin/Performance.jsx'));
const BookmarkPage = lazy(() => import('./components/bookmark/BookmarkPage.jsx'));

function PageLoader() {
  return <div style={{ minHeight: '100vh' }} aria-busy="true" />;
}
function renderAdminRoute(route) {
  if (route === '/admin/login') {
    if (adminService.isLoggedIn()) return <Redirect to="/admin/dashboard" />;
    return <AdminLogin />;
  }
  if (route === '/admin/dashboard') return <AdminProtectedRoute><Dashboard /></AdminProtectedRoute>;
  if (route === '/admin/users') return <AdminProtectedRoute><UsersManagement /></AdminProtectedRoute>;
  if (route === '/admin/posts') return <PostsManagement />;
  if (route === '/admin/reports') return <ReportsManagement />;
  if (route === '/admin/comments') return <AdminProtectedRoute><CommentsManagement /></AdminProtectedRoute>;
  if (route === '/admin/connections') return <AdminProtectedRoute><ConnectionsManagement /></AdminProtectedRoute>;
  if (route === '/admin/analytics') return <AdminProtectedRoute><Analytics /></AdminProtectedRoute>;
  if (route === '/admin/notifications') return <AdminProtectedRoute><Notifications /></AdminProtectedRoute>;
  if (route === '/admin/performance') return <AdminProtectedRoute><Performance /></AdminProtectedRoute>;
  if (route === '/admin/settings') return <AdminSettings />;
  return <Redirect to="/admin/dashboard" />;
}


function getRoute() {
  return window.location.pathname.replace(/\/+$/, '') || '/';
}
const PUBLIC_ROUTES = ['/', '/login', '/signup', '/terms', '/privacy', '/about'];

function isPublicProfileRoute(route) {
  return /^\/(u|in)\/[^/]+$/.test(route);
}

function isPublicRoute(route) {
  return PUBLIC_ROUTES.includes(route) || isPublicProfileRoute(route);
}
function AppRoutes() {
  const [route, setRoute] = useState(getRoute);
  const [allowed, setAllowed] = useState(false);
  // Devtools guard: only on login and home. Other pages stay inspectable.
  const GUARDED_ROUTES = ['/login', '/home'];

  useEffect(() => {
    if (!GUARDED_ROUTES.includes(route)) return undefined;
    return enableDevtoolsGuard();   // returns a cleanup that removes the listeners
  }, [route]);

  useEffect(() => {
    const sync = () => setRoute(getRoute());
    window.addEventListener('popstate', sync);
    window.addEventListener('navigated', sync);
    window.addEventListener('session-expired', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('navigated', sync);
      window.removeEventListener('session-expired', sync);
    };
  }, []);

  // Auto-logout the moment the token expires, even if the user is idle
  useEffect(() => {
    if (isPublicRoute(route)) return;
    const token = getStoredToken();
    if (!token) return;

    const ms = msUntilExpiry(token);
    if (ms <= 0) { forceLogout(); return; }

    // setTimeout max is ~24.8 days; cap it to be safe
    const timer = setTimeout(() => forceLogout(), Math.min(ms, 2_000_000_000));
    return () => clearTimeout(timer);
  }, [route]);

  // Also re-check when the tab becomes visible again (laptop sleep, etc.)
  useEffect(() => {
    const onVisible = () => {
      if (isPublicRoute(route)) return;
      if (document.visibilityState === 'visible' && getStoredToken() && isTokenExpired()) {
        forceLogout();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [route]);

  // 1. The allowed effect
  useEffect(() => {
    let cancelled = false;

    if (route.startsWith('/admin/')) {
      setAllowed(true);
      return;
    }

    // Public pages, public profiles and onboarding skip the guard
    if (isPublicRoute(route) || route === '/onboarding') {
      setAllowed(true);
      return;
    }

    setAllowed(false);
    guardProtectedRoute().then((ok) => {
      if (!cancelled) setAllowed(ok);
    });

    return () => { cancelled = true; };
  }, [route]);

  useEffect(() => {
    if (window.location.pathname.startsWith('/admin/')) return;
    return startSessionWatcher();
  }, []);
  const shareMatch = window.location.pathname.match(/^\/share\/post\/([^/]+)\/?$/);

  // ── Admin routes — handled independently, before all user route logic ──────
  if (route.startsWith('/admin/')) {
    return renderAdminRoute(route);
  }
  // ──────────────────────────────────────────────────────────────────────────

  // 2. The route guard (replace the old isPublic check)
  if (!allowed) return null;

  const isPublic = isPublicRoute(route);
  if (!isPublic && isTokenExpired()) {
    if (getStoredToken()) { forceLogout(); return null; }
    return <Redirect to="/login" />;
  }

  // Logged-in user visiting /login or /signup
  if ((route === '/login' || route === '/signup') && !isTokenExpired()) {
    return <Redirect to="/home" />;
  }

  // Hash-based routing
  if (route === '/login' || route === '/signup') {
    return <LoginPage />;
  }
  if (route === '/onboarding') {
    return <Onboarding />;
  }

  if (isPublicProfileRoute(route)) {
    const username = decodeURIComponent(route.split('/')[2] || '');
    return <PublicProfilePage username={username} />;
  }

  if (route === '/explore-gems') {
    return <ExploreGems />;
  }

  if (route === '/home') {
    return <HomePage />;
  }

  if (route === '/messages') {
    return <MessagesPage />;
  }

  if (route === '/discover') {
    return <DiscoverPage />;
  }

  if (route === '/learning') {
    return <LearningPage />;
  }

  if (route === '/bookmark') {
    return <BookmarkPage />;
  }

  if (route === '/profile') {
    return <ProfilePage />;
  }

  if (route === '/shortVideo' || route === '/image') {
    return <ReelsPage />;
  }

  if (route === '/notifications') {
    return <NotificationsPage />;
  }
  if (route === '/my-posts') {
    return <MyPostsViewerPage />;
  }
  if (route === '/my-post-view') {
    return <MyPostFullScreenPage />;
  }
  if (route === '/search') {
    return <SearchPage />;
  }
  if (route === '/document') {
    return <DocumentViewerPage />;
  }
  if (route === '/report') {
    return <Report />;
  }
  if (route.startsWith('/profile/')) {
    return <UserProfilePage />;
  }
  if (route.startsWith('/connections/')) {
    return <ConnectionsPage />;
  }
  if (route === '/about') {
    return <AboutPage />;
  }
  if (route.startsWith('/series/')) {
    const seriesId = route.split('/')[2];
    return <SeriesPage seriesId={seriesId} />;
  }
  if (route === '/terms') return <LegalPage type="terms" />;
  if (route === '/privacy') return <LegalPage type="privacy" />;
  if (shareMatch) return <SharedPostPage token={decodeURIComponent(shareMatch[1])} />;
  return <Hero />;
}

export default function App() {
  return (
    <Suspense fallback={<SkillLoader fullPage size="lg" label="Loading Evolvs..." />}>
      <AppRoutes />
    </Suspense>
  );
}