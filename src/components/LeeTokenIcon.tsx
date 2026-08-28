import React from 'react';

interface LeeTokenIconProps {
  className?: string;
  size?: number;
  animate?: boolean;
}

export const LeeTokenIcon: React.FC<LeeTokenIconProps> = ({
  className = 'w-6 h-6',
  size = 24,
  animate = false,
}) => {
  return (
    <div
      className={`relative inline-flex items-center justify-center flex-shrink-0 select-none ${className} ${
        animate ? 'animate-bounce' : ''
      }`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-[0_2px_8px_rgba(245,158,11,0.4)]"
      >
        <defs>
          <linearGradient id="leeGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="40%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id="leeInnerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#78350F" />
            <stop offset="50%" stopColor="#451A03" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
          <linearGradient id="leeLetterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>

        {/* Outer Ring */}
        <circle cx="50" cy="50" r="46" fill="url(#leeGoldGrad)" stroke="#FEF3C7" strokeWidth="2" />
        
        {/* Inner Coin Surface */}
        <circle cx="50" cy="50" r="39" fill="url(#leeInnerGrad)" stroke="#D97706" strokeWidth="2" strokeDasharray="3 2" />

        {/* Shimmer line */}
        <path
          d="M25 35 Q 50 20 75 35"
          stroke="#FDE68A"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.6"
        />

        {/* Central Symbol: LEE */}
        <text
          x="50"
          y="58"
          textAnchor="middle"
          fill="url(#leeLetterGrad)"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="900"
          fontSize="24"
          letterSpacing="1"
          className="font-black"
        >
          LEE
        </text>

        {/* Star Accents */}
        <polygon points="50,22 52,26 56,26 53,29 54,33 50,30 46,33 47,29 44,26 48,26" fill="#FDE047" />
        <polygon points="50,78 52,82 56,82 53,85 54,89 50,86 46,89 47,85 44,82 48,82" fill="#FDE047" />
      </svg>
    </div>
  );
};
