import React from 'react';

interface BrandLogoProps {
  variant?: 'deepoffduty' | 'clinic';
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
  clinicName?: string;
}

/**
 * Original geometric healthcare logo for DeepOffDuty & white-label Nexus Polyclinic.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'deepoffduty',
  size = 'md',
  inverted = false,
  clinicName = 'Nexus Polyclinic',
}) => {
  const iconDim = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textClass =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  if (variant === 'clinic') {
    return (
      <span className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap">
        <span
          className={`${iconDim} rounded-lg flex items-center justify-center ${
            inverted ? 'bg-teal-500/20 text-teal-200 border border-teal-400/30' : 'bg-teal-700 text-white'
          }`}
          aria-hidden="true"
        >
          <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none">
            <path d="M16 4v24M4 16h24" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" opacity="0.28" />
            <path d="M10 16h12M16 10v12" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="16" cy="16" r="11" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 3" opacity="0.7" />
          </svg>
        </span>
        <span
          className={`font-display font-bold tracking-tight ${textClass} ${
            inverted ? 'text-white' : 'text-slate-900 dark:text-white'
          }`}
        >
          {clinicName}
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap">
      <span
        className={`${iconDim} rounded-lg flex items-center justify-center ${
          inverted
            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
            : 'bg-slate-900 dark:bg-teal-600 text-white'
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none">
          <rect x="6" y="6" width="20" height="20" rx="5" stroke="currentColor" strokeWidth="2" opacity="0.45" />
          <path d="M16 10.5v11M10.5 16h11" stroke="#34d399" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M9 22.5l4-3 3.2 2.5 6.8-6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span
        className={`font-display font-bold tracking-tight ${textClass} ${
          inverted ? 'text-white' : 'text-slate-900 dark:text-white'
        }`}
      >
        DeepOffDuty
      </span>
    </span>
  );
};
