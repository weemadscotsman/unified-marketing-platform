import LoadingSpinner from '@/components/LoadingSpinner';

export default function Loading() {
  return (
    <div className="flex items-center justify-center min-h-[80vh]">
      <div className="flex flex-col items-center gap-4">
        <LoadingSpinner size="lg" />
        <span className="text-sm text-slate-400">Loading...</span>
      </div>
    </div>
  );
}
