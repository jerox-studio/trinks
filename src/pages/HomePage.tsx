import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Bike, PageRoute } from '../types.ts';
import {
  EDITORIAL_ALPINE_IMAGE,
  SUSPENSION_DETAIL_IMAGE,
} from '../data/bikes.ts';
import {
  APPLE_HEADLINE,
  EASE_ENTER,
  REVEAL_UP,
  STAGGER_CONTAINER,
  VIEWPORT_ONCE,
} from '../lib/motion.ts';
import { HeroCarbonBike } from '../components/three/HeroCarbonBike.tsx';
import { BikeViewer3D } from '../components/three/BikeViewer3D.tsx';
import { BikeCard } from '../components/ui/BikeCard.tsx';
import { MagneticButton } from '../components/ui/MagneticButton.tsx';
import {
  IconArrowRight,
  IconDelivery,
  IconMountain,
  IconSecurity,
  IconSuspension,
} from '../components/icons/KinetixIcons.tsx';
import {
  CarbonBreakdownSection,
  ClosingCtaBand,
  DisciplineMatrixSection,
  EngineeringMetricsBand,
  FulfillmentTimelineSection,
  FullFleetStrip,
  KinematicsLabBand,
  MarqueeBand,
  QuickFaqSection,
  QuickSizeFinderSection,
  RiderReviewsSection,
  TestCentersSection,
} from '../components/home/ExtendedHomeSections.tsx';

gsap.registerPlugin(ScrollTrigger);

