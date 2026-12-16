import React from 'react';

interface CardProps {
  className?: string;
  hoverable?: boolean;
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ className = '', hoverable = false, children }) => (
  <div
    className={`bg-white rounded-xl border border-slate-200/90 shadow-subtle ${
      hoverable ? 'transition-all duration-150 hover:border-slate-300 hover:shadow-elevated' : ''
    } ${className}`}
  >
    {children}
  </div>
);

export const CardHeader: React.FC<{ className?: string; children: React.ReactNode }> = ({
  className = '',
  children,
}) => (
  <div className={`px-5 py-4 border-b border-slate-100 ${className}`}>{children}</div>
);

export const CardContent: React.FC<{ className?: string; children: React.ReactNode }> = ({
  className = '',
  children,
}) => <div className={`p-5 ${className}`}>{children}</div>;
