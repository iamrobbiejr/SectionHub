import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Megaphone,
  HandCoins,
  Users,
  CalendarCheck,
  FileText,
  LogOut,
  Menu,
  X,
  Bell,
  User,
  Wallet,
  ShieldAlert
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export default function Layout({ children }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Announcements', path: '/announcements', icon: Megaphone },
    { name: 'Contributions', path: '/contributions', icon: HandCoins },
    { name: 'Fund Accounts', path: '/accounts', icon: Wallet },
    { name: 'Midweek Hub', path: '/midweek', icon: CalendarCheck },
    { name: 'Attendance', path: '/attendance', icon: Users },
    { name: 'Members', path: '/members', icon: Users },
    { name: 'Staff Management', path: '/staff', icon: ShieldAlert, adminOnly: true },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside
        className={cn(
          "bg-primary text-white w-64 fixed inset-y-0 left-0 z-50 transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static",
          !isSidebarOpen && "-translate-x-full"
        )}
      >
        <div className="h-full flex flex-col">
          <div className="p-6 flex items-center gap-3">
            <div className="w-10 h-10 bg-secondary rounded-xl flex items-center justify-center shadow-lg">
              <span className="font-bold text-xl">S</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight">SectionHub</h1>
          </div>

          <nav className="flex-1 px-4 py-6 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
                  isActive
                    ? "bg-white text-primary shadow-lg"
                    : "text-blue-100 hover:bg-white/10 hover:text-white",
                  item.adminOnly && !user && "hidden"
                )}
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">{item.name}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="glass-header h-16 px-6 flex items-center justify-between">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            {isSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          <div className="flex-1 lg:flex items-center justify-between gap-4 px-4">
            <div className="hidden lg:block">
              <p className="text-sm text-slate-500 font-medium tracking-tight">Welcome to SectionHub</p>
              <h2 className="text-[10px] text-slate-400 capitalize font-black uppercase tracking-widest">{user?.email?.split('@')[0] || 'Guest Visitor'}</h2>
            </div>

            <div className="flex items-center gap-4">
              <button className="p-2 text-slate-400 hover:text-primary transition-colors relative">
                <Bell className="w-5 h-5" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-secondary rounded-full border-2 border-white"></span>
              </button>
              <div className="h-8 w-[1px] bg-slate-200"></div>
              {!user ? (
                <NavLink to="/login" className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg hover:bg-secondary hover:text-white transition-all text-sm font-medium">
                  <User className="w-4 h-4" />
                  Admin Login
                </NavLink>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white text-xs font-black uppercase shadow-inner">
                    {user.email[0]}
                  </div>
                  <button
                    onClick={handleLogout}
                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all flex items-center gap-2 group"
                    title="Logout"
                  >
                    <LogOut className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    <span className="hidden md:block text-xs font-bold">Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-10">
          <div className="max-w-7xl mx-auto animate-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
