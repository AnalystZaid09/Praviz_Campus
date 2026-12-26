import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import AuthModal from './components/AuthModal';
import WhatsAppButton from './components/WhatsAppButton';
import RouteSeo from './components/RouteSeo';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import CampusHomePage from './pages/CampusHomePage';
import StorePage from './pages/StorePage';
import ResourcesPage from './pages/ResourcesPage';
import ToolsPage from './pages/ToolsPage';
import DashboardPage from './pages/DashboardPage';
import CoursePlayerPage from './pages/CoursePlayerPage';
import LiveClassesPage from './pages/LiveClassesPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminPage from './pages/AdminPage';

function SiteLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-slate-100">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <WhatsAppButton />
      <CartDrawer />
      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <RouteSeo />
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              {/* Separate Dedicated Admin Console (No Student Navbar/Footer) */}
              <Route path="/admin-console/login" element={<AdminLoginPage />} />
              <Route
                path="/admin-console"
                element={
                  <ProtectedRoute requireStaff>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />

              {/* Public Company Website & Authenticated Campus Website */}
              <Route element={<SiteLayout />}>
                {/* Public routes */}
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />

                {/* Authenticated main campus routes (Free tier + Paid course gating) */}
                <Route
                  path="/campus"
                  element={
                    <ProtectedRoute>
                      <CampusHomePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/campus/resources"
                  element={
                    <ProtectedRoute>
                      <ResourcesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/campus/tools"
                  element={
                    <ProtectedRoute>
                      <ToolsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/campus/store"
                  element={
                    <ProtectedRoute>
                      <StorePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/campus/courses/:courseId"
                  element={
                    <ProtectedRoute>
                      <CoursePlayerPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/campus/classes"
                  element={
                    <ProtectedRoute>
                      <LiveClassesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/campus/portal"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />

                {/* Clean redirects from legacy paths */}
                <Route path="/store" element={<Navigate to="/campus/store" replace />} />
                <Route path="/resources" element={<Navigate to="/campus/resources" replace />} />
                <Route path="/tools" element={<Navigate to="/campus/tools" replace />} />
                <Route path="/dashboard" element={<Navigate to="/campus/portal" replace />} />
                <Route path="/admin" element={<Navigate to="/admin-console" replace />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
