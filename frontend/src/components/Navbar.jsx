import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingCart, Menu, X, Sun, Moon, LogOut, User, Sparkles } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const PUBLIC_NAV = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About Company' },
];

const CAMPUS_NAV = [
  { to: '/campus', label: 'Campus Home', end: true },
  { to: '/campus/classes', label: 'Live Classes' },
  { to: '/campus/resources', label: 'Free Resources' },
  { to: '/campus/tools', label: 'Career Tools' },
  { to: '/campus/store', label: 'Courses & Plans' },
  { to: '/campus/portal', label: 'My Portal' },
];

export default function Navbar() {
  const { user, logout, openAuthModal } = useAuth();
  const { count, setDrawerOpen } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem('praviz_dark') === '1');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('praviz_dark', dark ? '1' : '0');
  }, [dark]);

  const navItems = user ? CAMPUS_NAV : PUBLIC_NAV;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-navy-900/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to={user ? '/campus' : '/'} onClick={() => setMobileOpen(false)}>
          <BrandLogo />
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={Boolean(item.end || item.to === '/')}
              className={({ isActive }) =>
                `px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                  isActive
                    ? 'bg-cyanpvz-500/20 text-cyanpvz-400 border border-cyanpvz-400/30'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {user && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amberpvz-500/15 border border-amberpvz-400/30 text-amberpvz-400 text-[11px] font-extrabold">
              <Sparkles className="w-3 h-3" /> {user.xp || 0} XP
            </span>
          )}

          <button
            onClick={() => setDark((d) => !d)}
            className="p-2 rounded-xl text-slate-300 hover:bg-white/10 hover:text-white transition"
            title="Toggle theme"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user && (
            <button
              onClick={() => setDrawerOpen(true)}
              className="relative p-2 rounded-xl text-slate-200 hover:bg-white/10 transition"
              title="Cart"
            >
              <ShoppingCart className="w-4 h-4" />
              {count > 0 && (
                <span className="absolute -top-1 -right-1 h-5 min-w-[20px] px-1 rounded-full bg-amberpvz-500 text-navy-950 text-[10px] font-extrabold flex items-center justify-center">
                  {count}
                </span>
              )}
            </button>
          )}

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/campus/portal"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 text-white text-xs font-bold hover:bg-white/15 transition"
              >
                <User className="w-3.5 h-3.5 text-cyanpvz-400" />
                {user.name.split(' ')[0]}
              </Link>
              <button
                onClick={handleLogout}
                className="p-2 rounded-xl text-slate-300 hover:bg-rose-500/20 hover:text-rose-300 transition"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <button
                onClick={() => openAuthModal('login')}
                className="px-3.5 py-2 rounded-xl text-slate-200 hover:bg-white/10 text-xs font-bold transition"
              >
                Sign In
              </button>
              <button
                onClick={() => openAuthModal('register')}
                className="px-4 py-2 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 text-xs font-extrabold transition"
              >
                Join Campus
              </button>
            </div>
          )}

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl text-slate-200 hover:bg-white/10"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-navy-950 px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={Boolean(item.end || item.to === '/')}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-xl text-xs font-bold ${
                  isActive ? 'bg-cyanpvz-500/20 text-cyanpvz-400' : 'text-slate-200 hover:bg-white/10'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-2 border-t border-white/10">
            {user ? (
              <button
                onClick={handleLogout}
                className="w-full py-2.5 rounded-xl bg-rose-500/20 text-rose-200 text-xs font-bold"
              >
                Sign Out ({user.name})
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    openAuthModal('login');
                    setMobileOpen(false);
                  }}
                  className="py-2.5 rounded-xl bg-white/10 text-white text-xs font-bold"
                >
                  Sign In
                </button>
                <button
                  onClick={() => {
                    openAuthModal('register');
                    setMobileOpen(false);
                  }}
                  className="py-2.5 rounded-xl bg-amberpvz-500 text-navy-950 text-xs font-extrabold"
                >
                  Register
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
