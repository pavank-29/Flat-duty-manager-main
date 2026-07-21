'use client';

import { useState, useEffect } from 'react';
import { DutySettings } from '@/utils/dutyEngine';
import { GlassCard } from './ui/glass-card';
import { Settings as SettingsIcon, Save, Calendar, HelpCircle, Lock, Unlock, ShieldAlert, CheckCircle2, AlertCircle } from 'lucide-react';
import { startOfWeek, format } from 'date-fns';

interface SettingsViewProps {
  settings: DutySettings;
  onSaveSettings: (settings: DutySettings) => void;
  // Admin additions
  isAdminMode: boolean;
  adminPin: string;
  onChangePin: (newPin: string) => void;
  penaltyAmount: number;
  onChangePenaltyAmount: (amount: number) => void;
  onUnlockAdmin: () => void;
  currentUser: { name: string; role: 'admin' | 'member' } | null;
  onChangePassword: (newPassword: string) => Promise<{ success: boolean; error?: string }>;
}

export default function SettingsView({
  settings,
  onSaveSettings,
  isAdminMode,
  adminPin,
  onChangePin,
  penaltyAmount,
  onChangePenaltyAmount,
  onUnlockAdmin,
  currentUser,
  onChangePassword,
}: SettingsViewProps) {
  const [cleaningStart, setCleaningStart] = useState<string>(settings.cleaningStartSunday);
  const [nightStart, setNightStart] = useState<string>(settings.nightTiffinStartDate);
  const [morningStart, setMorningStart] = useState<string>(settings.morningTiffinStartDate);
  
  // Admin settings local form state
  const [pin, setPin] = useState<string>(adminPin);
  const [amount, setAmount] = useState<number>(penaltyAmount);
  
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [pinError, setPinError] = useState<string>('');

  // Password update form state
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [passwordError, setPasswordError] = useState<string>('');
  const [passwordSuccess, setPasswordSuccess] = useState<string>('');
  const [isPasswordLoading, setIsPasswordLoading] = useState<boolean>(false);

  // Keep admin local fields updated if the props change
  useEffect(() => {
    setPin(adminPin);
  }, [adminPin]);

  useEffect(() => {
    setAmount(penaltyAmount);
  }, [penaltyAmount]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');

    // If admin settings are editable, validate
    if (isAdminMode) {
      if (!pin.trim()) {
        setPinError('Password/PIN cannot be empty');
        return;
      }
      
      onChangePin(pin);
      onChangePenaltyAmount(Number(amount));
    }

    // Ensure cleaning rotation starts on a Sunday. If not, auto-calculate the start of that week (Sunday).
    const parsedCleanDate = new Date(cleaningStart);
    const cleanSunday = startOfWeek(parsedCleanDate, { weekStartsOn: 0 });
    const formattedCleanSunday = format(cleanSunday, 'yyyy-MM-dd');

    const updated: DutySettings = {
      cleaningStartSunday: formattedCleanSunday,
      nightTiffinStartDate: nightStart,
      morningTiffinStartDate: morningStart,
    };

    onSaveSettings(updated);

    // If the input date wasn't a Sunday, sync our input box with the corrected Sunday
    if (formattedCleanSunday !== cleaningStart) {
      setCleaningStart(formattedCleanSunday);
    }

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
          <SettingsIcon className="w-8 h-8 text-indigo-500" />
          Settings
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
          {currentUser?.role === 'admin'
            ? 'Configure calendar start dates, penalty amounts, and change your password credentials.'
            : 'Update account password credentials.'}
        </p>
      </div>

      {/* 1. Account Password Card (Visible to all logged-in users) */}
      <GlassCard className="border-indigo-500/15" hoverEffect={false}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setPasswordError('');
            setPasswordSuccess('');

            if (!newPassword.trim()) {
              setPasswordError('Password cannot be empty.');
              return;
            }

            if (newPassword !== confirmPassword) {
              setPasswordError('Passwords do not match.');
              return;
            }

            setIsPasswordLoading(true);
            try {
              const res = await onChangePassword(newPassword);
              if (res.success) {
                setPasswordSuccess('Password updated successfully!');
                setNewPassword('');
                setConfirmPassword('');
              } else {
                setPasswordError(res.error || 'Failed to update password.');
              }
            } catch {
              setPasswordError('An unexpected error occurred.');
            } finally {
              setIsPasswordLoading(false);
            }
          }}
          className="space-y-6"
        >
          <div className="space-y-4">
            <h3 className="text-lg font-extrabold text-slate-800 dark:text-zinc-200 border-b border-slate-100 dark:border-white/5 pb-2">
              Change Account Password
            </h3>
            <p className="text-xs text-slate-400 dark:text-slate-500">
              Update password credentials for your user account: <span className="font-extrabold text-indigo-500">{currentUser?.name}</span> ({currentUser?.role})
            </p>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="block w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-md text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">Confirm Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="block w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-md text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm"
              />
            </div>
          </div>

          {passwordError && (
            <div className="p-3 text-xs bg-rose-500/10 border border-rose-500/25 rounded-xl text-rose-500 font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4" /> {passwordError}
            </div>
          )}

          {passwordSuccess && (
            <div className="p-3 text-xs bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-emerald-500 font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {passwordSuccess}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isPasswordLoading}
              className="flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 disabled:from-indigo-500/50 disabled:to-purple-600/50 text-white font-bold text-xs uppercase transition-all duration-200 shadow-md shadow-indigo-500/20 active:scale-95 cursor-pointer"
            >
              {isPasswordLoading ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </GlassCard>

      {/* 2. Rota Configurations (Admin Only) */}
      {currentUser?.role === 'admin' && (
        <GlassCard className="border-indigo-500/15" hoverEffect={false}>
          <form onSubmit={handleSave} className="space-y-6">
            {/* Section 1: Rota Configs */}
            <div className="space-y-6">
              <h3 className="text-lg font-extrabold text-slate-800 dark:text-zinc-200 border-b border-slate-100 dark:border-white/5 pb-2">
                Duty Rotas Dates
              </h3>
              
              {/* Cleaning Start Sunday */}
              <div className="space-y-2">
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300">
                  Cleaning Rotation Start Sunday
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <input
                    type="date"
                    required
                    value={cleaningStart}
                    onChange={(e) => setCleaningStart(e.target.value)}
                    className="block w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-md text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer"
                  />
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 flex items-start gap-1">
                  <HelpCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    Select the Sunday date for Week 1 duties. snapped to the preceding Sunday if not.
                  </span>
                </p>
              </div>

              {/* Morning Tiffin Start Date */}
              <div className="space-y-2">
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300">
                  Morning Tiffin Start Date
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <input
                    type="date"
                    required
                    value={morningStart}
                    onChange={(e) => setMorningStart(e.target.value)}
                    className="block w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-md text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer"
                  />
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  Starting date for Morning Tiffin collector rotation (repeats among active morning members).
                </p>
              </div>

              {/* Night Tiffin Start Date */}
              <div className="space-y-2">
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300">
                  Night Tiffin Start Date
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <input
                    type="date"
                    required
                    value={nightStart}
                    onChange={(e) => setNightStart(e.target.value)}
                    className="block w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-md text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer"
                  />
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  Starting date for Night Tiffin collector rotation (repeats among active night members).
                </p>
              </div>
            </div>

            {/* Section 2: Secure Admin Settings */}
            <div className="space-y-6 pt-4 border-t border-slate-200/50 dark:border-white/5 relative">
              <h3 className="text-lg font-extrabold text-slate-800 dark:text-zinc-200 flex items-center gap-2">
                {isAdminMode ? <Unlock className="w-5 h-5 text-emerald-500" /> : <Lock className="w-5 h-5 text-rose-500" />}
                Administrative Settings
              </h3>

              {!isAdminMode ? (
                /* Locked Settings overlay */
                <div className="p-5 rounded-2xl bg-rose-500/5 border border-rose-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 text-rose-500 shrink-0 mt-0.5 animate-pulse" />
                    <div>
                      <p className="text-sm font-bold text-slate-800 dark:text-white">Admin Settings Protected</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Please unlock the Admin Panel to configure PIN and penalty values.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onUnlockAdmin}
                    className="flex items-center gap-1.5 py-2 px-4 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs transition-all duration-150 shadow-md shadow-indigo-500/10 cursor-pointer self-start sm:self-center"
                  >
                    <Lock className="w-3.5 h-3.5" /> Unlock Settings
                  </button>
                </div>
              ) : (
                /* Editable Admin Settings form */
                <div className="space-y-4">
                  {/* PIN Code / Admin Password */}
                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300">
                      Admin Password
                    </label>
                    <input
                      type="text"
                      value={pin}
                      onChange={(e) => {
                        setPin(e.target.value);
                        setPinError('');
                      }}
                      placeholder="Admin@8767"
                      className="block w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-md text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                    {pinError && (
                      <p className="text-xs text-rose-500 font-bold">{pinError}</p>
                    )}
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      Configure the password to access administrative functions.
                    </p>
                  </div>

                  {/* Default Penalty Amount */}
                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300">
                      Default Penalty Amount (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={amount}
                      onChange={(e) => setAmount(Number(e.target.value))}
                      placeholder="100"
                      className="block w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-md text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      Set the default monetary fine when duties are marked as missed.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Action Row */}
            <div className="flex items-center gap-4 pt-4 border-t border-slate-200/50 dark:border-white/5">
              <button
                type="submit"
                className="flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-indigo-500 hover:bg-indigo-600 active:scale-95 text-white font-bold text-sm transition-all duration-200 shadow-md shadow-indigo-500/20 cursor-pointer"
              >
                <Save className="w-4 h-4" /> Save Configurations
              </button>

              {saveSuccess && (
                <span className="text-emerald-500 dark:text-emerald-400 font-bold text-sm animate-pulse">
                  Settings saved successfully!
                </span>
              )}
            </div>
          </form>
        </GlassCard>
      )}
    </div>
  );
}
