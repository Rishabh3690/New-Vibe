import React from "react";

interface VibeMarkProps {
  className?: string;
  size?: number;
}

export default function VibeMark({ className = "", size = 24 }: VibeMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      data-testid="vibe-custom-svg-icon"
      className={className}
    >
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="8"
        fill="#140D0B"
        stroke="rgba(255,107,74,0.48)"
        strokeWidth="1.25"
      />
      <rect x="8.5" y="13.5" width="2.4" height="9" rx="1.2" fill="#FF6B4A" />
      <rect x="13" y="8.5" width="2.4" height="15" rx="1.2" fill="#F4F7FA" />
      <rect x="17.5" y="11" width="2.4" height="12" rx="1.2" fill="#FF8B6F" />
      <rect
        x="22"
        y="15"
        width="2.4"
        height="6.5"
        rx="1.2"
        fill="#FF6B4A"
        fillOpacity="0.68"
      />
    </svg>
  );
}
