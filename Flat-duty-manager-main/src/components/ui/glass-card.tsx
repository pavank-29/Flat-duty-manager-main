'use client';

import React from 'react';
import { cn } from '@/utils/cn'; // We will create this utility
import { motion, HTMLMotionProps } from 'framer-motion';

interface GlassCardProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  className?: string;
  glowColor?: 'green' | 'blue' | 'orange' | 'purple' | 'none';
  hoverEffect?: boolean;
}

export function GlassCard({
  children,
  className,
  glowColor = 'none',
  hoverEffect = true,
  ...props
}: GlassCardProps) {
  const glowStyles = {
    green: 'shadow-[0_0_20px_rgba(34,197,94,0.15)] hover:shadow-[0_0_30px_rgba(34,197,94,0.25)] border-emerald-500/20 dark:border-emerald-500/30',
    blue: 'shadow-[0_0_20px_rgba(59,130,246,0.15)] hover:shadow-[0_0_30px_rgba(59,130,246,0.25)] border-blue-500/20 dark:border-blue-500/30',
    orange: 'shadow-[0_0_20px_rgba(249,115,22,0.15)] hover:shadow-[0_0_30px_rgba(249,115,22,0.25)] border-orange-500/20 dark:border-orange-500/30',
    purple: 'shadow-[0_0_20px_rgba(168,85,247,0.15)] hover:shadow-[0_0_30px_rgba(168,85,247,0.25)] border-purple-500/20 dark:border-purple-500/30',
    none: 'shadow-lg border-slate-200/50 dark:border-white/5 shadow-slate-100/50 dark:shadow-black/20',
  };

  return (
    <motion.div
      whileHover={hoverEffect ? { y: -4, transition: { duration: 0.2 } } : undefined}
      className={cn(
        'relative bg-white/70 dark:bg-zinc-950/70 backdrop-blur-xl border rounded-2xl p-6 transition-all duration-200 overflow-hidden',
        glowStyles[glowColor],
        className
      )}
      {...props}
    >
      {/* Dynamic glow spot in the corner */}
      {glowColor !== 'none' && (
        <div
          className={cn(
            'absolute -top-12 -right-12 w-24 h-24 rounded-full blur-2xl opacity-20 transition-opacity duration-300 pointer-events-none',
            glowColor === 'green' && 'bg-green-500',
            glowColor === 'blue' && 'bg-blue-500',
            glowColor === 'orange' && 'bg-orange-500',
            glowColor === 'purple' && 'bg-purple-500'
          )}
        />
      )}
      {children}
    </motion.div>
  );
}
