"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { scrollToTarget } from "@/lib/scroll";

export default function HeroSection() {
  const scrollToSection = (id: string) => {
    scrollToTarget(`#${id}`);
  };

  return (
    <section
      id="hero"
      aria-label="IMPO Digital Studio Hero"
      className="relative w-full min-h-[100dvh] bg-[#16110D] text-[#F5EFE6] overflow-hidden"
    >
      <div
        data-hero-reveal
        className="relative w-full min-h-[100dvh] flex items-end md:items-center overflow-hidden"
      >
        {/* Background Golden-Hour Portrait (Framed top on mobile, right-aligned full-height on desktop) */}
        <div
          data-hero-image
          className="absolute inset-x-0 top-0 h-[56dvh] md:inset-0 md:h-full z-0 will-change-transform"
        >
          <Image
            src="/images/hero-portrait.jpg"
            alt="Golden hour bridal portrait framed by an arch — IMPO Digital Studio"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[76%_24%] md:object-[78%_center]"
          />

          {/* Warm Espresso Atmospheric Gradient Blending Portrait Seamlessly Left-to-Right (Desktop) */}
          <div
            className="absolute inset-0 pointer-events-none hidden md:block"
            style={{
              background:
                "linear-gradient(90deg, #16110D 0%, #16110D 36%, rgba(22, 17, 13, 0.88) 49%, rgba(22, 17, 13, 0.35) 68%, rgba(22, 17, 13, 0.08) 100%), linear-gradient(180deg, rgba(22, 17, 13, 0.55) 0%, transparent 22%, transparent 82%, rgba(22, 17, 13, 0.72) 100%)",
            }}
            aria-hidden="true"
          />

          {/* Mobile Soft Edge Fade Into Lower Espresso Typography Band */}
          <div
            className="absolute inset-0 pointer-events-none md:hidden"
            style={{
              background:
                "linear-gradient(180deg, rgba(22, 17, 13, 0.52) 0%, rgba(22, 17, 13, 0.08) 30%, rgba(22, 17, 13, 0.25) 58%, rgba(22, 17, 13, 0.85) 84%, #16110D 100%)",
            }}
            aria-hidden="true"
          />
        </div>

        {/* Main Editorial Copy */}
        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-10 md:px-14 lg:px-20 pt-[40dvh] pb-10 sm:pb-14 md:py-28">
          <div className="max-w-xl">
            {/* Eyebrow + Horizontal Rule */}
            <div data-hero-content className="flex items-center gap-4 mb-4 sm:mb-6 md:mb-8">
              <span
                className="text-[10px] sm:text-xs tracking-[0.28em] uppercase text-[#C4B8A8] font-medium"
                style={{ fontFamily: "var(--font-manrope), sans-serif" }}
              >
                PHOTOGRAPHY STUDIO
              </span>
              <span className="h-[1px] w-10 sm:w-12 bg-[#C4B8A8]/45" aria-hidden="true" />
            </div>

            {/* Editorial Serif Headline */}
            <h1
              data-hero-headline
              className="text-[2.65rem] sm:text-[3.8rem] md:text-[5rem] lg:text-[5.5rem] font-normal leading-[1.02] tracking-[-0.02em] text-[#F5EFE6] mb-4 sm:mb-6 md:mb-7"
              style={{
                fontFamily: "var(--font-cormorant-garamond), 'Cormorant Garamond', Georgia, serif",
              }}
            >
              <span className="block">Capturing</span>
              <span className="block">Stories That</span>
              <span className="block italic text-[#D89C56] font-normal">
                Feel Real
              </span>
            </h1>

            {/* Supporting Copy */}
            <p
              data-hero-description
              className="text-[13.5px] sm:text-base md:text-[17px] leading-[1.65] sm:leading-[1.7] text-[#C4B8A8] max-w-md mb-6 sm:mb-8 md:mb-10 font-light"
              style={{ fontFamily: "var(--font-manrope), sans-serif" }}
            >
              A creative studio for photography and visual storytelling — for people,
              brands and moments that truly matter.
            </p>

            {/* Dual CTA Row */}
            <div data-hero-actions className="flex flex-wrap items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => scrollToSection("contact")}
                className="inline-flex items-center gap-2.5 px-5 py-3 sm:px-6 sm:py-3.5 rounded-lg bg-[#E5D1B0] text-[#16110D] text-xs sm:text-sm font-medium tracking-wide hover:bg-[#F0DFC2] transition-colors duration-200 cursor-pointer shadow-lg"
                style={{ fontFamily: "var(--font-manrope), sans-serif" }}
              >
                <span>Book a Shoot</span>
                <ArrowRight size={15} />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection("portfolio")}
                className="inline-flex items-center justify-center px-5 py-3 sm:px-6 sm:py-3.5 rounded-lg border border-[#F5EFE6]/30 bg-[#16110D]/35 text-[#F5EFE6] text-xs sm:text-sm font-medium tracking-wide hover:border-[#E5D1B0] hover:text-[#E5D1B0] transition-colors duration-200 cursor-pointer"
                style={{ fontFamily: "var(--font-manrope), sans-serif" }}
              >
                View Work
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
