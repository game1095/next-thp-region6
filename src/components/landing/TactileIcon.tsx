import React from "react";

export type TactileIconName =
  | "postal-stamp"
  | "airmail"
  | "apps"
  | "megaphone"
  | "circular"
  | "web-system"
  | "pdf-doc"
  | "manual-book"
  | "star-pin"
  | "hotline"
  | "pin-hq"
  | "clock-badge"
  | "building-dept"
  | "filter-deck"
  | "staff-shield"
  | "urgent-bolt"
  | "very-urgent-flame"
  | "urgent-clock"
  | "executives"
  | "changelog";

export type TactileIconTone =
  | "postal"
  | "sunshine"
  | "skypop"
  | "mint"
  | "lilac"
  | "cream"
  | "white"
  | "ink";

interface TactileIconProps {
  name: TactileIconName;
  size?: number;
  className?: string;
  /** Override stroke ink color when placed on dark/red solid surfaces */
  inkColor?: string;
  /** Override primary duotone accent fill */
  accentColor?: string;
}

/**
 * Bespoke Duotone Tactile SVG Icon Set (landing.md V3.1 — Tactile Pop & Friendly Postal)
 * - Unified 24x24 optical grid, 2px crisp ink strokes, rounded caps & joins
 * - Candy-coated duotone fills strictly matching landing.md tokens
 */
