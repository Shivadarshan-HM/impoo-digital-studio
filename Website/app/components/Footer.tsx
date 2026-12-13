"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "./Footer.module.css";
import type { PublicStudioSettings } from "@/lib/api";
import { scrollToTarget } from "@/lib/scroll";

export default function Footer({
  studioSettings,
}: {
  studioSettings?: PublicStudioSettings | null;
}) {
  const studioName = studioSettings?.studio_name || "IMPOO Digital Studio";
  const phone = studioSettings?.phone || "+91 9739747628";
  const cleanPhoneDigits = phone.replace(/[^0-9]/g, "");
  const telHref = `tel:${phone.replace(/[^0-9+]/g, "")}`;
  const waHref = `https://wa.me/${cleanPhoneDigits}`;
  const footerRef = useRef<HTMLElement>(null);
  const elementsRef = useRef<(HTMLElement | null)[]>([]);

  const addToRefs = (el: HTMLElement | null) => {
    if (el && !elementsRef.current.includes(el)) {
      elementsRef.current.push(el);
    }
  };

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    
    const footer = footerRef.current;
    if (!footer) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      gsap.set(elementsRef.current, { opacity: 1, y: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.set(elementsRef.current, { opacity: 0, y: 24 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: footer,
          start: "top 90%",
          once: true,
        },
      });

      tl.to(elementsRef.current, {
        opacity: 1,
        y: 0,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.1,
      });
    }, footer);

    return () => ctx.revert();
  }, []);

  const scrollToSection = (id: string) => {
    if (id === "hero") {
      scrollToTarget(0);
    } else {
      scrollToTarget(`#${id}`);
    }
  };

  return (
    <footer ref={footerRef} className={styles.footer}>
      <div className={styles.topDivider} aria-hidden="true" />
      
      <div className={styles.container}>
        <div className={styles.grid}>
          {/* Column 1: Brand */}
          <div ref={addToRefs} className={styles.column}>
            <h3 className={styles.brandName}>{studioName}</h3>
            <p className={styles.statement}>
              Capturing timeless photographs and cinematic wedding films that preserve every emotion for generations.
            </p>
          </div>

          {/* Column 2: Navigation */}
          <div ref={addToRefs} className={styles.column}>
            <h4 className={styles.columnTitle}>Navigation</h4>
            <ul className={styles.linkList}>
              <li><button onClick={() => scrollToSection("hero")} className={styles.linkButton}>Home</button></li>
              <li><button onClick={() => scrollToSection("about")} className={styles.linkButton}>About</button></li>
              <li><button onClick={() => scrollToSection("portfolio")} className={styles.linkButton}>Portfolio</button></li>
              <li><button onClick={() => scrollToSection("services")} className={styles.linkButton}>Services</button></li>
              <li><button onClick={() => scrollToSection("contact")} className={styles.linkButton}>Contact</button></li>
            </ul>
          </div>

          {/* Column 3: Contact */}
          <div ref={addToRefs} className={styles.column}>
            <h4 className={styles.columnTitle}>Contact</h4>
            <div className={styles.contactDetails}>
              <p>Ravikumar Aradhya</p>
              <p><a href={telHref} className={styles.phoneLink}>{phone}</a></p>
              <p className={styles.address}>
                {studioSettings?.address ? (
                  studioSettings.address
                ) : (
                  <>
                    N.G Complex<br />
                    Belaganahalli Road<br />
                    Opposite Police Station<br />
                    Heggadadevanakote<br />
                    Karnataka – 571114
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Column 4: Follow */}
          <div ref={addToRefs} className={styles.column}>
            <h4 className={styles.columnTitle}>Follow</h4>
            <ul className={styles.linkList}>
              <li>
                <a href="https://www.instagram.com/impoophotography?utm_source=qr&igsh=MTYzazdqN29jdzNpaA%3D%3D" target="_blank" rel="noopener noreferrer" className={styles.socialLink}>
                  Instagram
                </a>
              </li>
              <li>
                <a href={waHref} target="_blank" rel="noopener noreferrer" className={styles.socialLink}>
                  WhatsApp
                </a>
              </li>
              <li>
                <a href="https://maps.app.goo.gl/Hf8Cck1eZVhW9ca77" target="_blank" rel="noopener noreferrer" className={styles.socialLink}>
                  Google Maps
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div ref={addToRefs} className={styles.bottomBarWrapper}>
          <div className={styles.bottomDivider} aria-hidden="true" />
          <div className={styles.bottomBar}>
            <p className={styles.copyright}>
              © 2026 IMPOO Digital Studio.<br className={styles.mobileBreak} /> All Rights Reserved.
            </p>
            <p className={styles.credit}>
              Designed & Developed by<br className={styles.mobileBreak} /> IMPOO Digital Studio
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
