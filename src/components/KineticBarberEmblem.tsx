import React from 'react';

export const KineticBarberEmblem: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={`${className} group/scissor`}
      aria-hidden="true"
    >
      <circle cx="14" cy="34" r="5.5" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="34" cy="34" r="5.5" stroke="currentColor" strokeWidth="2.2" />
      <path
        d="M17.5 29.5L35 9"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        className="origin-[24px_23px] transition-transform duration-200 group-hover/scissor:-rotate-6"
      />
      <path
        d="M30.5 29.5L13 9"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        className="origin-[24px_23px] transition-transform duration-200 group-hover/scissor:rotate-6"
      />
      <circle cx="24" cy="22.5" r="1.8" fill="#D4AF37" />
    </svg>
  );
};
