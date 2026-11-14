"use client";

import React from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useScroll,
} from "framer-motion";
import MorphingText from "./MorphingText";
import SparklesText from "./SparklesText";
import CyberPulseBeam from "./CyberPulseBeam";
import HeroScrollCue from "./HeroScrollCue";

/**
 * HeroSection conforming strictly to hero_section.md:
 * - Bright, Vibrant Artwork & Sky:
 *   - Balanced image illumination (brightness-[0.88] contrast-[1.04], object-position: center 70% / 68%)
 *   - Lighter, natural twilight gradient scrim (sky readability while keeping building crisp & brightly lit)
 *   - Targeted local contrast halo behind Morphing Text to ensure crisp legibility without darkening the scene
 * - Upper-Sky Stage positioned at pt-[110px] - pt-[130px] with justify-start
 * - Ken Burns breathe (18s) + 3D cursor parallax (±14px)
 * - Additive Hologram Light Sweep (mix-blend-mode: screen, 10s cycle)
 * - Hero Scroll Bridge Pill with label "เลื่อนดูบริการ" at bottom: 24px
 */
export default function HeroSection() {
  // Parallax cursor tracking (±14px max offset, spring: { stiffness: 120, damping: 24 })
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const parallaxX = useSpring(
    useTransform(mouseX, [-700, 700], [14, -14]),
    { stiffness: 120, damping: 24 }
  );
  const parallaxY = useSpring(
    useTransform(mouseY, [-450, 450], [14, -14]),
    { stiffness: 120, damping: 24 }
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  // Kinetic scroll-reactive drift (scrollRange: [0, 420])
  const { scrollY } = useScroll();
  const kineticY = useTransform(scrollY, [0, 420], [0, 48]);
  const kineticScale = useTransform(scrollY, [0, 420], [1, 0.96]);
  const kineticOpacity = useTransform(scrollY, [0, 420], [1, 0.85]);

  return (
    <section
      id="hero"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full h-[76vh] min-h-[580px] md:min-h-[86vh] md:max-h-[900px] overflow-hidden select-none flex flex-col justify-between"
      style={{
        backgroundColor: "#080d28",
      }}
    >
      {/* =========================================================================
          Layer z-0: Vibrant Hero Artwork with Ken Burns Breathe + Mouse Parallax
          ========================================================================= */}
      <motion.div
        style={{
          x: parallaxX,
          y: parallaxY,
        }}
        className="absolute -inset-6 z-0 pointer-events-none"
      >
        <motion.div
          animate={{
            scale: [1.04, 1.09, 1.04],
            x: [0, -8, 0],
            y: [0, -5, 0],
          }}
          transition={{
            duration: 18,
            ease: "easeInOut",
            repeat: Infinity,
          }}
          className="w-full h-full relative"
        >
          {/* Main Hero Image: Brighter & natural (brightness 0.88) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/hero.png"
            alt="สำนักงานไปรษณีย์เขต 6 อาคารที่ทำการ"
            className="w-full h-full object-cover object-[center_72%] sm:object-[center_70%] md:object-[center_68%] brightness-[0.88] contrast-[1.04] select-none"
            loading="eager"
            fetchPriority="high"
          />
        </motion.div>
      </motion.div>

      {/* =========================================================================
          Layer z-[1]: Additive Hologram Light Sweep Layer (mix-blend-mode: screen)
          ========================================================================= */}
      <div className="absolute inset-0 z-[1] pointer-events-none overflow-hidden mix-blend-screen">
        <motion.div
          animate={{
            x: ["-120%", "160%"],
          }}
          transition={{
            duration: 7,
            repeat: Infinity,
            repeatDelay: 3,
            ease: "easeInOut",
          }}
          style={{
            background:
              "linear-gradient(115deg, transparent 30%, rgba(56, 189, 248, 0.16) 48%, rgba(255, 255, 255, 0.22) 50%, rgba(218, 41, 28, 0.14) 52%, transparent 70%)",
            width: "180%",
            height: "100%",
          }}
          aria-hidden="true"
        />
      </div>

      {/* =========================================================================
          Layer z-[2]: Balanced Lighter Scrim (Keeps building bright & vibrant)
          ========================================================================= */}
      <div
        className="absolute inset-0 z-[2] pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(8, 13, 38, 0.70) 0%, rgba(8, 13, 38, 0.28) 32%, rgba(11, 17, 46, 0.08) 58%, rgba(8, 13, 38, 0.35) 100%)",
        }}
        aria-hidden="true"
      />

      {/* =========================================================================
          Layer z-10: Upper-Sky Kinetic Stage (pt-[110px] - pt-[130px], justify-start)
          ========================================================================= */}
      <motion.div
        style={{
          y: kineticY,
          scale: kineticScale,
          opacity: kineticOpacity,
        }}
        className="relative z-10 w-full max-w-[1024px] mx-auto text-center pt-[110px] sm:pt-[120px] lg:pt-[130px] px-4 flex flex-col items-center justify-start flex-1"
      >
        {/* Local Soft Contrast Halo directly behind Morphing Text */}
        <div
          className="pointer-events-none absolute left-1/2 top-[50%] -translate-x-1/2 -translate-y-1/2 w-[88%] max-w-[780px] h-[190px] rounded-full bg-[rgba(6,10,30,0.60)] blur-[38px] -z-10"
          aria-hidden="true"
        />

        {/* SparklesText (6 glints: #38bdf8 & #ff6b6b) + Axis-Locked Morphing Text */}
        <SparklesText
          sparklesCount={6}
          colors={{ first: "#38bdf8", second: "#ff6b6b" }}
        >
          <MorphingText
            texts={[
              "สำนักงานไปรษณีย์เขต 6",
              "เครือข่ายบริการภาคเหนือตอนล่าง",
              "เชื่อมโยงทุกพื้นที่ ฉับไว ทันสมัย",
            ]}
          />
        </SparklesText>

        {/* Synced CyberPulseBeam (156px) */}
        <CyberPulseBeam className="mt-[16px]" />
      </motion.div>

      {/* =========================================================================
          Layer z-10: Hero Scroll Bridge Pill (bottom: 24px)
          ========================================================================= */}
      <div className="relative z-10 w-full pb-[24px] flex justify-center items-center">
        <HeroScrollCue targetId="content-start" />
      </div>

      {/* =========================================================================
          Bottom 2px Gradient Accent Line (hero-bottom-divider)
          ========================================================================= */}
      <div
        className="absolute bottom-0 inset-x-0 h-[2px] z-10 pointer-events-none"
        style={{
          background:
            "linear-gradient(90deg, #da291c 0%, #38bdf8 50%, #da291c 100%)",
        }}
        aria-hidden="true"
      />
    </section>
  );
}
