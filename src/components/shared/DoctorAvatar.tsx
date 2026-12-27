import React, { useState } from 'react';
import type { Doctor } from '../../types';

interface DoctorAvatarProps {
  doctor: Doctor;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

function getInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.?\s+/i, '').trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const DoctorAvatar: React.FC<DoctorAvatarProps> = ({
  doctor,
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === 'sm'
      ? 'h-9 w-9 text-xs'
      : size === 'lg'
      ? 'h-16 w-16 text-lg'
      : size === 'xl'
      ? 'h-24 w-24 text-2xl'
      : 'h-12 w-12 text-sm';

  if (doctor.portraitUrl && !imgFailed) {
    return (
      <img
        src={doctor.portraitUrl}
        alt={doctor.name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${dims} rounded-xl object-cover object-top shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${dims} rounded-xl shrink-0 flex flex-col items-center justify-center font-display font-semibold text-white relative overflow-hidden border border-white/10 ${className}`}
      style={{ backgroundColor: doctor.avatarAccent || '#0f766e' }}
      aria-label={doctor.name}
    >
      <svg
        viewBox="0 0 64 64"
        className="absolute inset-0 h-full w-full opacity-15"
        aria-hidden="true"
      >
        <circle cx="52" cy="14" r="18" fill="#ffffff" />
        <path d="M28 48h8M32 44v8" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <span className="relative z-10 tracking-tight">{getInitials(doctor.name)}</span>
    </div>
  );
};
