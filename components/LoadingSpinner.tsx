'use client';

import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

type SpinnerSize = 'sm' | 'md' | 'lg';

interface LoadingSpinnerProps {
  size?: SpinnerSize;
  label?: string;
  className?: string;
}

const sizeClasses: Record<SpinnerSize, string> = {
  sm: 'w-5 h-5 border-2',
  md: 'w-8 h-8 border-2',
  lg: 'w-12 h-12 border-3'
};

const iconSizeClasses: Record<SpinnerSize, string> = {
  sm: 'w-3 h-3',
  md: 'w-4 h-4',
  lg: 'w-5 h-5'
};

function tw(...classes: (string | boolean | undefined)[]) {
  return twMerge(clsx(...classes));
}

export function LoadingSpinner({ size = 'md', label, className }: LoadingSpinnerProps) {
  return (
    <div className={tw('flex flex-col items-center gap-3', className)}>
      <div
        className={tw(
          'relative rounded-full',
          'bg-gradient-to-r from-violet-500/20 to-purple-600/20',
          sizeClasses[size]
        )}
      >
        <div
          className={tw(
            'absolute inset-0 rounded-full',
            'bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500',
            'animate-spin'
          )}
          style={{
            animationDuration: '1s',
            animationTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)'
          }}
        />
        <div
          className={tw(
            'absolute inset-1 rounded-full',
            'bg-slate-900'
          )}
        />
        <div
          className={tw(
            'absolute inset-0 rounded-full',
            'bg-gradient-to-r from-transparent via-white/20 to-transparent',
            'animate-spin'
          )}
          style={{
            animationDuration: '1.5s',
            animationTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)'
          }}
        />
      </div>
      {label && (
        <span className="text-sm text-slate-400 font-medium">{label}</span>
      )}
    </div>
  );
}

export default LoadingSpinner;
