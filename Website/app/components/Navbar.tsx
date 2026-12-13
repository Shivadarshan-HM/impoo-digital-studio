"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import { scrollToTarget } from "@/lib/scroll";

const navItems = [
  { label: "Home", href: "#hero" },
  { label: "Work", href: "#portfolio" },
  { label: "Services", href: "#services" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
];

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [overLight, setOverLight] = useState(false);
  const [activeHref, setActiveHref] = useState("#hero");
  const overLightRef = useRef(false);
  const activeHrefRef = useRef("#hero");

  useEffect(() => {
    let rafId: number | null = null;

    const measure = () => {
      rafId = null;
      const probeY = 44;
      const heroEl = document.getElementById("hero");

      const inDarkHero = heroEl
        ? (() => {
            const rect = heroEl.getBoundingClientRect();
            return rect.top <= probeY && rect.bottom > probeY;
          })()
        : false;

      const nextOverLight = Boolean(heroEl) && !inDarkHero;
      if (nextOverLight !== overLightRef.current) {
        overLightRef.current = nextOverLight;
        setOverLight(nextOverLight);
      }

      const sectionIds = ["contact", "about", "services", "portfolio", "hero"];
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= window.innerHeight * 0.35) {
            const nextHref = `#${id}`;
            if (nextHref !== activeHrefRef.current) {
              activeHrefRef.current = nextHref;
              setActiveHref(nextHref);
            }
            break;
          }
        }
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(measure);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    measure();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const navigateToSection = (href: string) => {
    setMobileMenuOpen(false);
    activeHrefRef.current = href;
    setActiveHref(href);

    if (href === "#hero" || href === "#") {
      if (window.location.pathname === "/") {
        scrollToTarget(0);
      } else {
        window.location.href = "/";
      }
      return;
    }

    const id = href.replace("#", "");
    const target = document.getElementById(id);
    if (target) {
      scrollToTarget(target);
    } else {
      window.location.href = `/${href}`;
    }
  };

  return (
    <>
      <nav
        data-hero-nav
        className="fixed top-0 left-0 right-0 z-50 bg-transparent transition-colors duration-300"
        role="navigation"
        aria-label="Main navigation"
      >
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 md:px-14 lg:px-20">
          <div className="flex items-center justify-between h-20 md:h-24">
            {/* Left: IMPO DIGITAL STUDIO Brand Lockup */}
            <Link
              href="/"
              className="flex flex-col items-start leading-none cursor-pointer group z-50"
            >
              <span
                className={`text-lg md:text-xl tracking-[0.28em] font-medium uppercase transition-colors duration-300 ${
                  overLight && !mobileMenuOpen
                    ? "text-[#16110D] group-hover:text-[#D89C56]"
                    : "text-[#F5EFE6] group-hover:text-[#E5D1B0]"
                }`}
                style={{ fontFamily: "var(--font-brand), var(--font-cormorant), serif" }}
              >
                IMPO
              </span>
              <span
                className={`mt-1 text-[0.55rem] md:text-[0.6rem] tracking-[0.34em] uppercase font-medium transition-colors duration-300 ${
                  overLight && !mobileMenuOpen ? "text-[#5C5349]" : "text-[#C4B8A8]"
                }`}
                style={{ fontFamily: "var(--font-manrope), sans-serif" }}
              >
                DIGITAL STUDIO
              </span>
            </Link>

            {/* Center: Editorial Flat Links */}
            <ul className="hidden lg:flex items-center gap-9">
              {navItems.map((item) => {
                const isActive = activeHref === item.href;
                return (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      onClick={(e) => {
                        e.preventDefault();
                        navigateToSection(item.href);
                      }}
                      className={`relative py-2 text-xs md:text-[13px] tracking-[0.06em] transition-colors duration-200 cursor-pointer ${
                        overLight
                          ? isActive
                            ? "text-[#16110D] font-medium"
                            : "text-[#5C5349] hover:text-[#16110D]"
                          : isActive
                            ? "text-[#F5EFE6] font-medium"
                            : "text-[#C4B8A8] hover:text-[#F5EFE6]"
                      }`}
                      style={{ fontFamily: "var(--font-manrope), sans-serif" }}
                    >
                      {item.label}
                      <span
                        className={`absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#D89C56] transition-transform duration-300 origin-left ${
                          isActive ? "scale-x-100" : "scale-x-0"
                        }`}
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                );
              })}
            </ul>

            {/* Right: Book a Shoot Outline Button + Mobile Toggle */}
            <div className="flex items-center gap-3 z-50">
              <button
                type="button"
                onClick={() => navigateToSection("#contact")}
                className={`hidden sm:inline-flex items-center gap-2.5 px-4 sm:px-5 py-2.5 rounded-lg border text-xs md:text-[13px] transition-all duration-200 cursor-pointer ${
                  overLight && !mobileMenuOpen
                    ? "border-[#16110D]/25 bg-transparent text-[#16110D] hover:border-[#16110D] hover:bg-[#16110D] hover:text-[#F5EFE6]"
                    : "border-[#F5EFE6]/25 bg-transparent text-[#F5EFE6] hover:border-[#E5D1B0] hover:bg-[#E5D1B0] hover:text-[#16110D]"
                }`}
                style={{ fontFamily: "var(--font-manrope), sans-serif" }}
              >
                <span>Book a Shoot</span>
                <ArrowRight size={14} />
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className={`lg:hidden inline-flex items-center justify-center p-2.5 rounded-lg border transition-colors cursor-pointer ${
                  overLight && !mobileMenuOpen
                    ? "border-[#16110D]/20 bg-transparent text-[#16110D] hover:border-[#16110D]"
                    : "border-[#F5EFE6]/20 bg-transparent text-[#F5EFE6] hover:text-[#E5D1B0] hover:border-[#E5D1B0]"
                }`}
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-[#16110D]/95 backdrop-blur-2xl flex flex-col justify-between px-8 pt-28 pb-12 lg:hidden">
          <div className="flex flex-col items-start gap-5 max-w-sm mx-auto w-full my-auto">
            {navItems.map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => navigateToSection(item.href)}
                className="group w-full text-left flex items-center justify-between py-2.5 text-3xl text-[#F5EFE6] hover:text-[#D89C56] font-light transition-colors border-b border-[#F5EFE6]/10 cursor-pointer"
                style={{ fontFamily: "var(--font-cormorant-garamond), Georgia, serif" }}
              >
                <span>{item.label}</span>
                <ArrowRight
                  size={18}
                  className="opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all text-[#D89C56]"
                />
              </button>
            ))}
          </div>

          <div className="text-center max-w-sm mx-auto w-full pt-8 border-t border-[#F5EFE6]/10 flex flex-col items-center gap-5">
            <button
              type="button"
              onClick={() => navigateToSection("#contact")}
              className="inline-flex items-center justify-center gap-2.5 w-full py-3.5 rounded-lg bg-[#E5D1B0] text-[#16110D] text-xs font-medium uppercase tracking-[0.18em] cursor-pointer"
              style={{ fontFamily: "var(--font-manrope), sans-serif" }}
            >
              <span>Book a Shoot</span>
              <ArrowRight size={14} />
            </button>
            <p
              className="text-[#E5D1B0] text-xs tracking-[0.28em] uppercase font-medium"
              style={{ fontFamily: "var(--font-brand), serif" }}
            >
              IMPO DIGITAL STUDIO
            </p>
          </div>
        </div>
      )}
    </>
  );
}
