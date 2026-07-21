'use client';

import React, { useState } from 'react';
import { ThemeProvider } from '@/components/ThemeProvider';
import ThemeToggle from '@/components/ThemeToggle';
import { useSettings } from '@/hooks/useSettings';
import { useAdminData } from '@/hooks/useAdminData';
import Dashboard from '@/components/Dashboard';
import CalendarView from '@/components/CalendarView';
import TimelineView from '@/components/TimelineView';
import WeekView from '@/components/WeekView';
import SearchView from '@/components/SearchView';
import StatsView from '@/components/StatsView';
import PenaltyView from '@/components/PenaltyView';
import AdminPanel from '@/components/AdminPanel';
import SettingsView from '@/components/SettingsView';
import LoginView from '@/components/LoginView';

import {
  LayoutDashboard,
  Calendar,
  Clock,
  CalendarDays,
  Search,
  BarChart3,
  ShieldAlert,
  Lock,
  Settings,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/utils/cn';

type ViewType = 'dashboard' | 'calendar' | 'timeline' | 'week' | 'search' | 'stats' | 'penalties' | 'admin' | 'settings';

interface NavItem {
  id: ViewType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'timeline', label: 'Timeline', icon: Clock },
  { id: 'week', label: 'Week View', icon: CalendarDays },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'stats', label: 'Statistics', icon: BarChart3 },
  { id: 'penalties', label: 'Penalties', icon: ShieldAlert },
  { id: 'admin', label: 'Admin Panel', icon: Lock },
  { id: 'settings', label: 'Settings', icon: Settings },
];


