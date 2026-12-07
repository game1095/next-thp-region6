import React from "react";

/**
 * Compact Crisp Duotone Owl SVG Icon for the Floating Credit Pill & Controls.
 * Kept in its own tiny module so importing it never pulls the full HorHookCreditBadge modal bundle.
 */
export function HorHookMiniOwlSvg({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M8 12L6.5 6.5L13 9.5"
        fill="#27272A"
        stroke="#18181B"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M28 12L29.5 6.5L23 9.5"
        fill="#27272A"
        stroke="#18181B"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="6.5"
        y="9"
        width="23"
        height="22"
        rx="11"
        fill="#27272A"
        stroke="#18181B"
        strokeWidth="2.2"
      />
      <path
        d="M12.5 24.5C12.5 21.8 14.9 20 18 20C21.1 20 23.5 21.8 23.5 24.5V29.5C21.9 30.4 20 31 18 31C16 31 14.1 30.4 12.5 29.5V24.5Z"
        fill="#FAF8F5"
      />
      <circle
        cx="13.5"
        cy="17"
        r="4.2"
        fill="#FFFFFF"
        stroke="#18181B"
        strokeWidth="2"
      />
      <circle
        cx="22.5"
        cy="17"
        r="4.2"
        fill="#FFFFFF"
        stroke="#18181B"
        strokeWidth="2"
      />
      <path d="M17.5 17H18.5" stroke="#18181B" strokeWidth="2" />
      <circle cx="13.8" cy="17" r="1.9" fill="#18181B" />
      <circle cx="22.2" cy="17" r="1.9" fill="#18181B" />
      <circle cx="14.5" cy="16.2" r="0.7" fill="#38BDF8" />
      <circle cx="22.9" cy="16.2" r="0.7" fill="#38BDF8" />
      <path
        d="M18 18.8L16.3 21.2L18 22.8L19.7 21.2L18 18.8Z"
        fill="#FFD43B"
        stroke="#18181B"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M11 23.8C13 25 23 25 25 23.8"
        stroke="#FF3B30"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

