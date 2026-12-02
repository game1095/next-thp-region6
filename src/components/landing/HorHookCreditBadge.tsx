"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Code2, Pause, Play, ShieldCheck, Sparkles, X } from "lucide-react";
import LandingModalPortal from "./LandingModalPortal";

/**
 * Compact Crisp Duotone Owl SVG Icon for the Floating Credit Pill (landing.md V3.1)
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

/**
 * Night Sky Backdrop SVG (stays inside the Polaroid frame even when the owl flies out!)
 */
function HorHookSceneBackdropSvg({ owlAway }: { owlAway: boolean }) {
  return (
    <svg
      viewBox="0 0 220 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-full w-full"
    >
      <rect
        x="10"
        y="10"
        width="200"
        height="200"
        rx="32"
        fill="#1E1E24"
        stroke="#18181B"
        strokeWidth="4"
      />
      <circle cx="38" cy="40" r="2.2" fill="#FAF8F5" fillOpacity="0.35" />
      <circle cx="178" cy="86" r="2.2" fill="#FAF8F5" fillOpacity="0.3" />
      <circle cx="34" cy="112" r="2" fill="#38BDF8" fillOpacity="0.5" />
      <circle cx="186" cy="138" r="2.2" fill="#FFD43B" fillOpacity="0.45" />
      <path
        d="M46 34C38.5 36.2 33 43.2 33 51.5C33 61.5 41.1 69.5 51 69.5C57.6 69.5 63.3 65.9 66.4 60.5C64.2 61.3 61.8 61.7 59.3 61.7C48.8 61.7 40.3 53.2 40.3 42.7C40.3 39.5 41.1 36.5 42.5 34H46Z"
        fill="#FFD43B"
        stroke="#18181B"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M174 34L176.8 41.2L184 44L176.8 46.8L174 54L171.2 46.8L164 44L171.2 41.2L174 34Z"
        fill="#38BDF8"
        stroke="#18181B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M150 26L151.6 30.4L156 32L151.6 33.6L150 38L148.4 33.6L144 32L148.4 30.4L150 26Z"
        fill="#FFD43B"
      />

      {/* Empty Perch Sparkle Puff when Owl Flies Out */}
      {owlAway && (
        <g opacity="0.85">
          <path
            d="M110 104L112.5 111L119.5 113.5L112.5 116L110 123L107.5 116L100.5 113.5L107.5 111L110 104Z"
            fill="#FFD43B"
          />
          <circle cx="88" cy="134" r="3" fill="#38BDF8" fillOpacity="0.7" />
          <circle cx="132" cy="128" r="2.5" fill="#C084FC" fillOpacity="0.8" />
          <path
            d="M92 158C100 152 120 152 128 158"
            stroke="#FAF8F5"
            strokeOpacity="0.25"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="4 6"
          />
        </g>
      )}

      {/* Wooden Perch Branch */}
      <rect
        x="38"
        y="176"
        width="144"
        height="12"
        rx="6"
        fill="#34D399"
        stroke="#18181B"
        strokeWidth="3.5"
      />

      {/* Floating Code Sticker Badge */}
      <g transform="translate(148, 146) rotate(8)">
        <rect
          x="0"
          y="0"
          width="46"
          height="26"
          rx="8"
          fill="#C084FC"
          stroke="#18181B"
          strokeWidth="3"
        />
        <path
          d="M15 9L10 13L15 17M31 9L36 13L31 17M25 8L21 18"
          stroke="#18181B"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/**
 * Bespoke Tactile Pop Owl Character SVG ("นกฮูก ฮ.ฮูก")
 * Shares the exact 220×220 coordinate space with HorHookSceneBackdropSvg so it launches
 * seamlessly from the perch and spreads flapping wings while flying out of the frame!
 */
export function HorHookOwlCharacterSvg({ flying = false }: { flying?: boolean }) {
  return (
    <svg
      viewBox="0 0 220 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="มาสคอตนกฮูก กลุ่มนักพัฒนา ฮ.ฮูก"
      className="h-full w-full overflow-visible"
    >
      {/* Ear Tufts */}
      <path
        d="M66 64L55 38L88 53"
        fill="#3F3F46"
        stroke="#18181B"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M154 64L165 38L132 53"
        fill="#3F3F46"
        stroke="#18181B"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Left Wing (Articulated Flapping when Flying) */}
      {flying ? (
        <motion.g
          style={{ transformOrigin: "62px 112px" }}
          animate={{ rotate: [-28, 30, -28] }}
          transition={{ duration: 0.24, repeat: Infinity, ease: "easeInOut" }}
        >
          <path
            d="M62 108C34 92 14 102 10 120C14 138 38 144 64 132Z"
            fill="#27272A"
            stroke="#18181B"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M28 118C38 122 48 122 58 118"
            stroke="#52525B"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </motion.g>
      ) : (
        <path
          d="M58 106C43 116 40 142 52 158C58 166 66 167 71 161"
          fill="#27272A"
          stroke="#18181B"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Right Wing (Articulated Flapping when Flying) */}
      {flying ? (
        <motion.g
          style={{ transformOrigin: "158px 112px" }}
          animate={{ rotate: [28, -30, 28] }}
          transition={{ duration: 0.24, repeat: Infinity, ease: "easeInOut" }}
        >
          <path
            d="M158 108C186 92 206 102 210 120C206 138 182 144 156 132Z"
            fill="#27272A"
            stroke="#18181B"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M192 118C182 122 172 122 162 118"
            stroke="#52525B"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </motion.g>
      ) : (
        <path
          d="M162 106C177 116 180 142 168 158C162 166 154 167 149 161"
          fill="#27272A"
          stroke="#18181B"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Main Owl Body */}
      <rect
        x="56"
        y="48"
        width="108"
        height="126"
        rx="52"
        fill="#3F3F46"
        stroke="#18181B"
        strokeWidth="4"
      />
      <path
        d="M78 134C78 117 92.3 106 110 106C127.7 106 142 117 142 134V166C133 171 122 174 110 174C98 174 87 171 78 166V134Z"
        fill="#FAF8F5"
        stroke="#18181B"
        strokeWidth="3.2"
      />
      <path
        d="M93 139C95.5 143 100.5 143 103 139M105 139C107.5 143 112.5 143 115 139M117 139C119.5 143 124.5 143 127 139"
        stroke="#A1A1AA"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M99 152C101.5 156 106.5 156 109 152M111 152C113.5 156 118.5 156 121 152"
        stroke="#A1A1AA"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M72 78C80 65 98 65 110 77C122 65 140 65 148 78"
        stroke="#52525B"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle
        cx="88"
        cy="91"
        r="20"
        fill="#FFFFFF"
        stroke="#18181B"
        strokeWidth="4"
      />
      <circle
        cx="132"
        cy="91"
        r="20"
        fill="#FFFFFF"
        stroke="#18181B"
        strokeWidth="4"
      />
      <circle cx="88" cy="91" r="22.5" stroke="#FFD43B" strokeWidth="3.5" />
      <circle cx="132" cy="91" r="22.5" stroke="#FFD43B" strokeWidth="3.5" />
      <path
        d="M110.5 91H109.5"
        stroke="#FFD43B"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="90" cy="91" r="9.5" fill="#18181B" />
      <circle cx="130" cy="91" r="9.5" fill="#18181B" />
      <circle cx="93.5" cy="87" r="3.5" fill="#FFFFFF" />
      <circle cx="133.5" cy="87" r="3.5" fill="#FFFFFF" />
      <circle cx="86.5" cy="94.5" r="1.8" fill="#38BDF8" />
      <circle cx="126.5" cy="94.5" r="1.8" fill="#38BDF8" />
      <ellipse
        cx="70"
        cy="109"
        rx="5.5"
        ry="3.2"
        fill="#FF3B30"
        fillOpacity="0.35"
      />
      <ellipse
        cx="150"
        cy="109"
        rx="5.5"
        ry="3.2"
        fill="#FF3B30"
        fillOpacity="0.35"
      />
      <path
        d="M110 99L102 109.5L110 118L118 109.5L110 99Z"
        fill="#FFD43B"
        stroke="#18181B"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M72 117C85 127 135 127 148 117C150 123 148 129 144 131C130 138 90 138 76 131C72 129 70 123 72 117Z"
        fill="#FF3B30"
        stroke="#18181B"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <motion.g
        style={{ transformOrigin: "128px 131px" }}
        animate={flying ? { rotate: [-4, 14, -4] } : { rotate: 0 }}
        transition={
          flying
            ? { duration: 0.35, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0.2 }
        }
      >
        <path
          d="M132 129L144 147L131 151L123 133"
          fill="#FF3B30"
          stroke="#18181B"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M134 142L140 140"
          stroke="#FFD43B"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </motion.g>

      {/* Feet (tucked gently while flying, gripping perch when landed) */}
      <g transform={flying ? "translate(0, -4)" : undefined}>
        <path
          d="M89 172V182M95 172V182M101 172V182"
          stroke="#FFD43B"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M119 172V182M125 172V182M131 172V182"
          stroke="#FFD43B"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>

      {/* Playful Sparkle Trail While Flying */}
      {flying && (
        <motion.g
          animate={{ opacity: [0.35, 1, 0.35], scale: [0.85, 1.12, 0.85] }}
          transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut" }}
        >
          <path
            d="M36 66L38.2 71.5L43.5 73.5L38.2 75.5L36 81L33.8 75.5L28.5 73.5L33.8 71.5L36 66Z"
            fill="#FFD43B"
            stroke="#18181B"
            strokeWidth="1.5"
          />
          <circle cx="186" cy="68" r="4" fill="#38BDF8" stroke="#18181B" strokeWidth="1.5" />
        </motion.g>
      )}
    </svg>
  );
}

type TechId =
  | "nextjs"
  | "react"
  | "typescript"
  | "tailwind"
  | "framer"
  | "query"
  | "table"
  | "prisma"
  | "postgres"
  | "nextauth"
  | "javascript"
  | "html5"
  | "css3"
  | "nodejs"
  | "git"
  | "turbopack";

/**
 * Full-Color Crisp Vector Brand Logos for the 3D Floating Icon Cloud
 * (100% offline-safe inline SVGs — no external CDN dependency)
 */
function TechBrandIcon({ id, size = 36 }: { id: TechId; size?: number }) {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 32 32",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    "aria-hidden": true as const,
  };

  switch (id) {
    case "nextjs":
      return (
        <svg {...props}>
          <circle cx="16" cy="16" r="14" fill="#18181B" />
          <path
            d="M11.2 21.8V10.5L22.6 24.4"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M20.8 10.5V17.4"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case "react":
      return (
        <svg {...props}>
          <circle cx="16" cy="16" r="2.8" fill="#06B6D4" />
          <ellipse
            cx="16"
            cy="16"
            rx="12.5"
            ry="4.8"
            stroke="#06B6D4"
            strokeWidth="2.1"
          />
          <ellipse
            cx="16"
            cy="16"
            rx="12.5"
            ry="4.8"
            transform="rotate(60 16 16)"
            stroke="#06B6D4"
            strokeWidth="2.1"
          />
          <ellipse
            cx="16"
            cy="16"
            rx="12.5"
            ry="4.8"
            transform="rotate(120 16 16)"
            stroke="#06B6D4"
            strokeWidth="2.1"
          />
        </svg>
      );
    case "typescript":
      return (
        <svg {...props}>
          <circle cx="16" cy="16" r="14" fill="#3178C6" />
          <path
            d="M8.5 14H15.8M12.15 14V23"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M23.2 15.2C22.4 14.3 21.3 13.9 20.1 14C18.5 14.1 17.7 15 17.8 16.3C17.9 17.5 19 18 20.6 18.4C22.3 18.8 23.5 19.5 23.4 21.1C23.3 22.6 22 23.4 20.1 23.3C18.7 23.2 17.6 22.7 16.9 21.8"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case "tailwind":
      return (
        <svg {...props}>
          <path
            d="M8.6 13.8C9.8 10 12.5 8.4 16 8.4C20.7 8.4 21.6 11.9 24.3 12.5C26 12.9 27.5 12.2 28.8 10.9C27.5 14.7 24.8 16.3 21.3 16.3C16.6 16.3 15.7 12.8 13 12.2C11.3 11.8 9.8 12.5 8.6 13.8Z"
            fill="#06B6D4"
          />
          <path
            d="M3.2 21C4.4 17.2 7.1 15.6 10.6 15.6C15.3 15.6 16.2 19.1 18.9 19.7C20.6 20.1 22.1 19.4 23.4 18.1C22.1 21.9 19.4 23.5 15.9 23.5C11.2 23.5 10.3 20 7.6 19.4C5.9 19 4.4 19.7 3.2 21Z"
            fill="#38BDF8"
          />
        </svg>
      );
    case "framer":
      return (
        <svg {...props}>
          <path d="M7.5 4H24.5V12H16L7.5 4Z" fill="#A855F7" />
          <path d="M7.5 12H16L24.5 20H7.5V12Z" fill="#C084FC" />
          <path d="M7.5 20H16V28L7.5 20Z" fill="#EC4899" />
        </svg>
      );
    case "query":
      return (
        <svg {...props}>
          <circle cx="16" cy="16" r="13.5" fill="#FF3B30" />
          <path
            d="M22.2 13.2A6.8 6.8 0 1 0 22 19.4"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M19.5 9.2L23.5 10.2L22.5 14.2"
            stroke="#FFD43B"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="16" r="2.7" fill="#FFD43B" />
        </svg>
      );
    case "table":
      return (
        <svg {...props}>
          <rect x="3.5" y="5" width="25" height="22" rx="5" fill="#F97316" />
          <rect x="6.5" y="11" width="19" height="13" rx="2.5" fill="#FFFFFF" />
          <path
            d="M12.8 11V24M19.2 11V24M6.5 17.5H25.5"
            stroke="#F97316"
            strokeWidth="2.1"
          />
          <circle cx="8.2" cy="8.2" r="1.2" fill="#FEF08A" />
          <circle cx="12" cy="8.2" r="1.2" fill="#FEF08A" />
        </svg>
      );
    case "prisma":
      return (
        <svg {...props}>
          <path
            d="M15.4 3.5L26.2 22.8C26.6 23.6 26.2 24.6 25.3 24.9L14.3 28.4C13.6 28.6 12.9 28.3 12.6 27.6L6.4 18.6C6 18 6 17.2 6.4 16.5L13.8 3.5C14.2 2.8 15 2.8 15.4 3.5Z"
            fill="#0D9488"
          />
          <path
            d="M14.8 7.5L13.7 25.4L22.8 22.5L14.8 7.5Z"
            fill="#FFFFFF"
            fillOpacity="0.9"
          />
        </svg>
      );
    case "postgres":
      return (
        <svg {...props}>
          <ellipse cx="16" cy="8.5" rx="10" ry="4.2" fill="#3B82F6" />
          <path
            d="M6 8.5V23.5C6 25.8 10.5 27.7 16 27.7C21.5 27.7 26 25.8 26 23.5V8.5"
            fill="#2563EB"
          />
          <ellipse cx="16" cy="8.5" rx="10" ry="4.2" fill="#60A5FA" />
          <path
            d="M6 15.8C6 18.1 10.5 20 16 20C21.5 20 26 18.1 26 15.8"
            stroke="#DBEAFE"
            strokeWidth="2.2"
          />
          <path
            d="M6 21.8C6 24.1 10.5 26 16 26C21.5 26 26 24.1 26 21.8"
            stroke="#DBEAFE"
            strokeWidth="2"
          />
        </svg>
      );
    case "nextauth":
      return (
        <svg {...props}>
          <path
            d="M16 3.5L26 7.8V15.8C26 22 21.7 26.6 16 28.5C10.3 26.6 6 22 6 15.8V7.8L16 3.5Z"
            fill="#8B5CF6"
          />
          <path
            d="M16 3.5L26 7.8V15.8C26 22 21.7 26.6 16 28.5V3.5Z"
            fill="#7C3AED"
          />
          <path
            d="M11.8 16.2L14.8 19.2L20.8 13"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "javascript":
      return (
        <svg {...props}>
          <circle cx="16" cy="16" r="14" fill="#FACC15" />
          <path
            d="M14.2 11.5V19.6C14.2 21.4 13.1 22.5 11.3 22.5C10.2 22.5 9.4 22.1 8.8 21.4"
            stroke="#18181B"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M22.8 14.3C22.2 13.5 21.3 13.1 20.1 13.2C18.7 13.3 17.9 14.1 18 15.2C18.1 16.3 19.1 16.8 20.6 17.2C22.1 17.6 23.2 18.2 23.1 19.8C23 21.2 21.8 22 20 21.9C18.7 21.8 17.7 21.3 17.1 20.4"
            stroke="#18181B"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case "html5":
      return (
        <svg {...props}>
          <path
            d="M5.5 4.5H26.5L24.5 25L16 27.8L7.5 25L5.5 4.5Z"
            fill="#E34F26"
          />
          <path
            d="M16 6.5V25.8L22.8 23.6L24.4 6.5H16Z"
            fill="#EF652A"
          />
          <path
            d="M21.8 10H10.5L11 14.5H21.2L20.4 21.5L16 22.8L11.6 21.5L11.3 18.2"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "css3":
      return (
        <svg {...props}>
          <path
            d="M5.5 4.5H26.5L24.5 25L16 27.8L7.5 25L5.5 4.5Z"
            fill="#1572B6"
          />
          <path
            d="M16 6.5V25.8L22.8 23.6L24.4 6.5H16Z"
            fill="#33A9DC"
          />
          <path
            d="M10.5 10H21.6L16 14.5H21L20.3 21.4L16 22.8L11.7 21.4L11.4 18.4"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "nodejs":
      return (
        <svg {...props}>
          <path
            d="M16 3L27.5 9.5V22.5L16 29L4.5 22.5V9.5L16 3Z"
            fill="#16A34A"
          />
          <path
            d="M11.5 20.5V11.5L20.5 20.5V11.5"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "git":
      return (
        <svg {...props}>
          <rect
            x="16"
            y="2.5"
            width="19"
            height="19"
            rx="4"
            transform="rotate(45 16 2.5)"
            fill="#F05032"
          />
          <path
            d="M13 10L19 16M13 10V21"
            stroke="#FFFFFF"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <circle cx="13" cy="10" r="2.2" fill="#FFFFFF" />
          <circle cx="13" cy="21" r="2.2" fill="#FFFFFF" />
          <circle cx="19" cy="16" r="2.2" fill="#FFFFFF" />
        </svg>
      );
    case "turbopack":
      return (
        <svg {...props}>
          <circle cx="16" cy="16" r="14" fill="#18181B" />
          <path
            d="M18 5.5L8.5 17.5H15.5L14 26.5L23.5 14.5H16.5L18 5.5Z"
            fill="#FFD43B"
            stroke="#FF3B30"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

interface TechStackNode {
  id: TechId;
  shortLabel: string;
  name: string;
  category: string;
  version: string;
  description: string;
  tileBg: string;
  cardBg: string;
  showInPills?: boolean;
}

const TECH_NODES: TechStackNode[] = [
  {
    id: "nextjs",
    shortLabel: "Next.js",
    name: "Next.js 16",
    category: "CORE FRAMEWORK",
    version: "v16.4",
    description:
      "App Router, Server Actions และ SSR/ISR ช่วยให้พอร์ทัลโหลดเร็วทันใจ รองรับงานองค์กรเต็มรูปแบบ",
    tileBg: "bg-[#FFD43B]",
    cardBg: "bg-[#FEFCE8]",
    showInPills: true,
  },
  {
    id: "react",
    shortLabel: "React",
    name: "React 19",
    category: "UI LIBRARY",
    version: "v19.3",
    description:
      "สร้างคอมโพเนนต์อินเทอร์แอ็กทีฟรุ่นใหม่ด้วย Concurrent Rendering, Portals และ Sync Hooks",
    tileBg: "bg-[#38BDF8]",
    cardBg: "bg-[#F0F9FF]",
    showInPills: true,
  },
  {
    id: "typescript",
    shortLabel: "TS",
    name: "TypeScript 5",
    category: "LANGUAGE",
    version: "v5",
    description:
      "ควบคุมโครงสร้างข้อมูลแบบ Type-Safe ตั้งแต่ฐานข้อมูล Server Actions จนถึงหน้าเว็บ",
    tileBg: "bg-[#7DD3FC]",
    cardBg: "bg-[#F0F9FF]",
    showInPills: true,
  },
  {
    id: "tailwind",
    shortLabel: "Tailwind",
    name: "Tailwind CSS v4",
    category: "DESIGN SYSTEM",
    version: "v4.3",
    description:
      "ขับเคลื่อน Design Tokens สไตล์ Tactile Pop & Friendly Postal พร้อมฟอนต์ Prompt และ IBM Plex Sans Thai",
    tileBg: "bg-[#34D399]",
    cardBg: "bg-[#ECFDF5]",
    showInPills: true,
  },
  {
    id: "framer",
    shortLabel: "Motion",
    name: "Framer Motion",
    category: "ANIMATION",
    version: "v14.12",
    description:
      "แอนิเมชันสปริงเด้งนุ่มนวล, Modal Transitions และเอฟเฟกต์แบบจับต้องได้ทั่วทั้งเว็บไซต์",
    tileBg: "bg-[#C084FC]",
    cardBg: "bg-[#FAF5FF]",
    showInPills: true,
  },
  {
    id: "query",
    shortLabel: "Query",
    name: "TanStack Query",
    category: "SERVER STATE",
    version: "v5",
    description:
      "แคชข้อมูลและรีเฟรชอัจฉริยะ ทำให้ค้นหาหนังสือเวียนและสมุดโทรศัพท์ตอบสนองได้ทันที",
    tileBg: "bg-[#FF3B30]",
    cardBg: "bg-[#FEF2F2]",
    showInPills: true,
  },
  {
    id: "table",
    shortLabel: "TanStack",
    name: "TanStack Table",
    category: "DATA GRID",
    version: "v9",
    description:
      "จัดการตารางข้อมูลระบบสารบรรณและรายชื่อที่ทำการ ทั้งการจัดเรียง กรอง และแบ่งหน้า",
    tileBg: "bg-[#FB923C]",
    cardBg: "bg-[#FFF7ED]",
    showInPills: true,
  },
  {
    id: "prisma",
    shortLabel: "Prisma",
    name: "Prisma ORM 7",
    category: "DATABASE ORM",
    version: "v7.10",
    description:
      "เชื่อมต่อ PostgreSQL ผ่าน Driver Adapter อย่างปลอดภัยและแม่นยำด้วย Schema-first ORM",
    tileBg: "bg-[#6EE7B7]",
    cardBg: "bg-[#ECFDF5]",
    showInPills: true,
  },
  {
    id: "postgres",
    shortLabel: "Postgres",
    name: "PostgreSQL",
    category: "DATABASE",
    version: "SQL DB",
    description:
      "ฐานข้อมูลเชิงสัมพันธ์หลักสำหรับจัดเก็บระบบงาน คู่มือ ข่าวสาร เอกสารสารบรรณ และผู้ใช้งาน",
    tileBg: "bg-[#93C5FD]",
    cardBg: "bg-[#EFF6FF]",
    showInPills: true,
  },
  {
    id: "nextauth",
    shortLabel: "Auth",
    name: "NextAuth.js + RBAC",
    category: "SECURITY",
    version: "v4.24",
    description:
      "ระบบยืนยันตัวตนเจ้าหน้าที่ด้วย bcrypt และควบคุมสิทธิ์การเข้าถึงแยกตามบทบาทและส่วนงาน",
    tileBg: "bg-[#D8B4FE]",
    cardBg: "bg-[#FAF5FF]",
    showInPills: true,
  },
  {
    id: "nodejs",
    shortLabel: "Node.js",
    name: "Node.js Runtime",
    category: "BACKEND",
    version: "LTS",
    description:
      "รันไทม์ฝั่งเซิร์ฟเวอร์สำหรับ Server Actions, API Routes และการจัดการไฟล์เอกสารอย่างเสถียร",
    tileBg: "bg-[#4ADE80]",
    cardBg: "bg-[#F0FDF4]",
    showInPills: true,
  },
  {
    id: "turbopack",
    shortLabel: "Turbo",
    name: "Turbopack",
    category: "BUILD ENGINE",
    version: "Rust",
    description:
      "คอมไพล์และบันเดิลโค้ดด้วยความเร็วสูง รองรับการพัฒนาและอัปเดตฟีเจอร์ได้อย่างคล่องตัว",
    tileBg: "bg-[#FDE047]",
    cardBg: "bg-[#FEFCE8]",
    showInPills: true,
  },
  {
    id: "javascript",
    shortLabel: "JS",
    name: "JavaScript ES2024",
    category: "WEB PLATFORM",
    version: "ES2024",
    description:
      "ภาษามาตรฐานเว็บยุคใหม่ที่ขับเคลื่อนอินเทอร์แอ็กชันและแอนิเมชันลื่นไหลบนทุกเบราว์เซอร์",
    tileBg: "bg-[#FACC15]",
    cardBg: "bg-[#FEFCE8]",
  },
  {
    id: "html5",
    shortLabel: "HTML5",
    name: "Semantic HTML5",
    category: "ACCESSIBILITY",
    version: "W3C",
    description:
      "โครงสร้างเอกสารที่ถูกหลัก Semantic และ ARIA เพื่อรองรับการเข้าถึงและคีย์บอร์ดเต็มรูปแบบ",
    tileBg: "bg-[#FB923C]",
    cardBg: "bg-[#FFF7ED]",
  },
  {
    id: "css3",
    shortLabel: "CSS3",
    name: "Modern CSS3",
    category: "VISUAL LAYER",
    version: "CSS3",
    description:
      "ใช้ CSS Variables, Clip-Path Pixel Morph, Hardware Transform และ Reduced Motion",
    tileBg: "bg-[#60A5FA]",
    cardBg: "bg-[#EFF6FF]",
  },
  {
    id: "git",
    shortLabel: "Git",
    name: "Git Workflow",
    category: "VERSION CONTROL",
    version: "Git",
    description:
      "ระบบควบคุมเวอร์ชันและทำงานร่วมกันเป็นทีมของกลุ่มนักพัฒนา ฮ.ฮูก อย่างเป็นระบบ",
    tileBg: "bg-[#F87171]",
    cardBg: "bg-[#FEF2F2]",
  },
];

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Evenly distributes N points on a unit sphere via the Fibonacci Lattice.
 */
function buildSpherePoints(count: number): Vec3[] {
  const points: Vec3[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    points.push({
      x: Math.cos(theta) * radiusAtY,
      y,
      z: Math.sin(theta) * radiusAtY,
    });
  }
  return points;
}

const SPHERE_POINTS = buildSpherePoints(TECH_NODES.length);

interface TactileIconCloudProps {
  selectedIndex: number;
  onSelect: (index: number) => void;
  focusRequest: { index: number; nonce: number } | null;
  prefersReducedMotion: boolean;
}

/**
 * Floating Full-Color 3D Rotating Icon Cloud (Magic UI inspired + landing.md V3.1)
 * - Clean floating vector brand marks orbiting smoothly in 3D Fibonacci space
 * - Strong depth scale & opacity fade, gentle mouse steer, drag-to-spin, and Pause/Play control
 */
function TactileIconCloud({
  selectedIndex,
  onSelect,
  focusRequest,
  prefersReducedMotion,
}: TactileIconCloudProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [paused, setPaused] = useState(prefersReducedMotion);
  const pausedRef = useRef(prefersReducedMotion);

  const rotRef = useRef({ x: 0.25, y: 0.4 });
  const velRef = useRef({ vx: 0.0024, vy: 0.0068 });
  const pointerSteerRef = useRef({ active: false, nx: 0, ny: 0 });
  const dragRef = useRef({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
  });
  const targetRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    startTime: number;
    duration: number;
  } | null>(null);

  const handleTogglePause = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPaused((prev) => {
      const next = !prev;
      pausedRef.current = next;
      return next;
    });
  };

  const rotateToNode = useCallback((index: number) => {
    const pt = SPHERE_POINTS[index];
    if (!pt) return;
    const targetY = -Math.atan2(pt.x, pt.z);
    const distXZ = Math.sqrt(pt.x * pt.x + pt.z * pt.z);
    const targetX = Math.atan2(pt.y, distXZ);

    const currX = rotRef.current.x;
    const currY = rotRef.current.y;
    const normalizeDelta = (delta: number) => {
      let d = delta % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      return d;
    };

    targetRef.current = {
      active: true,
      startX: currX,
      startY: currY,
      endX: currX + normalizeDelta(targetX - currX),
      endY: currY + normalizeDelta(targetY - currY),
      startTime: performance.now(),
      duration: 620,
    };
  }, []);

  useEffect(() => {
    if (focusRequest) {
      rotateToNode(focusRequest.index);
    }
  }, [focusRequest, rotateToNode]);

  useEffect(() => {
    let rafId = 0;

    const projectAll = () => {
      const stage = stageRef.current;
      const radius = stage
        ? Math.min(stage.clientWidth, stage.clientHeight) * 0.37
        : 108;

      const cosX = Math.cos(rotRef.current.x);
      const sinX = Math.sin(rotRef.current.x);
      const cosY = Math.cos(rotRef.current.y);
      const sinY = Math.sin(rotRef.current.y);

      for (let i = 0; i < SPHERE_POINTS.length; i++) {
        const el = itemRefs.current[i];
        if (!el) continue;

        const p = SPHERE_POINTS[i];
        const x1 = p.x * cosY + p.z * sinY;
        const z1 = -p.x * sinY + p.z * cosY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;

        const perspective = 2.45 / (2.45 - z2 * 0.78);
        const screenX = x1 * radius * perspective;
        const screenY = y2 * radius * perspective;
        const scale = Math.max(0.52, Math.min(1.22, 0.54 + (z2 + 1) * 0.34));
        const opacity = Math.max(0.18, Math.min(1, 0.18 + (z2 + 1) * 0.44));
        const zIndex = Math.round((z2 + 1) * 20) + 1;

        el.style.transform = `translate3d(calc(-50% + ${screenX.toFixed(1)}px), calc(-50% + ${screenY.toFixed(1)}px), 0) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(zIndex);
      }
    };

    const tick = (now: number) => {
      if (targetRef.current?.active) {
        const t = targetRef.current;
        const progress = Math.min(1, (now - t.startTime) / t.duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        rotRef.current.x = t.startX + (t.endX - t.startX) * eased;
        rotRef.current.y = t.startY + (t.endY - t.startY) * eased;
        if (progress >= 1) {
          targetRef.current = null;
        }
      } else if (!dragRef.current.active && !pausedRef.current) {
        if (pointerSteerRef.current.active) {
          const targetVy = pointerSteerRef.current.nx * 0.015;
          const targetVx = -pointerSteerRef.current.ny * 0.012;
          velRef.current.vy += (targetVy - velRef.current.vy) * 0.06;
          velRef.current.vx += (targetVx - velRef.current.vx) * 0.06;
        } else {
          velRef.current.vx += (0.0022 - velRef.current.vx) * 0.025;
          velRef.current.vy += (0.0072 - velRef.current.vy) * 0.025;
        }
        rotRef.current.x += velRef.current.vx;
        rotRef.current.y += velRef.current.vy;
      }

      projectAll();
      rafId = window.requestAnimationFrame(tick);
    };

    projectAll();
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    targetRef.current = null;
    dragRef.current = {
      active: true,
      moved: false,
      lastX: e.clientX,
      lastY: e.clientY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (stage) {
      const rect = stage.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pointerSteerRef.current = { active: true, nx, ny };
    }

    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
      dragRef.current.moved = true;
    }
    rotRef.current.y += dx * 0.009;
    rotRef.current.x -= dy * 0.009;
    velRef.current.vy = Math.max(-0.04, Math.min(0.04, dx * 0.003));
    velRef.current.vx = Math.max(-0.04, Math.min(0.04, -dy * 0.003));
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={() => {
        dragRef.current.active = false;
        pointerSteerRef.current.active = false;
      }}
      className="relative h-[250px] w-full cursor-grab overflow-hidden rounded-3xl border-2 border-[#18181B] bg-white shadow-[4px_4px_0px_#18181B] select-none active:cursor-grabbing min-[420px]:h-[285px] sm:h-[320px]"
    >
      {/* Top-Right Pause / Play Toggle Button */}
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={handleTogglePause}
        aria-label={paused ? "เล่นการหมุน Icon Cloud" : "หยุดการหมุน Icon Cloud"}
        title={paused ? "เล่นต่อ" : "หยุดหมุนชั่วคราว"}
        className="tactile-btn-xs absolute top-3 right-3 z-50 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-[#FAF8F5] text-[#18181B] hover:bg-[#FFD43B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
      >
        {paused ? (
          <Play size={15} strokeWidth={2.5} className="translate-x-[0.5px]" />
        ) : (
          <Pause size={15} strokeWidth={2.5} />
        )}
      </button>

      {/* Pure Floating 3D Brand Logos */}
      {TECH_NODES.map((node, idx) => {
        const isSelected = idx === selectedIndex;
        return (
          <button
            key={node.id}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (dragRef.current.moved) return;
              onSelect(idx);
              rotateToNode(idx);
            }}
            aria-label={`${node.name} — ${node.category}`}
            title={node.name}
            className={`group absolute top-1/2 left-1/2 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full transition-shadow duration-150 will-change-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
              isSelected
                ? "bg-[#FEF08A]/75 ring-2 ring-[#18181B] shadow-[2px_2px_0px_#18181B]"
                : "bg-transparent hover:bg-[#FAF8F5]/80"
            }`}
          >
            <span className="transition-transform duration-150 group-hover:scale-115">
              <TechBrandIcon id={node.id} size={36} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

type OwlFlightStyle = "swoop" | "spin-loop" | "twirl-3d" | "corkscrew";

const OWL_FLIGHT_STYLES: readonly OwlFlightStyle[] = [
  "swoop",
  "spin-loop",
  "twirl-3d",
  "corkscrew",
] as const;

interface OwlFlightState {
  id: number;
  style: OwlFlightStyle;
  badgeLabel: string;
  duration: number;
  left: number;
  top: number;
  width: number;
  height: number;
  pathX: number[];
  pathY: number[];
  pathRotate: number[];
  pathRotateY: number[];
  pathScale: number[];
  times: number[];
}

export default function HorHookCreditBadge() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [open, setOpen] = useState(false);
  const [selectedTechIdx, setSelectedTechIdx] = useState(0);
  const [focusRequest, setFocusRequest] = useState<{
    index: number;
    nonce: number;
  } | null>(null);
  const [owlFlight, setOwlFlight] = useState<OwlFlightState | null>(null);

  const owlStageRef = useRef<HTMLDivElement>(null);
  const flightTimerRef = useRef<number | null>(null);
  const lastFlightStyleRef = useRef<OwlFlightStyle | null>(null);

  const cancelOwlFlight = useCallback(() => {
    if (flightTimerRef.current !== null) {
      window.clearTimeout(flightTimerRef.current);
      flightTimerRef.current = null;
    }
    setOwlFlight(null);
  }, []);

  const handleClose = useCallback(() => {
    cancelOwlFlight();
    setOpen(false);
  }, [cancelOwlFlight]);

  const handleLaunchOwl = useCallback(() => {
    if (prefersReducedMotion || owlFlight) return;
    const stage = owlStageRef.current;
    if (!stage) return;

    const rect = stage.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const rightX = Math.min(440, Math.max(120, vw - rect.right - 24));
    const midX = Math.round(rightX * 0.52);
    const upY = -Math.min(78, Math.max(24, rect.top - 16));
    const downY = Math.min(220, Math.max(88, vh - rect.bottom - 36));
    const leftX = -Math.min(72, Math.max(18, rect.left - 12));

    // Exact screen-center offset so the owl swoops right up in front of the viewer
    const centerX = Math.round(vw / 2 - (rect.left + rect.width / 2));
    const centerY = Math.round(vh / 2 - (rect.top + rect.height / 2));
    const peakScale = Number(
      Math.max(
        1.75,
        Math.min(2.4, (Math.min(vw, vh) * 0.68) / Math.max(1, rect.width)),
      ).toFixed(2),
    );

    // Pick a random flight routine without repeating the immediate previous style
    const candidates = OWL_FLIGHT_STYLES.filter(
      (s) => s !== lastFlightStyleRef.current,
    );
    const chosenStyle =
      candidates[Math.floor(Math.random() * candidates.length)] || "spin-loop";
    lastFlightStyleRef.current = chosenStyle;

    let nextFlight: OwlFlightState;

    if (chosenStyle === "spin-loop") {
      // Barrel roll & double 360° spin across the screen
      nextFlight = {
        id: Date.now(),
        style: chosenStyle,
        badgeLabel: "SPINNING!",
        duration: 5,
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        pathX: [
          0,
          Math.round(midX * 0.6),
          rightX,
          centerX + 24,
          centerX,
          leftX,
          -10,
          0,
        ],
        pathY: [
          0,
          upY,
          Math.round(downY * 0.2),
          centerY - 24,
          centerY + 8,
          Math.round(upY * 0.65),
          Math.round(upY * 0.25),
          0,
        ],
        pathRotate: [0, 45, 360, 390, 720, 706, 728, 720],
        pathRotateY: [0, 0, 0, 0, 0, 0, 0, 0],
        pathScale: [
          1,
          1.2,
          1.1,
          Number((peakScale * 0.95).toFixed(2)),
          Number((peakScale * 1.06).toFixed(2)),
          1.28,
          1.05,
          1,
        ],
        times: [0, 0.14, 0.32, 0.48, 0.68, 0.82, 0.93, 1],
      };
    } else if (chosenStyle === "twirl-3d") {
      // Figure-8 flight with playful 3D vertical-axis twirls
      nextFlight = {
        id: Date.now(),
        style: chosenStyle,
        badgeLabel: "TWIRLING!",
        duration: 4.8,
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        pathX: [
          0,
          Math.round(rightX * 0.72),
          centerX,
          leftX,
          centerX + 18,
          Math.round(midX * 0.8),
          14,
          0,
        ],
        pathY: [
          0,
          upY,
          centerY - 18,
          Math.round(downY * 0.4),
          centerY + 12,
          Math.round(upY * 0.5),
          Math.round(upY * 0.2),
          0,
        ],
        pathRotate: [0, 18, -10, -16, 10, 14, -6, 0],
        pathRotateY: [0, 180, 360, 540, 720, 1080, 1080, 1080],
        pathScale: [
          1,
          1.18,
          Number((peakScale * 0.92).toFixed(2)),
          1.25,
          Number((peakScale * 1.04).toFixed(2)),
          1.22,
          1.04,
          1,
        ],
        times: [0, 0.15, 0.32, 0.48, 0.66, 0.82, 0.93, 1],
      };
    } else if (chosenStyle === "corkscrew") {
      // Acrobatic reverse takeoff + corkscrew flip & 3D twist
      nextFlight = {
        id: Date.now(),
        style: chosenStyle,
        badgeLabel: "ACROBAT!",
        duration: 5.2,
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        pathX: [
          0,
          leftX,
          Math.round(rightX * 0.85),
          Math.round(rightX * 0.45),
          centerX,
          centerX - 16,
          Math.round(leftX * 0.4),
          0,
        ],
        pathY: [
          0,
          upY,
          Math.round(upY * 0.7),
          Math.round(downY * 0.55),
          centerY - 12,
          centerY + 10,
          Math.round(upY * 0.35),
          0,
        ],
        pathRotate: [0, -35, -360, -405, -720, -708, -726, -720],
        pathRotateY: [0, 0, 0, 180, 360, 360, 360, 360],
        pathScale: [
          1,
          1.15,
          1.08,
          1.25,
          peakScale,
          Number((peakScale * 1.05).toFixed(2)),
          1.12,
          1,
        ],
        times: [0, 0.14, 0.32, 0.46, 0.65, 0.78, 0.91, 1],
      };
    } else {
      // Classic center swoop
      nextFlight = {
        id: Date.now(),
        style: chosenStyle,
        badgeLabel: "FLYING!",
        duration: 5,
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        pathX: [
          0,
          Math.round(midX * 0.5),
          rightX,
          centerX,
          centerX + 10,
          leftX,
          16,
          0,
        ],
        pathY: [
          0,
          upY,
          Math.round(upY * 0.25),
          centerY - 8,
          centerY + 6,
          Math.round(downY * 0.35),
          Math.round(upY * 0.35),
          0,
        ],
        pathRotate: [0, 14, 16, -6, 6, -14, 6, 0],
        pathRotateY: [0, 0, 0, 0, 0, 0, 0, 0],
        pathScale: [1, 1.16, 1.04, peakScale, peakScale * 1.04, 1.32, 1.06, 1],
        times: [0, 0.14, 0.28, 0.48, 0.64, 0.8, 0.92, 1],
      };
    }

    setOwlFlight(nextFlight);

    if (flightTimerRef.current !== null) {
      window.clearTimeout(flightTimerRef.current);
    }
    flightTimerRef.current = window.setTimeout(() => {
      setOwlFlight(null);
      flightTimerRef.current = null;
    }, nextFlight.duration * 1000 + 80);
  }, [owlFlight, prefersReducedMotion]);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      if (flightTimerRef.current !== null) {
        window.clearTimeout(flightTimerRef.current);
        flightTimerRef.current = null;
      }
    };
  }, [handleClose, open]);

  const activeTech = TECH_NODES[selectedTechIdx] || TECH_NODES[0];

  const handleSelectPill = (index: number) => {
    setSelectedTechIdx(index);
    setFocusRequest((prev) => ({ index, nonce: (prev?.nonce ?? 0) + 1 }));
  };

  return (
    <LandingModalPortal>
      {/* Floating Developer Credit Pill (Bottom-Right) */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="เกี่ยวกับผู้พัฒนา Craft and Design by ฮ.ฮูก"
        className="tactile-btn fixed right-3 bottom-3 z-40 inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#FFFDF8] py-1.5 pr-3 pl-1.5 text-left hover:bg-[#FEF08A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:right-6 sm:bottom-6 sm:gap-2.5 sm:py-2 sm:pr-4 sm:pl-2"
      >
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FFD43B] shadow-[2px_2px_0px_#18181B] sm:h-9 sm:w-9">
          <HorHookMiniOwlSvg size={24} />
        </span>
        <span className="leading-tight">
          <span className="block font-mono text-[9px] font-bold tracking-wider text-neutral-500 uppercase sm:text-[10px]">
            Craft and Design by
          </span>
          <span className="inline-flex items-center gap-1.5 font-display-prompt text-[12.5px] font-extrabold text-[#18181B] sm:text-[13.5px]">
            <span>ฮ.ฮูก</span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF3B30]" />
          </span>
        </span>
      </button>

      {/* About ฮ.ฮูก & Interactive 3D Icon Cloud Modal */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="horhook-credit-backdrop"
            data-landing-overlay="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="horhook-modal-title"
            className="font-body-thai fixed inset-0 z-[110] flex items-center justify-center bg-[#18181B]/70 p-2.5 backdrop-blur-[3px] sm:p-6"
          >
            <motion.div
              key="horhook-credit-card"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.93, y: 20 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.95, y: 12 }
              }
              transition={{
                duration: 0.28,
                ease: [0.34, 1.56, 0.64, 1],
              }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[92dvh] w-full max-w-[860px] flex-col overflow-hidden rounded-[26px] border-2 border-[#18181B] bg-[#FFFDF8] shadow-[6px_6px_0px_#18181B] sm:rounded-[36px] sm:shadow-[8px_8px_0px_#18181B]"
            >
              {/* Air Mail Top Stripe (landing.md §3.2) */}
              <div
                aria-hidden="true"
                className="airmail-stripe h-2.5 w-full shrink-0 border-b-2 border-[#18181B] sm:h-3"
              />

              {/* Close Button */}
              <button
                type="button"
                onClick={handleClose}
                aria-label="ปิดหน้าต่างเครดิตผู้พัฒนา"
                className="tactile-btn-xs absolute top-5 right-4 z-20 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FF3B30] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:top-7 sm:right-6"
              >
                <X size={18} strokeWidth={2.6} />
              </button>

              {/* Scrollable Content */}
              <div className="overflow-y-auto p-4 pt-6 sm:p-8">
                {/* Top Hero: SVG Owl Mascot + About ฮ.ฮูก */}
                <div className="grid grid-cols-1 items-center gap-5 sm:gap-6 md:grid-cols-12 md:gap-7">
                  {/* Left: Tactile Polaroid Mascot Frame (4 cols) — Hover to make the owl fly out! */}
                  <div className="mx-auto w-full max-w-[175px] sm:max-w-[215px] md:col-span-4 md:max-w-none">
                    <div
                      onMouseEnter={handleLaunchOwl}
                      onClick={handleLaunchOwl}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleLaunchOwl();
                        }
                      }}
                      title="ชี้เมาส์หรือคลิกเพื่อให้นกฮูกสุ่มท่าบินและหมุนตัวออกไปเล่น"
                      className="cursor-pointer -rotate-2 rounded-[28px] border-2 border-[#18181B] bg-[#FAF8F5] p-3 shadow-[6px_6px_0px_#18181B] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:rotate-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                    >
                      <div
                        ref={owlStageRef}
                        className="relative aspect-square w-full overflow-hidden rounded-2xl"
                      >
                        <HorHookSceneBackdropSvg owlAway={Boolean(owlFlight)} />
                        {!owlFlight && (
                          <div className="absolute inset-0">
                            <HorHookOwlCharacterSvg />
                          </div>
                        )}
                      </div>
                      <div className="mt-2.5 flex items-center justify-between px-1">
                        <span className="font-mono text-[10.5px] font-bold tracking-wider text-[#18181B]">
                          HOR-HOOK LAB
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border border-[#18181B] px-1.5 py-0.5 font-mono text-[9.5px] font-bold transition-colors ${
                            owlFlight
                              ? "bg-[#FF3B30] text-white"
                              : "bg-[#FFD43B] text-[#18181B]"
                          }`}
                        >
                          {owlFlight ? owlFlight.badgeLabel : "NIGHT OWL"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: About the Developer Collective (8 cols) */}
                  <div className="space-y-3.5 md:col-span-8 md:pr-4">
                    <div className="flex flex-wrap items-center gap-2 pr-10 md:pr-8">
                      <span className="tactile-sticker inline-flex -rotate-1 items-center gap-1.5 rounded-xl bg-[#FF3B30] px-3 py-1 font-mono text-[11px] font-bold tracking-wide text-white">
                        <Sparkles size={13} strokeWidth={2.5} />
                        <span>CRAFT AND DESIGN BY ฮ.ฮูก</span>
                      </span>
                      <span className="tactile-sticker inline-flex rotate-1 items-center rounded-xl bg-[#34D399] px-2.5 py-1 font-mono text-[11px] font-bold text-[#18181B]">
                        THP REGION 6
                      </span>
                    </div>

                    <div>
                      <h2
                        id="horhook-modal-title"
                        className="font-display-prompt text-[26px] font-extrabold leading-[1.2] tracking-[-0.02em] text-[#18181B] sm:text-[32px]"
                      >
                        กลุ่มนักพัฒนา{" "}
                        <span className="inline-block -rotate-1 rounded-2xl border-2 border-[#18181B] bg-[#FFD43B] px-3 py-0.5 shadow-[3px_3px_0px_#18181B]">
                          ฮ.ฮูก
                        </span>
                      </h2>
                      <p className="mt-1.5 font-mono text-[12px] font-bold text-neutral-500">
                        Night-Owl Craftsmen • Software Engineering &amp; UI/UX
                        Design
                      </p>
                    </div>

                    {/* Sticky Note Story Box */}
                    <div className="rounded-2xl border-2 border-[#18181B] bg-[#FEF08A] p-4 shadow-[4px_4px_0px_#18181B]">
                      <p className="text-[13.5px] leading-[1.68] font-medium text-[#18181B] sm:text-[14px]">
                        <strong className="font-bold">“ฮ.ฮูก”</strong>{" "}
                        คือกลุ่มนักพัฒนาและนักออกแบบรุ่นใหม่สาย{" "}
                        <strong className="font-bold underline decoration-[#FF3B30] decoration-2 underline-offset-4">
                          Night Owl
                        </strong>{" "}
                        ที่หลงใหลในการคราฟต์ซอฟต์แวร์ด้วยความประณีตในทุกรายละเอียด
                        เราเชื่อว่า{" "}
                        <em>“ระบบงานองค์กรไม่จำเป็นต้องซับซ้อนหรือน่าเบื่อ”</em>{" "}
                        จึงผสานเทคโนโลยีเว็บยุคใหม่เข้ากับงานออกแบบสไตล์{" "}
                        <strong className="font-bold">Tactile Pop</strong>{" "}
                        ที่ทั้งสนุก อ่านง่าย และใช้งานได้จริงสำหรับบุคลากรสำนักงานไปรษณีย์เขต
                        6
                      </p>
                    </div>
                  </div>
                </div>

                {/* Tech Stack — Interactive 3D Tactile Icon Cloud */}
                <div className="mt-7">
                  <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#38BDF8] text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                        <Code2 size={16} strokeWidth={2.5} />
                      </span>
                      <h3 className="font-display-prompt text-[17px] font-extrabold text-[#18181B] sm:text-[19px]">
                        Tech Stack ที่ใช้พัฒนาเว็บไซต์นี้
                      </h3>
                    </div>

                    <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#18181B] bg-white px-3 py-1 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                      <ShieldCheck
                        size={13}
                        strokeWidth={2.5}
                        className="text-[#10B981]"
                      />
                      <span>{TECH_NODES.length} Technologies • 3D Cloud</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
                    {/* Left: Animated 3D Icon Cloud (6 cols) */}
                    <div className="lg:col-span-6">
                      <TactileIconCloud
                        selectedIndex={selectedTechIdx}
                        onSelect={setSelectedTechIdx}
                        focusRequest={focusRequest}
                        prefersReducedMotion={prefersReducedMotion}
                      />
                    </div>

                    {/* Right: Active Tech Spotlight Card + Quick Chips (6 cols) */}
                    <div className="flex flex-col justify-between gap-3.5 lg:col-span-6">
                      <motion.div
                        key={activeTech.id}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, y: 6, scale: 0.98 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{
                          duration: 0.2,
                          ease: [0.34, 1.56, 0.64, 1],
                        }}
                        className={`rounded-3xl border-2 border-[#18181B] p-4 shadow-[4px_4px_0px_#18181B] sm:p-5 ${activeTech.cardBg}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="inline-flex h-12 w-12 shrink-0 -rotate-2 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-white shadow-[2px_2px_0px_#18181B]">
                              <TechBrandIcon id={activeTech.id} size={28} />
                            </span>
                            <div>
                              <p className="font-mono text-[10px] font-bold tracking-wider text-neutral-500 uppercase">
                                {activeTech.category}
                              </p>
                              <h4 className="font-display-prompt text-[19px] font-extrabold leading-tight text-[#18181B]">
                                {activeTech.name}
                              </h4>
                            </div>
                          </div>

                          <span className="shrink-0 rounded-xl border-2 border-[#18181B] bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                            {activeTech.version}
                          </span>
                        </div>

                        <p className="mt-3 text-[13.5px] leading-[1.6] font-medium text-neutral-700">
                          {activeTech.description}
                        </p>
                      </motion.div>

                      {/* Clickable Tactile Chips to Spin & Inspect Any Tech */}
                      <div className="rounded-3xl border-2 border-[#18181B] bg-white p-3.5 shadow-[3px_3px_0px_#18181B]">
                        <div className="flex flex-wrap gap-1.5">
                          {TECH_NODES.map((node, idx) => {
                            if (!node.showInPills) return null;
                            const active = idx === selectedTechIdx;
                            return (
                              <button
                                key={node.id}
                                type="button"
                                onClick={() => handleSelectPill(idx)}
                                className={`tactile-btn-xs inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11.5px] font-bold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                                  active
                                    ? "bg-[#18181B] text-white"
                                    : "bg-[#FAF8F5] text-[#18181B] hover:bg-[#FEF08A]"
                                }`}
                              >
                                <span
                                  className={`h-2 w-2 rounded-full border border-[#18181B] ${node.tileBg}`}
                                />
                                <span>{node.shortLabel}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Clean Footer Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#18181B] bg-[#FAF8F5] px-6 py-3.5 sm:px-8">
                <span className="font-mono text-[11.5px] font-bold text-neutral-600">
                  Craft and Design by ฮ.ฮูก • Tactile Pop V3.1
                </span>
                <button
                  type="button"
                  onClick={handleClose}
                  className="tactile-btn-xs inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#18181B] px-4 py-2 font-display-prompt text-[12.5px] font-bold text-white hover:bg-[#FF3B30] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                >
                  <span>ปิดหน้าต่าง</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Free-Flying Owl Overlay (Randomly Picks Swoop / Spin / 3D Twirl / Acrobat Flight) */}
      <AnimatePresence>
        {open && owlFlight && (
          <motion.div
            key={owlFlight.id}
            aria-hidden="true"
            style={{
              position: "fixed",
              left: owlFlight.left,
              top: owlFlight.top,
              width: owlFlight.width,
              height: owlFlight.height,
              transformPerspective: 900,
            }}
            initial={{ x: 0, y: 0, rotate: 0, rotateY: 0, scale: 1 }}
            animate={{
              x: owlFlight.pathX,
              y: owlFlight.pathY,
              rotate: owlFlight.pathRotate,
              rotateY: owlFlight.pathRotateY,
              scale: owlFlight.pathScale,
            }}
            exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
            transition={{
              duration: owlFlight.duration,
              times: owlFlight.times,
              ease: "easeInOut",
            }}
            className="pointer-events-none z-[130] drop-shadow-[0_18px_18px_rgba(24,24,27,0.35)]"
          >
            <HorHookOwlCharacterSvg flying />
          </motion.div>
        )}
      </AnimatePresence>
    </LandingModalPortal>
  );
}