function AppContent() {
  const [activeView, setActiveView] = useState<ViewType>('dashboard');
  const { settings, saveSettings, isLoaded } = useSettings();
  const adminData = useAdminData();

  const filteredNavItems = NAV_ITEMS.filter(item => {
    if (item.id === 'admin') {
      return adminData.currentUser?.role === 'admin';
    }
    return true;
  });

  const renderActiveView = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard settings={settings} onNavigate={(view) => setActiveView(view as ViewType)} dutyStatuses={adminData.dutyStatuses} currentUser={adminData.currentUser} dbMembers={adminData.dbMembers} />;
      case 'calendar':
        return <CalendarView settings={settings} dbMembers={adminData.dbMembers} />;
      case 'timeline':
        return <TimelineView settings={settings} dbMembers={adminData.dbMembers} dutyStatuses={adminData.dutyStatuses} toggleDutyStatus={adminData.toggleDutyStatus} currentUser={adminData.currentUser} />;
      case 'week':
        return <WeekView settings={settings} dbMembers={adminData.dbMembers} dutyStatuses={adminData.dutyStatuses} toggleDutyStatus={adminData.toggleDutyStatus} currentUser={adminData.currentUser} />;
      case 'search':
        return <SearchView settings={settings} dutyStatuses={adminData.dutyStatuses} dbMembers={adminData.dbMembers} />;
      case 'stats':
        return <StatsView settings={settings} penalties={adminData.penalties} dutyStatuses={adminData.dutyStatuses} dbMembers={adminData.dbMembers} />;
      case 'penalties':
        return (
          <PenaltyView
            penalties={adminData.penalties}
            isAdminMode={adminData.isAdminMode}
            onMarkPaid={adminData.markPenaltyPaid}
            onRemovePenalty={adminData.removePenalty}
            onResetPenalties={adminData.resetAllPenalties}
            onCreateManualPenalty={adminData.createManualPenalty}
            dbMembers={adminData.dbMembers}
          />
        );
      case 'admin':
        return (
          <AdminPanel
            settings={settings}
            penalties={adminData.penalties}
            dutyStatuses={adminData.dutyStatuses}
            adminLogs={adminData.adminLogs}
            isAdminMode={adminData.isAdminMode}
            verifyPin={adminData.verifyPin}
            lockAdminMode={adminData.lockAdminMode}
            markDutyCompleted={adminData.markDutyCompleted}
            markDutyMissed={adminData.markDutyMissed}
            removePenalty={adminData.removePenalty}
            resetAllPenalties={adminData.resetAllPenalties}
            dbMembers={adminData.dbMembers}
            createMember={adminData.createMember}
            deleteMember={adminData.deleteMember}
          />
        );
      case 'settings':
        return (
          <SettingsView
            settings={settings}
            onSaveSettings={saveSettings}
            isAdminMode={adminData.isAdminMode}
            adminPin={adminData.adminPin}
            onChangePin={adminData.changePin}
            penaltyAmount={adminData.penaltyAmount}
            onChangePenaltyAmount={adminData.changePenaltyAmount}
            onUnlockAdmin={() => setActiveView('admin')}
            currentUser={adminData.currentUser}
            onChangePassword={adminData.changePassword}
          />
        );
    }
  };

  if (!isLoaded || !adminData.isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold tracking-wider text-indigo-300 uppercase animate-pulse">
            Loading Flat Duty Manager...
          </p>
        </div>
      </div>
    );
  }

  if (!adminData.currentUser) {
    return <LoginView onLogin={adminData.login} />;
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gradient-to-br from-slate-50 via-slate-100 to-indigo-50/50 dark:from-zinc-950 dark:via-zinc-900 dark:to-indigo-950/20 text-slate-800 dark:text-zinc-200 transition-colors duration-300">
      
      {/* Desktop Sidebar Navigation */}
      <aside className="hidden md:flex flex-col justify-between w-64 shrink-0 bg-white/70 dark:bg-zinc-950/70 border-r border-slate-200/50 dark:border-white/5 backdrop-blur-xl">
        <div className="p-6 space-y-8">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-slate-900 to-indigo-900 dark:from-white dark:to-indigo-200 bg-clip-text text-transparent">
              Flat Duty
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {filteredNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all duration-200 cursor-pointer',
                    isActive
                      ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/15'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-zinc-200 hover:bg-slate-100/50 dark:hover:bg-white/5'
                  )}
                >
                  <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-white' : 'text-slate-400')} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Profile and Sign Out */}
        {adminData.currentUser && (
          <div className="p-6 border-t border-slate-200/50 dark:border-white/5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-indigo-500/10 flex items-center justify-center font-black text-indigo-500 text-sm">
                {adminData.currentUser.name.charAt(0)}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-700 dark:text-zinc-300 truncate max-w-[120px]">
                  {adminData.currentUser.name}
                </span>
                <span className="text-[10px] text-slate-400 capitalize">
                  {adminData.currentUser.role}
                </span>
              </div>
            </div>
            <button
              onClick={adminData.logout}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/5 border border-transparent hover:border-rose-500/10 transition-all duration-200 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        )}

        {/* Sidebar Footer with ThemeToggle */}
        <div className="p-6 border-t border-slate-200/50 dark:border-white/5 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-xs font-bold text-slate-400">Appearance</span>
            <span className="text-[10px] text-slate-500">Light / Dark theme</span>
          </div>
          <ThemeToggle />
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden flex items-center justify-between px-6 py-4 bg-white/70 dark:bg-zinc-950/70 border-b border-slate-200/50 dark:border-white/5 backdrop-blur-xl shrink-0 sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">
            Flat Duty
          </span>
        </div>
        <div className="flex items-center gap-4">
          {adminData.currentUser && (
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-indigo-500/10 flex items-center justify-center font-bold text-indigo-500 text-[10px]">
                {adminData.currentUser.name.charAt(0)}
              </div>
              <button
                onClick={adminData.logout}
                className="text-[10px] font-extrabold text-rose-500 hover:text-rose-600 bg-rose-500/5 px-2 py-1 rounded-lg border border-rose-500/10 cursor-pointer"
              >
                Logout
              </button>
            </div>
          )}
          <ThemeToggle />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto pb-24 md:pb-10">
        <div className="max-w-7xl mx-auto">
          {renderActiveView()}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl border-t border-slate-200/50 dark:border-white/5 px-4 py-2 flex overflow-x-auto gap-2 justify-start scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {filteredNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={cn(
                'flex flex-col items-center gap-1 py-1.5 px-2 rounded-xl transition-all duration-200 cursor-pointer shrink-0 min-w-[60px]',
                isActive ? 'text-indigo-500 dark:text-indigo-400 font-extrabold scale-105' : 'text-slate-400'
              )}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-[9px] tracking-tight">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>

    </div>
  );
}

export default function RootPage() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
