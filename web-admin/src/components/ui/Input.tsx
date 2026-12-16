import React from 'react';

const baseFieldClass =
  'w-full bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-150 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 disabled:bg-slate-50 disabled:text-slate-500';

interface FieldLabelProps {
  label?: string;
  hint?: string;
  required?: boolean;
}

const FieldLabel: React.FC<FieldLabelProps> = ({ label, required }) => {
  if (!label) return null;
  return (
    <label className="block text-xs font-medium text-slate-700 mb-1.5">
      {label}
      {required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
  );
};

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  hint,
  leftIcon,
  required,
  className = '',
  ...props
}) => (
  <div>
    <FieldLabel label={label} required={required} />
    <div className="relative">
      {leftIcon && (
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
          {leftIcon}
        </div>
      )}
      <input
        required={required}
        className={`${baseFieldClass} h-9 ${leftIcon ? 'pl-9 pr-3' : 'px-3'} ${className}`}
        {...props}
      />
    </div>
    {hint && <p className="text-[11px] text-slate-500 mt-1">{hint}</p>}
  </div>
);

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
}

export const Select: React.FC<SelectProps> = ({
  label,
  hint,
  required,
  className = '',
  children,
  ...props
}) => (
  <div>
    <FieldLabel label={label} required={required} />
    <select
      required={required}
      className={`${baseFieldClass} h-9 px-3 ${className}`}
      {...props}
    >
      {children}
    </select>
    {hint && <p className="text-[11px] text-slate-500 mt-1">{hint}</p>}
  </div>
);

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  hint,
  required,
  className = '',
  ...props
}) => (
  <div>
    <FieldLabel label={label} required={required} />
    <textarea
      required={required}
      className={`${baseFieldClass} px-3 py-2 ${className}`}
      {...props}
    />
    {hint && <p className="text-[11px] text-slate-500 mt-1">{hint}</p>}
  </div>
);
