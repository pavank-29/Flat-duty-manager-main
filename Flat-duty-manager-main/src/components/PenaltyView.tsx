'use client';

import React, { useState } from 'react';
import { Penalty, DbMember } from '@/hooks/useAdminData';
import { GlassCard } from './ui/glass-card';
import { ShieldAlert, CheckCircle, Calendar, User, Landmark, HelpCircle, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';

interface PenaltyViewProps {
  penalties: Penalty[];
  isAdminMode: boolean;
  onMarkPaid: (id: string) => void;
  onRemovePenalty: (id: string) => void;
  onResetPenalties: () => void;
  onCreateManualPenalty?: (memberName: string, dutyType: string, amount: number, reason: string) => void;
  dbMembers?: DbMember[];
}

export default function PenaltyView({ penalties, isAdminMode, onMarkPaid, onRemovePenalty, onResetPenalties, onCreateManualPenalty, dbMembers }: PenaltyViewProps) {
  
  // Form State
  const [showForm, setShowForm] = useState(false);
  const [selectedMember, setSelectedMember] = useState('');
  const [dutyType, setDutyType] = useState('Manual Penalty');
  const [amount, setAmount] = useState(50);
  const [reason, setReason] = useState('');

  const activeMembers = dbMembers ? dbMembers.filter(m => m.role === 'member') : [];

  // Calculate summary stats
  const totalCount = penalties.length;
  const unpaidCount = penalties.filter((p) => p.status === 'Unpaid').length;
  const paidCount = penalties.filter((p) => p.status === 'Paid').length;
  
  const totalUnpaidAmount = penalties
    .filter((p) => p.status === 'Unpaid')
    .reduce((sum, p) => sum + p.amount, 0);
    
  const totalPaidAmount = penalties
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + p.amount, 0);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1 }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-8 h-8 text-rose-500" />
            Penalties
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            {isAdminMode 
              ? 'Manage and record payments for flat penalties.' 
              : 'Track the penalty record for missed duties. Administrative mode required to update status.'}
          </p>
        </div>
        {isAdminMode && penalties.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Are you sure you want to clear/reset ALL recorded penalties? This action cannot be undone.")) {
                onResetPenalties();
              }
            }}
            className="flex items-center gap-2 py-2.5 px-5 rounded-xl bg-rose-500 hover:bg-rose-600 active:scale-95 text-white font-bold text-sm transition-all duration-200 shadow-md shadow-rose-500/25 cursor-pointer self-start sm:self-center"
          >
            <XCircle className="w-4 h-4 text-white" /> Reset All Penalties
          </button>
        )}
        {isAdminMode && onCreateManualPenalty && (
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 py-2.5 px-5 rounded-xl bg-indigo-500 hover:bg-indigo-600 active:scale-95 text-white font-bold text-sm transition-all duration-200 shadow-md shadow-indigo-500/25 cursor-pointer self-start sm:self-center"
          >
            + Create Penalty
          </button>
        )}
      </div>

      {isAdminMode && showForm && onCreateManualPenalty && (
        <GlassCard className="p-6 border-indigo-500/20" hoverEffect={false}>
          <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-4">Assign Manual Penalty</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">Member</label>
              <select
                value={selectedMember}
                onChange={(e) => setSelectedMember(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-zinc-900/40 text-sm font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/55"
              >
                <option value="">Select Member</option>
                {activeMembers.map(m => (
                  <option key={m.id || m.name} value={m.name}>{m.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">Duty Type / Category</label>
              <input
                type="text"
                value={dutyType}
                onChange={(e) => setDutyType(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-zinc-900/40 text-sm font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/55"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">Amount (₹)</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-zinc-900/40 text-sm font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/55"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">Reason</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Broke a plate"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-zinc-900/40 text-sm font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/55"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              onClick={() => {
                if (!selectedMember || !reason || amount <= 0) {
                  alert('Please fill out all fields correctly.');
                  return;
                }
                onCreateManualPenalty(selectedMember, dutyType, amount, reason);
                setShowForm(false);
                setSelectedMember('');
                setReason('');
                setAmount(50);
                setDutyType('Manual Penalty');
              }}
              className="py-2.5 px-6 rounded-xl bg-indigo-500 hover:bg-indigo-600 active:scale-95 text-white font-bold text-sm transition-all shadow-md cursor-pointer"
            >
              Assign Penalty
            </button>
          </div>
        </GlassCard>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Penalties */}
        <GlassCard className="bg-gradient-to-br from-indigo-500/5 to-purple-500/5 border-indigo-500/10" hoverEffect={false}>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Total Penalties</p>
              <p className="text-3xl font-black text-slate-800 dark:text-white mt-2">{totalCount}</p>
            </div>
            <div className="p-3 bg-indigo-500/10 rounded-xl">
              <ShieldAlert className="w-6 h-6 text-indigo-500" />
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-2 font-medium">Accumulated missed duty violations</p>
        </GlassCard>

        {/* Unpaid Penalty Card */}
        <GlassCard className="bg-gradient-to-br from-rose-500/5 to-red-500/5 border-rose-500/10" hoverEffect={false}>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-rose-500 uppercase tracking-wider">Unpaid Amount</p>
              <p className="text-3xl font-black text-rose-600 dark:text-rose-400 mt-2">₹{totalUnpaidAmount}</p>
            </div>
            <div className="p-3 bg-rose-500/10 rounded-xl">
              <XCircle className="w-6 h-6 text-rose-500" />
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-2 font-medium">{unpaidCount} unpaid penalties pending payment</p>
        </GlassCard>

        {/* Paid Penalty Card */}
        <GlassCard className="bg-gradient-to-br from-blue-500/5 to-cyan-500/5 border-blue-500/10" hoverEffect={false}>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-blue-500 uppercase tracking-wider">Collected Amount</p>
              <p className="text-3xl font-black text-blue-600 dark:text-blue-400 mt-2">₹{totalPaidAmount}</p>
            </div>
            <div className="p-3 bg-blue-500/10 rounded-xl">
              <CheckCircle className="w-6 h-6 text-blue-500" />
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-2 font-medium">{paidCount} penalties successfully paid</p>
        </GlassCard>
      </div>

      {/* Penalty Cards List */}
      {penalties.length === 0 ? (
        <GlassCard className="text-center py-16 text-slate-400" hoverEffect={false}>
          <CheckCircle className="w-16 h-16 text-emerald-500/30 mx-auto mb-4 animate-pulse" />
          <p className="text-lg font-bold text-slate-700 dark:text-slate-300">Clean Slate!</p>
          <p className="text-sm text-slate-400 mt-1">No violations or penalties have been recorded yet.</p>
        </GlassCard>
      ) : (
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {penalties.slice().reverse().map((p) => {
            const isUnpaid = p.status === 'Unpaid';
            
            return (
              <motion.div 
                key={p.id}
                variants={itemVariants}
                className="h-full"
              >
                <GlassCard 
                  hoverEffect={true}
                  className={`flex flex-col justify-between h-full border transition-all duration-300 ${
                    isUnpaid 
                      ? 'border-rose-500/20 dark:border-rose-500/30 hover:border-rose-500/40 shadow-[0_0_15px_rgba(244,63,94,0.02)]' 
                      : 'border-blue-500/20 dark:border-blue-500/30 hover:border-blue-500/40 shadow-[0_0_15px_rgba(59,130,246,0.02)]'
                  }`}
                >
                  <div className="space-y-4">
                    {/* Top Row: Status Badge & Amount */}
                    <div className="flex items-center justify-between">
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider border ${
                        isUnpaid 
                          ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20' 
                          : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
                      }`}>
                        {isUnpaid ? (
                          <>
                            <XCircle className="w-3.5 h-3.5" />
                            Unpaid
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-3.5 h-3.5" />
                            Paid
                          </>
                        )}
                      </span>
                      
                      <span className={`text-2xl font-black tracking-tight ${isUnpaid ? 'text-rose-600 dark:text-rose-400' : 'text-blue-600 dark:text-blue-400'}`}>
                        ₹{p.amount}
                      </span>
                    </div>

                    {/* Member Name */}
                    <div className="flex items-center gap-3">
                      <div className={`p-2.5 rounded-xl ${isUnpaid ? 'bg-rose-500/10 text-rose-500' : 'bg-blue-500/10 text-blue-500'}`}>
                        <User className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Member Name</p>
                        <p className="text-xl font-extrabold text-slate-800 dark:text-white mt-0.5">{p.memberName}</p>
                      </div>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-white/5 text-sm">
                      <div>
                        <p className="text-xs text-slate-400 font-medium">Duty Type</p>
                        <p className="font-bold text-slate-700 dark:text-slate-300 mt-0.5">{p.dutyType}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 font-medium">Date of Violation</p>
                        <p className="font-bold text-slate-700 dark:text-slate-300 mt-0.5 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {p.date}
                        </p>
                      </div>
                    </div>

                    {/* Reason */}
                    <div className="bg-slate-50 dark:bg-zinc-900/50 p-3 rounded-xl border border-slate-100 dark:border-white/5 text-xs">
                      <span className="text-slate-400 font-semibold uppercase tracking-wider block text-[10px]">Reason for Penalty</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300 mt-1 block">{p.reason}</span>
                    </div>
                  </div>

                  {/* Bottom Area: Action button or Payment Date */}
                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/5 flex flex-col justify-end">
                    {!isUnpaid && p.paymentDate && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                        <Landmark className="w-4 h-4 shrink-0" />
                        <span>Setted Payment Date: <span className="font-bold">{p.paymentDate}</span></span>
                      </div>
                    )}

                    {isUnpaid && (
                      <>
                        {isAdminMode ? (
                          <div className="flex gap-2 w-full">
                            <button
                              onClick={() => {
                                if (window.confirm("Are you sure you want to permanently remove this penalty?")) {
                                  onRemovePenalty(p.id);
                                }
                              }}
                              className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-200 dark:bg-white/10 hover:bg-rose-500 hover:text-white dark:hover:bg-rose-500 text-slate-700 dark:text-slate-300 font-bold text-sm transition-all duration-200 cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" /> Remove
                            </button>
                            <button
                              onClick={() => onMarkPaid(p.id)}
                              className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-500 hover:bg-blue-600 active:scale-98 text-white font-bold text-sm transition-all duration-200 shadow-md shadow-blue-500/20 cursor-pointer"
                            >
                              <CheckCircle className="w-4 h-4" /> Mark Paid
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 bg-rose-500/5 p-3 rounded-xl border border-rose-500/10 font-semibold">
                            <HelpCircle className="w-4 h-4 shrink-0" />
                            <span>Awaiting Admin action to confirm payment</span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </GlassCard>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}
