"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ThreeDBendCarousel, { ThreeDBendCarouselRef } from "@/components/lightswind/3d-bend-carousel";
import { StarsBackground } from "@/components/animate-ui/components/backgrounds/stars";
import { scrollToTarget } from "@/lib/scroll";

const services = [
  {
    image: "/portfolio/reception/photo-37.jpeg",
    title: "Wedding Photography",
    subtitle: "Timeless Storytelling",
    badge: "01",
    tag: "Photography",
    description: "Timeless storytelling through elegant, emotion-driven imagery crafted around real moments and refined details.",
  },
  {
    image: "/portfolio/wedding/photo-12.jpeg",
    title: "Wedding Cinematography",
    subtitle: "Cinematic Intent",
    badge: "02",
    tag: "Video",
    description: "Every glance, every emotion in motion, filmed with cinematic intent so your day can be felt again with depth.",
  },
  {
    image: "/portfolio/reception/photo-5.jpg",
    title: "Pre Wedding Stories",
    subtitle: "Intimate Frames",
    badge: "03",
    tag: "Session",
    description: "Beautiful stories before the vows, reflecting your personalities in frames that balance elegance and connection.",
  },
  {
    image: "/portfolio/reception/photo-31.jpeg",
    title: "Luxury Wedding Albums",
    subtitle: "Archival Quality",
    badge: "04",
    tag: "Print",
    description: "Designed to preserve memories for generations, curated with craftsmanship and a timeless editorial finish.",
  },
];

export default function ServicesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const carouselRef = useRef<ThreeDBendCarouselRef>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mqMobile = window.matchMedia("(max-width: 767px)");

    const syncFlags = () => {
      setReducedMotion(mqMotion.matches);
      setIsMobile(mqMobile.matches);
    };
    syncFlags();

    mqMotion.addEventListener("change", syncFlags);
    mqMobile.addEventListener("change", syncFlags);
    return () => {
      mqMotion.removeEventListener("change", syncFlags);
      mqMobile.removeEventListener("change", syncFlags);
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion) return;

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      triggerRef.current = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: `+=${(services.length - 1) * 70}%`,
        pin: true,
        anticipatePin: 1,
        scrub: true,
        onUpdate: (self) => {
          if (carouselRef.current) {
            carouselRef.current.setProgress(self.progress, true);
          }
        },
      });
    }, section);

    return () => {
      triggerRef.current = null;
      ctx.revert();
    };
  }, [reducedMotion]);

  const handleSelectService = (index: number) => {
    if (reducedMotion) {
      setActiveIndex(index);
      carouselRef.current?.goTo(index);
      return;
    }

    const st = triggerRef.current;
    if (st) {
      const targetProgress = index / Math.max(1, services.length - 1);
      const targetY = st.start + (st.end - st.start) * targetProgress;
      scrollToTarget(targetY);
    }
  };

  return (
    <section
      ref={sectionRef}
      id="services"
      className="relative w-full text-zinc-900 overflow-hidden bg-[#FAF8F5]"
      aria-labelledby="services-heading"
    >
      {/* Background with Stars */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <StarsBackground
          starColor="#C8A86B"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,_#FAF8F5_0%,_#EBE4D5_100%)] opacity-60"
        />
      </div>

      {/* Pinned container (pinned by GSAP ScrollTrigger — avoid nested CSS sticky) */}
      <div className="h-[100dvh] w-full flex flex-col md:flex-row items-center justify-between overflow-hidden pt-16 pb-3 md:py-0">
        {/* LEFT SIDE - Service Information */}
        <div className="w-full md:w-1/2 shrink-0 md:h-full flex flex-col justify-center px-6 md:px-16 lg:px-24 z-20">
          <div className="mb-2 md:mb-10">
            <p className="text-xs md:text-sm uppercase tracking-[0.2em] text-[#C8A86B] font-semibold mb-1 md:mb-4">
              Services
            </p>
            <h2
              id="services-heading"
              className="text-2xl sm:text-3xl md:text-5xl lg:text-6xl font-light tracking-tight leading-tight"
            >
              Crafted Experiences,<br />
              <span className="font-serif italic text-zinc-500">Beyond Photography.</span>
            </h2>
          </div>

          {/* Interactive Service Step Pills (always accessible, especially for reduced-motion) */}
          <div className="flex items-center gap-2 mb-2 md:mb-6">
            {services.map((service, index) => (
              <button
                key={service.badge}
                type="button"
                onClick={() => handleSelectService(index)}
                aria-label={`Show ${service.title}`}
                aria-pressed={activeIndex === index}
                className={`px-2.5 py-1 rounded-full text-[11px] font-mono tracking-wider transition-all cursor-pointer border ${
                  activeIndex === index
                    ? "bg-[#C8A86B] text-zinc-950 border-[#C8A86B] font-semibold"
                    : "bg-white/60 text-zinc-600 border-zinc-300/80 hover:border-[#C8A86B]"
                }`}
              >
                {service.badge}
              </button>
            ))}
          </div>

          {/* Animated Text Block that changes based on activeIndex */}
          <div className="relative min-h-[112px] sm:min-h-[128px] md:h-44">
            {services.map((service, index) => (
              <div
                key={service.badge}
                className={`absolute top-0 left-0 w-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  activeIndex === index
                    ? "opacity-100 translate-y-0 pointer-events-auto"
                    : "opacity-0 translate-y-6 pointer-events-none"
                }`}
              >
                <div className="flex items-center gap-3 md:gap-4 mb-1.5 md:mb-3">
                  <span className="text-lg md:text-3xl font-light text-[#C8A86B]">
                    {service.badge}
                  </span>
                  <h3 className="text-base sm:text-lg md:text-2xl font-medium">
                    {service.title}
                  </h3>
                </div>
                <p className="text-zinc-600 leading-relaxed text-xs sm:text-sm md:text-lg max-w-md">
                  {service.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT SIDE - 3D Bend Carousel */}
        <div className="w-full md:w-1/2 flex-1 min-h-0 md:h-full flex items-center justify-center relative">
          <ThreeDBendCarousel
            ref={carouselRef}
            items={services}
            orientation="vertical"
            curveDirection="concave"
            grayscaleInactive={false}
            showGlare={false}
            itemWidth={isMobile ? 175 : 330}
            aspectRatio={0.75}
            gap={isMobile ? -14 : -35}
            perspective={1200}
            bendAngle={isMobile ? 30 : 45}
            depth={isMobile ? 190 : 400}
            snap={reducedMotion}
            loop={false}
            autoPlay={false}
            enableWheel={false}
            enableDrag={reducedMotion}
            enableKeyboard={reducedMotion}
            showControls={reducedMotion}
            showIndicators={false}
            onActiveChange={setActiveIndex}
            onItemClick={(_, idx) => handleSelectService(idx)}
            className="w-full h-full md:h-[115vh]"
          />

          {/* Foreground blend gradient to soften edges of the carousel */}
          <div className="absolute inset-y-0 right-0 w-16 md:w-32 bg-gradient-to-l from-[#FAF8F5] to-transparent pointer-events-none z-10" />
          <div className="absolute inset-y-0 left-0 w-16 md:w-32 bg-gradient-to-r from-[#FAF8F5] to-transparent pointer-events-none z-10" />
          <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#FAF8F5] to-transparent pointer-events-none z-10 md:hidden" />
        </div>
      </div>
    </section>
  );
}
