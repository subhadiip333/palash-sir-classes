import React from 'react';

export const SkeletonCardGrid: React.FC<{ count?: number }> = ({ count = 3 }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 animate-pulse"
      >
        <div className="flex items-center justify-between">
          <div className="h-5 w-24 bg-slate-200 rounded-md" />
          <div className="h-4 w-14 bg-slate-100 rounded-full" />
        </div>
        <div className="space-y-2">
          <div className="h-5 w-3/4 bg-slate-200 rounded" />
          <div className="h-3.5 w-full bg-slate-100 rounded" />
        </div>
        <div className="pt-3 border-t border-slate-100 flex justify-between">
          <div className="h-4 w-24 bg-slate-100 rounded" />
          <div className="h-4 w-16 bg-slate-100 rounded" />
        </div>
      </div>
    ))}
  </div>
);

export const SkeletonTableRows: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 5,
  cols = 5,
}) => (
  <div className="p-5 space-y-3 animate-pulse">
    {Array.from({ length: rows }).map((_, rIdx) => (
      <div key={rIdx} className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }).map((__, cIdx) => (
          <div key={cIdx} className="h-4 bg-slate-100 rounded" />
        ))}
      </div>
    ))}
  </div>
);
