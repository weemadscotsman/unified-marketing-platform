'use client';

import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import LoadingSpinner from './LoadingSpinner';

function tw(...classes: (string | boolean | undefined)[]) {
  return twMerge(clsx(...classes));
}

export function PageLoader() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <div className="relative">
        <div className="absolute inset-0 blur-xl rounded-full bg-gradient-to-r from-violet-500/30 to-purple-600/30" />
        <LoadingSpinner size="lg" />
      </div>
      <div className="flex flex-col items-center gap-1">
        <span className="text-lg font-medium text-white">Loading...</span>
        <span className="text-sm text-slate-500">Please wait a moment</span>
      </div>
    </div>
  );
}

export default PageLoader;