export function TactileIcon({
  name,
  size = 18,
  className = "",
  inkColor = "#18181B",
  accentColor,
}: TactileIconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    className: `shrink-0 ${className}`,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "postal-stamp": {
      const fill = accentColor || "#FFD43B";
      return (
        <svg {...common}>
          {/* Perforated stamp silhouette */}
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="3.5"
            fill={fill}
            stroke={inkColor}
            strokeWidth="2"
          />
          {/* Inner postal envelope mark */}
          <rect
            x="6.5"
            y="8"
            width="11"
            height="8"
            rx="1.5"
            fill="#FAF8F5"
            stroke={inkColor}
            strokeWidth="1.8"
          />
          <path
            d="M7 9l5 3.6L17 9"
            stroke={inkColor}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case "airmail": {
      const fill = accentColor || "#38BDF8";
      return (
        <svg {...common}>
          <rect
            x="2.5"
            y="5"
            width="19"
            height="14"
            rx="3"
            fill="#FAF8F5"
            stroke={inkColor}
            strokeWidth="2"
          />
          {/* Air mail corner stripe */}
          <path
            d="M3.5 8.2h17"
            stroke="#FF3B30"
            strokeWidth="2"
            strokeDasharray="3 2.5"
          />
          <path
            d="M4 9.5l8 5.2 8-5.2"
            fill={fill}
            fillOpacity="0.35"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case "apps": {
      const fill = accentColor || "#FFD43B";
      return (
        <svg {...common}>
          <rect
            x="3"
            y="3"
            width="7.5"
            height="7.5"
            rx="2"
            fill={fill}
            stroke={inkColor}
            strokeWidth="2"
          />
          <rect
            x="13.5"
            y="3"
            width="7.5"
            height="7.5"
            rx="2"
            fill="#38BDF8"
            stroke={inkColor}
            strokeWidth="2"
          />
          <rect
            x="3"
            y="13.5"
            width="7.5"
            height="7.5"
            rx="2"
            fill="#34D399"
            stroke={inkColor}
            strokeWidth="2"
          />
          <rect
            x="13.5"
            y="13.5"
            width="7.5"
            height="7.5"
            rx="2"
            fill="#FAF8F5"
            stroke={inkColor}
            strokeWidth="2"
          />
        </svg>
      );
    }

    case "megaphone": {
      const fill = accentColor || "#FF3B30";
      return (
        <svg {...common}>
          <path
            d="M18.5 5.2v12.2a1 1 0 0 1-1.45.9L11 15.2H6.5A2.5 2.5 0 0 1 4 12.7v-2.8a2.5 2.5 0 0 1 2.5-2.5H11l6.05-3.1a1 1 0 0 1 1.45.9Z"
            fill={fill}
            stroke={inkColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M7.5 15.2l1.2 4.3a1.2 1.2 0 0 0 1.15.9h1.4a1 1 0 0 0 .96-1.27l-.96-3.93"
            fill="#FFD43B"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M21 9.5v3.6"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    }

    case "circular": {
      const fill = accentColor || "#34D399";
      return (
        <svg {...common}>
          <path
            d="M6 3h8.5L19 7.5V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"
            fill="#FAF8F5"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M14.5 3v4.5H19"
            fill={fill}
            stroke={inkColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect
            x="7.5"
            y="10.5"
            width="8.5"
            height="2.5"
            rx="1"
            fill={fill}
            stroke={inkColor}
            strokeWidth="1.5"
          />
          <path
            d="M7.5 16.5h6"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    }

    case "web-system": {
      const fill = accentColor || "#38BDF8";
      return (
        <svg {...common}>
          <rect
            x="2.5"
            y="4"
            width="19"
            height="16"
            rx="3"
            fill="#FAF8F5"
            stroke={inkColor}
            strokeWidth="2"
          />
          <path
            d="M2.5 9h19"
            stroke={inkColor}
            strokeWidth="2"
          />
          <rect
            x="3.5"
            y="5"
            width="17"
            height="3.2"
            rx="1.5"
            fill={fill}
          />
          <circle cx="6.2" cy="6.6" r="0.9" fill={inkColor} />
          <circle cx="9.2" cy="6.6" r="0.9" fill={inkColor} />
          <rect
            x="6"
            y="12"
            width="5"
            height="5"
            rx="1.2"
            fill="#FFD43B"
            stroke={inkColor}
            strokeWidth="1.6"
          />
          <path
            d="M13.5 13h4.5M13.5 16h3"
            stroke={inkColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    }

    case "pdf-doc": {
      const fill = accentColor || "#34D399";
      return (
        <svg {...common}>
          <path
            d="M6 2.8h8.2L19 7.6V19.2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4.8a2 2 0 0 1 2-2Z"
            fill="#FAF8F5"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M14 2.8v5h5"
            fill="#FFD43B"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect
            x="6.5"
            y="12"
            width="10"
            height="5.5"
            rx="1.5"
            fill={fill}
            stroke={inkColor}
            strokeWidth="1.7"
          />
          <path
            d="M9 14.8h5"
            stroke={inkColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    }

    case "manual-book": {
      const fill = accentColor || "#34D399";
      return (
        <svg {...common}>
          <path
            d="M4.5 4.5A2.5 2.5 0 0 1 7 2h11.5a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H7a2.5 2.5 0 0 1-2.5-2.5v-14Z"
            fill={fill}
            stroke={inkColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M4.5 17.5A2 2 0 0 1 6.5 15.5H20"
            fill="#FAF8F5"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect
            x="8.5"
            y="6"
            width="7.5"
            height="4"
            rx="1"
            fill="#FAF8F5"
            stroke={inkColor}
            strokeWidth="1.6"
          />
        </svg>
      );
    }

    case "star-pin": {
      const fill = accentColor || "#FFD43B";
      return (
        <svg {...common}>
          <path
            d="M12 2.8l2.78 5.64 6.22.9-4.5 4.39 1.06 6.2L12 17l-5.56 2.93 1.06-6.2-4.5-4.39 6.22-.9L12 2.8Z"
            fill={fill}
            stroke={inkColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case "hotline": {
      const fill = accentColor || "#FFD43B";
      return (
        <svg {...common}>
          <path
            d="M4 13v-1a8 8 0 0 1 16 0v1"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect
            x="3"
            y="12"
            width="4.2"
            height="6.5"
            rx="2"
            fill={fill}
            stroke={inkColor}
            strokeWidth="2"
          />
          <rect
            x="16.8"
            y="12"
            width="4.2"
            height="6.5"
            rx="2"
            fill={fill}
            stroke={inkColor}
            strokeWidth="2"
          />
          <path
            d="M18.8 18.5v.5a2.5 2.5 0 0 1-2.5 2.5H13"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    }

    case "pin-hq": {
      const fill = accentColor || "#FF3B30";
      return (
        <svg {...common}>
          <path
            d="M12 21.5s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11Z"
            fill={fill}
            stroke={inkColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle
            cx="12"
            cy="10.2"
            r="2.6"
            fill="#FAF8F5"
            stroke={inkColor}
            strokeWidth="1.8"
          />
        </svg>
      );
    }

    case "clock-badge": {
      const fill = accentColor || "#34D399";
      return (
        <svg {...common}>
          <circle
            cx="12"
            cy="12"
            r="9"
            fill={fill}
            stroke={inkColor}
            strokeWidth="2"
          />
          <circle
            cx="12"
            cy="12"
            r="5.8"
            fill="#FAF8F5"
            stroke={inkColor}
            strokeWidth="1.4"
            strokeDasharray="2 2"
          />
          <path
            d="M12 8.2v4l2.6 1.6"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case "building-dept": {
      const fill = accentColor || "#FFD43B";
      return (
        <svg {...common}>
          <rect
            x="4"
            y="3"
            width="16"
            height="18"
            rx="2.5"
            fill="#FAF8F5"
            stroke={inkColor}
            strokeWidth="2"
          />
          <rect
            x="7.5"
            y="6.5"
            width="3"
            height="3"
            rx="0.6"
            fill={fill}
            stroke={inkColor}
            strokeWidth="1.4"
          />
          <rect
            x="13.5"
            y="6.5"
            width="3"
            height="3"
            rx="0.6"
            fill="#38BDF8"
            stroke={inkColor}
            strokeWidth="1.4"
          />
          <rect
            x="7.5"
            y="12"
            width="3"
            height="3"
            rx="0.6"
            fill="#34D399"
            stroke={inkColor}
            strokeWidth="1.4"
          />
          <rect
            x="13.5"
            y="12"
            width="3"
            height="3"
            rx="0.6"
            fill={fill}
            stroke={inkColor}
            strokeWidth="1.4"
          />
          <path
            d="M10 21v-3h4v3"
            fill={fill}
            stroke={inkColor}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case "filter-deck": {
      const fill = accentColor || "#34D399";
      return (
        <svg {...common}>
          <path
            d="M4 7h16M4 12h16M4 17h16"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle
            cx="9"
            cy="7"
            r="2.4"
            fill={fill}
            stroke={inkColor}
            strokeWidth="1.8"
          />
          <circle
            cx="15.5"
            cy="12"
            r="2.4"
            fill="#FFD43B"
            stroke={inkColor}
            strokeWidth="1.8"
          />
          <circle
            cx="10.5"
            cy="17"
            r="2.4"
            fill="#38BDF8"
            stroke={inkColor}
            strokeWidth="1.8"
          />
        </svg>
      );
    }

    case "staff-shield": {
      const fill = accentColor || "#FF3B30";
      return (
        <svg {...common}>
          <path
            d="M12 2.8l7 3v5.4c0 4.6-2.95 8.45-7 9.9-4.05-1.45-7-5.3-7-9.9V5.8l7-3Z"
            fill={fill}
            stroke={inkColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M9.3 12l1.9 1.9 3.7-3.8"
            stroke="#FAF8F5"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case "urgent-bolt": {
      const fill = accentColor || "#FFD43B";
      return (
        <svg {...common}>
          <path
            d="M13.2 2.5L5.5 13h5.3l-.9 8.5L18.5 11h-5.3l.0-8.5Z"
            fill={fill}
            stroke={inkColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case "very-urgent-flame": {
      const fill = accentColor || "#FF3B30";
      return (
        <svg {...common}>
          <path
            d="M12.2 2.5c1.5 3 4.8 4.9 4.8 9.2a5 5 0 1 1-10 0c0-2.1 1-3.9 2.3-5.2.1 1.3.7 2.2 1.6 2.5-.4-2.4.1-4.8 1.3-6.5Z"
            fill={fill}
            stroke={inkColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M12 18.5a2.3 2.3 0 0 0 2.3-2.3c0-1.3-1-2.2-2.3-3.2-1.3 1-2.3 1.9-2.3 3.2A2.3 2.3 0 0 0 12 18.5Z"
            fill="#FFD43B"
          />
        </svg>
      );
    }

    case "urgent-clock": {
      const fill = accentColor || "#FAF8F5";
      return (
        <svg {...common}>
          <circle
            cx="12"
            cy="13"
            r="7.5"
            fill={fill}
            stroke={inkColor}
            strokeWidth="2"
          />
          <path
            d="M9.5 3h5M12 3v2.5M12 9.8v3.4l2.2 1.4"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case "executives": {
      const fill = accentColor || "#FFD43B";
      return (
        <svg {...common}>
          <rect
            x="3"
            y="4"
            width="18"
            height="16"
            rx="3"
            fill="#FAF8F5"
            stroke={inkColor}
            strokeWidth="2"
          />
          <circle
            cx="9.2"
            cy="10"
            r="2.4"
            fill={fill}
            stroke={inkColor}
            strokeWidth="1.8"
          />
          <path
            d="M5.6 16.8c.5-2 1.8-3 3.6-3s3.1 1 3.6 3"
            fill={fill}
            stroke={inkColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M14.5 9.5h3.5M14.5 13h3.5M14.5 16h2.2"
            stroke={inkColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    }

    case "changelog": {
      const fill = accentColor || "#38BDF8";
      return (
        <svg {...common}>
          {/* Postal Logbook Card */}
          <rect
            x="3.5"
            y="3"
            width="17"
            height="18"
            rx="3.2"
            fill="#FAF8F5"
            stroke={inkColor}
            strokeWidth="2"
          />
          {/* Top Accent Header Strip */}
          <path
            d="M3.5 8h17"
            stroke={inkColor}
            strokeWidth="2"
          />
          <rect
            x="4.5"
            y="4"
            width="15"
            height="3.1"
            rx="1.2"
            fill={fill}
          />
          {/* Timeline Dots & Lines */}
          <circle
            cx="8"
            cy="12.2"
            r="1.5"
            fill="#FF3B30"
            stroke={inkColor}
            strokeWidth="1.4"
          />
          <path
            d="M11.5 12.2h5.2"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle
            cx="8"
            cy="16.6"
            r="1.5"
            fill="#34D399"
            stroke={inkColor}
            strokeWidth="1.4"
          />
          <path
            d="M11.5 16.6h4.2"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    }
  }
}

const TONE_BG_MAP: Record<TactileIconTone, string> = {
  postal: "bg-[#FF3B30] text-white",
  sunshine: "bg-[#FFD43B] text-[#18181B]",
  skypop: "bg-[#38BDF8] text-[#18181B]",
  mint: "bg-[#34D399] text-[#18181B]",
  lilac: "bg-[#C084FC] text-[#18181B]",
  cream: "bg-[#FAF8F5] text-[#18181B]",
  white: "bg-white text-[#18181B]",
  ink: "bg-[#18181B] text-white",
};

const SIZE_MAP = {
  sm: { box: "h-8 w-8 rounded-xl", icon: 16 },
  md: { box: "h-10 w-10 rounded-xl", icon: 20 },
  lg: { box: "h-12 w-12 rounded-2xl", icon: 24 },
} as const;

interface TactileIconBadgeProps {
  name: TactileIconName;
  tone?: TactileIconTone;
  size?: keyof typeof SIZE_MAP;
  tilt?: "none" | "left" | "right";
  className?: string;
}

/**
 * Framed Tactile Icon Box matching landing.md V3.1 (2px #18181B border + 2px offset shadow)
 */
export function TactileIconBadge({
  name,
  tone = "sunshine",
  size = "md",
  tilt = "none",
  className = "",
}: TactileIconBadgeProps) {
  const dims = SIZE_MAP[size];
  const tiltClass =
    tilt === "left"
      ? "-rotate-3 transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-0"
      : tilt === "right"
        ? "rotate-3 transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-0"
        : "";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border-2 border-[#18181B] shadow-[2px_2px_0px_#18181B] ${dims.box} ${TONE_BG_MAP[tone]} ${tiltClass} ${className}`}
    >
      <TactileIcon name={name} size={dims.icon} />
    </span>
  );
}