interface HomePageProps {
  bikes: Bike[];
  favorites: string[];
  compareIds: string[];
  onToggleFavorite: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onNavigate: (r: PageRoute) => void;
  onOpenEngineer: (bikeModel?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  bikes,
  favorites,
  compareIds,
  onToggleFavorite,
  onToggleCompare,
  onNavigate,
  onOpenEngineer,
}) => {
  const featured = bikes.slice(0, 3);
  const [studioBikeId, setStudioBikeId] = useState(bikes[0]?.id ?? '');
  const studioBike = bikes.find((b) => b.id === studioBikeId) ?? bikes[0];
  const [studioColor, setStudioColor] = useState(studioBike.colors[0]);

  const heroSectionRef = useRef<HTMLElement>(null);
  const macroImgRef = useRef<HTMLImageElement>(null);
  const editorialImgRef = useRef<HTMLImageElement>(null);

  const { scrollYProgress: heroProgress } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });
  const heroTextY = useTransform(heroProgress, [0, 0.8], [0, -34]);
  const heroTextOpacity = useTransform(heroProgress, [0, 0.8], [1, 0.12]);

  useEffect(() => {
    setStudioColor(studioBike.colors[0]);
  }, [studioBike]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      if (macroImgRef.current) {
        gsap.fromTo(
          macroImgRef.current,
          { scale: 1.09, yPercent: -4 },
          {
            scale: 1.0,
            yPercent: 4,
            ease: 'none',
            scrollTrigger: {
              trigger: macroImgRef.current.parentElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      if (editorialImgRef.current) {
        gsap.fromTo(
          editorialImgRef.current,
          { yPercent: -5, scale: 1.07 },
          {
            yPercent: 5,
            scale: 1.01,
            ease: 'none',
            scrollTrigger: {
              trigger: editorialImgRef.current.parentElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }
    });
    return () => ctx.revert();
  }, []);

  return (
    <div className="w-full overflow-x-hidden bg-[#ff6214] text-[#0a0a0c]">
      {/* 1. HERO SECTION — Previous Composition with ALL Text & Headline BEHIND the 3D Bike */}
      <section
        ref={heroSectionRef}
        className="relative w-full min-h-[calc(100vh-4rem)] flex items-center border-b border-black/12 overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 68% 50%, #ff8238 0%, #ff6214 52%, #d44200 100%)',
        }}
      >
        {/* Layer 0: Subtle giant editorial watermark behind everything */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none hidden md:flex items-center justify-center absolute inset-x-0 top-1/2 -translate-y-1/2 z-0 overflow-hidden"
        >
          <span className="font-display font-bold text-[clamp(10rem,24vw,24rem)] leading-none tracking-[-0.06em] text-black/[0.06] whitespace-nowrap">
            KINETIX
          </span>
        </div>

        {/* Layer 1: Previous Left-Aligned Typography & Spec Strip strictly BEHIND the 3D bike */}
        <div className="relative z-10 pointer-events-none mx-auto w-full max-w-[1440px] px-5 sm:px-8 py-10 lg:py-0 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <motion.div
            style={{ y: heroTextY, opacity: heroTextOpacity }}
            className="lg:col-span-5 pt-4 lg:pt-0"
          >
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE_ENTER }}
              className="font-mono-tech text-xs font-semibold tracking-[0.14em] uppercase text-[#0a0a0c]/80 mb-5"
            >
              Zurich Carbon Lab · 2026 Series
            </motion.p>

            <motion.h1
              variants={APPLE_HEADLINE}
              initial="hidden"
              animate="visible"
              className="font-display font-bold text-[clamp(3.25rem,6.2vw,5.6rem)] leading-[0.94] tracking-[-0.045em] text-[#0a0a0c] text-balance"
            >
              Carbon speed. Absolute gravity.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.85, delay: 0.16, ease: EASE_ENTER }}
              className="text-base sm:text-lg text-[#220f05] leading-relaxed mt-6 max-w-md font-medium"
            >
              Inspect the real 3D carbon chassis right here. Drag to rotate 360° over our signature
              racing-orange studio stage.
            </motion.p>

            {/* Spacer matching button row height; real clickable buttons sit at z-30 */}
            <div className="h-12 mt-9" aria-hidden="true" />

            {/* Minimal SF Pro Spec Strip */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4, ease: EASE_ENTER }}
              className="mt-12 pt-6 border-t border-black/15 grid grid-cols-3 gap-6 max-w-md"
            >
              <div>
                <p className="font-mono-tech text-lg font-bold text-[#0a0a0c] tabular-nums">
                  8.9 kg
                </p>
                <p className="text-[11px] font-medium text-[#291206] mt-0.5">Lightest Chassis</p>
              </div>
              <div>
                <p className="font-mono-tech text-lg font-bold text-[#0a0a0c] tabular-nums">
                  100–200 mm
                </p>
                <p className="text-[11px] font-medium text-[#291206] mt-0.5">Travel Range</p>
              </div>
              <div>
                <p className="font-mono-tech text-lg font-bold text-[#0a0a0c] tabular-nums">
                  62.5°–68°
                </p>
                <p className="text-[11px] font-medium text-[#291206] mt-0.5">Head Angles</p>
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Layer 2: Full-Bleed Transparent 3D Carbon Frame Bike IN FRONT of ALL text & zero canvas seam */}
        <div className="absolute inset-0 z-20">
          <HeroCarbonBike />
          <p className="pointer-events-none hidden sm:block absolute bottom-6 right-8 text-[11px] font-mono-tech font-medium text-[#0a0a0c]/70">
            Drag to orbit 360° · Interactive Carbon Frame Bike
          </p>
        </div>

        {/* Layer 3: Clickable CTAs aligned to the exact same slot as before */}
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center">
          <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 py-10 lg:py-0 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <motion.div
              style={{ y: heroTextY, opacity: heroTextOpacity }}
              className="lg:col-span-5 pt-4 lg:pt-0"
            >
              {/* Invisible matching text height so buttons align identically */}
              <div className="invisible select-none" aria-hidden="true">
                <p className="font-mono-tech text-xs mb-5">Zurich Carbon Lab · 2026 Series</p>
                <div className="font-display font-bold text-[clamp(3.25rem,6.2vw,5.6rem)] leading-[0.94] tracking-[-0.045em]">
                  Carbon speed. Absolute gravity.
                </div>
                <p className="text-base sm:text-lg leading-relaxed mt-6 max-w-md font-medium">
                  Inspect the real 3D carbon chassis right here. Drag to rotate 360° over our
                  signature racing-orange studio stage.
                </p>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.28, ease: EASE_ENTER }}
                className="pointer-events-auto flex flex-wrap items-center gap-3 mt-9"
              >
                <MagneticButton
                  variant="primary"
                  size="lg"
                  onClick={() => onNavigate({ page: 'catalog', category: 'All' })}
                >
                  <span>Explore Bikes</span>
                  <IconArrowRight size={16} />
                </MagneticButton>
                <MagneticButton
                  variant="outline"
                  size="lg"
                  onClick={() => onNavigate({ page: 'categories' })}
                >
                  <span>View Collection</span>
                </MagneticButton>
              </motion.div>

              <div className="mt-12 pt-6 h-[68px]" aria-hidden="true" />
            </motion.div>
          </div>
        </div>
      </section>

      {/* MARQUEE STRIP */}
      <MarqueeBand />

      {/* 2. SIGNATURE LINEUP (Dark Obsidian Cards popping on Racing Orange!) */}
      <section className="mx-auto max-w-[1440px] px-5 sm:px-8 py-24 lg:py-32">
        <motion.div
          variants={REVEAL_UP}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-14"
        >
          <div>
            <p className="text-xs font-mono-tech font-semibold tracking-[0.12em] uppercase text-[#0a0a0c]/75">
              01 · Signature Lineup
            </p>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.04em] text-[#0a0a0c] mt-2.5 text-balance">
              Three platforms built for the high alpine.
            </h2>
          </div>
          <button
            onClick={() => onNavigate({ page: 'catalog', category: 'All' })}
            className="text-sm font-semibold text-[#0a0a0c] hover:underline underline-offset-4 inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            <span>Browse all {bikes.length} bikes</span>
            <IconArrowRight size={15} />
          </button>
        </motion.div>

        <motion.div
          variants={STAGGER_CONTAINER}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
        >
          {featured.map((bike) => (
            <motion.div key={bike.id} variants={REVEAL_UP}>
              <BikeCard
                bike={bike}
                isFavorite={favorites.includes(bike.id)}
                isCompared={compareIds.includes(bike.id)}
                onToggleFavorite={onToggleFavorite}
                onToggleCompare={onToggleCompare}
                onViewDetails={(slug) => onNavigate({ page: 'product', slug })}
              />
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* 02 · MEASURED PRECISION MANIFESTO */}
      <EngineeringMetricsBand />

      {/* 3. MACRO ENGINEERING SHOWCASE (Obsidian Contrast Band) */}
      <section className="relative w-full min-h-[520px] lg:min-h-[660px] flex items-end bg-[#070709] border-y border-black/20 overflow-hidden">
        <img
          ref={macroImgRef}
          src={SUSPENSION_DETAIL_IMAGE}
          alt="Macro closeup of rear racing orange coil suspension shock and CNC rocker linkage"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center will-change-transform"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(0deg, rgba(7,7,9,0.92) 0%, rgba(7,7,9,0.42) 50%, rgba(7,7,9,0.2) 100%)',
          }}
        />
        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 sm:px-8 py-16 lg:py-24">
          <motion.div
            variants={APPLE_HEADLINE}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
            className="max-w-2xl"
          >
            <p className="text-xs font-mono-tech font-semibold tracking-[0.12em] uppercase text-[#ff6214]">
              02 · Coil Kinematics
            </p>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.04em] text-white mt-3 leading-[0.98] text-balance">
              Machined tolerances. Bottomless composure.
            </h2>
            <p className="text-sm sm:text-base text-white/75 leading-relaxed mt-5 max-w-lg">
              High-tensile racing-orange coil springs mated to CNC 7075 rocker yokes isolate
              braking chatter while delivering predictable progression across every square-edge hit.
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-8">
              <MagneticButton
                variant="dark"
                onClick={() => onOpenEngineer(studioBike.model)}
              >
                <span>Calculate Sizing &amp; PSI</span>
                <IconArrowRight size={15} />
              </MagneticButton>
              <button
                onClick={() => onNavigate({ page: 'technology' })}
                className="px-6 py-2.5 rounded-full border border-white/25 text-white text-sm font-medium hover:border-[#ff6214] hover:text-[#ff6214] cursor-pointer transition-colors"
              >
                Explore Kinematics
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 04 · INTERACTIVE DISCIPLINE MATRIX */}
      <DisciplineMatrixSection bikes={bikes} onNavigate={onNavigate} />

      {/* 4. FULL INTERACTIVE 3D CARBON BIKE STUDIO (Orange / Black toggle + Paint Tinting) */}
      <section className="py-24 lg:py-32 border-b border-black/15">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
          <motion.div
            variants={REVEAL_UP}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-10"
          >
            <div className="lg:col-span-7">
              <p className="text-xs font-mono-tech font-semibold tracking-[0.12em] uppercase text-[#0a0a0c]/75">
                03 · Interactive 3D Studio
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.04em] text-[#0a0a0c] mt-2.5 leading-[0.98] text-balance">
                Zoom into the real carbon frame, chain &amp; rotors.
              </h2>
            </div>
            <div className="lg:col-span-5 flex flex-wrap gap-2 lg:justify-end">
              {bikes.slice(0, 5).map((b) => (
                <button
                  key={b.id}
                  onClick={() => setStudioBikeId(b.id)}
                  className={`px-3.5 py-1.5 text-xs font-mono-tech rounded-full border cursor-pointer transition-colors whitespace-nowrap ${
                    studioBikeId === b.id
                      ? 'bg-[#0a0a0c] text-white border-[#0a0a0c] font-semibold'
                      : 'border-black/25 text-[#0a0a0c] hover:bg-black/10'
                  }`}
                >
                  {b.primaryCategory}
                </button>
              ))}
            </div>
          </motion.div>

          <BikeViewer3D
            bike={studioBike}
            selectedColor={studioColor}
            onColorChange={setStudioColor}
            heightClass="h-[460px] sm:h-[580px]"
          />

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-black/15">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono-tech text-[#291206]">
              <span className="font-semibold text-[#0a0a0c]">{studioBike.model}</span>
              <span>{studioBike.frameMaterial}</span>
              <span>
                {studioBike.frontTravelMm}/{studioBike.rearTravelMm} mm Travel
              </span>
              <span>{studioBike.specs.weightKg} kg</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => onOpenEngineer(studioBike.model)}
                className="text-xs font-semibold text-[#0a0a0c] hover:underline underline-offset-4 cursor-pointer"
              >
                Calculate Sizing &amp; PSI
              </button>
              <button
                onClick={() => onNavigate({ page: 'product', slug: studioBike.slug })}
                className="px-5 py-2.5 bg-[#0a0a0c] text-white text-xs font-semibold rounded-full hover:bg-[#1f2026] cursor-pointer transition-colors"
              >
                Configure Full Build
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 06 · CARBON LAYUP & COMPOSITE BREAKDOWN */}
      <CarbonBreakdownSection />

      {/* 07 · COMPLETE 2026 FLEET OVERVIEW */}
      <FullFleetStrip bikes={bikes} onNavigate={onNavigate} />

      {/* 08 · INTERACTIVE KINEMATICS LEVERAGE CURVE LAB */}
      <KinematicsLabBand onOpenEngineer={() => onOpenEngineer(studioBike.model)} />

      {/* 5. CINEMATIC ALPINE EDITORIAL SPREAD */}
      <section className="mx-auto max-w-[1440px] px-5 sm:px-8 py-24 lg:py-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <div className="lg:col-span-7 relative min-h-[360px] lg:min-h-[540px] rounded-[10px] overflow-hidden bg-[#0a0a0c] border border-black/15">
            <img
              ref={editorialImgRef}
              src={EDITORIAL_ALPINE_IMAGE}
              alt="Mountain biker descending a dramatic Swiss alpine granite ridge trail"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            <p className="absolute bottom-5 left-5 text-xs font-mono-tech text-white/90">
              Valais Alps · 2,840m Elevation Test Track
            </p>
          </div>

          <motion.div
            variants={REVEAL_UP}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
            className="lg:col-span-5 flex flex-col justify-between py-2"
          >
            <div>
              <p className="text-xs font-mono-tech font-semibold tracking-[0.12em] uppercase text-[#0a0a0c]/75">
                04 · Provenance &amp; Engineering
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.04em] text-[#0a0a0c] mt-3 leading-[0.98] text-balance">
                Tested on raw granite before reaching your door.
              </h2>
              <p className="text-sm sm:text-base text-[#291206] leading-relaxed mt-5 font-medium">
                Every KINETIX frame undergoes 140,000 laboratory fatigue cycles followed by blind
                field validation on steep Swiss ridge lines. We balance torsional chassis precision
                with forgiving vertical compliance so you stay composed on the final descent.
              </p>
            </div>

            <div className="space-y-4 mt-10 pt-8 border-t border-black/15">
              <div className="flex items-start gap-3.5">
                <IconSuspension size={18} className="shrink-0 mt-0.5 text-[#0a0a0c]" />
                <div>
                  <h4 className="text-sm font-bold text-[#0a0a0c]">
                    Progressive Leverage Curves
                  </h4>
                  <p className="text-xs text-[#291206] mt-0.5">
                    Supple off-the-top sensitivity with ramp-up bottom-out control.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <IconDelivery size={18} className="shrink-0 mt-0.5 text-[#0a0a0c]" />
                <div>
                  <h4 className="text-sm font-bold text-[#0a0a0c]">
                    Torque-Checked Flight Delivery
                  </h4>
                  <p className="text-xs text-[#291206] mt-0.5">
                    95% assembled with a calibrated torque key included inside.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <IconSecurity size={18} className="shrink-0 mt-0.5 text-[#0a0a0c]" />
                <div>
                  <h4 className="text-sm font-bold text-[#0a0a0c]">
                    Lifetime Structural Warranty
                  </h4>
                  <p className="text-xs text-[#291206] mt-0.5">
                    Full carbon and Grade 9 titanium chassis coverage for original owners.
                  </p>
                </div>
              </div>

              <div className="pt-4">
                <MagneticButton
                  variant="primary"
                  onClick={() => onNavigate({ page: 'technology' })}
                >
                  <IconMountain size={15} />
                  <span>Explore Technology</span>
                </MagneticButton>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
      {/* 10 · INSTANT FRAME SIZE & COCKPIT FINDER */}
      <QuickSizeFinderSection
        onOpenEngineer={() => onOpenEngineer(studioBike.model)}
        onNavigate={onNavigate}
      />

      {/* 11 · STUDIO BUILD & DELIVERY TIMELINE */}
      <FulfillmentTimelineSection />

      {/* 12 · GLOBAL FIELD VALIDATION CENTERS */}
      <TestCentersSection />

      {/* 13 · RIDER REVIEWS & FIELD REPORTS */}
      <RiderReviewsSection />

      {/* 14 · QUICK FAQ ACCORDION */}
      <QuickFaqSection onNavigate={onNavigate} />

      {/* 15 · MONUMENTAL CLOSING CTA */}
      <ClosingCtaBand onNavigate={onNavigate} />
    </div>
  );
};
