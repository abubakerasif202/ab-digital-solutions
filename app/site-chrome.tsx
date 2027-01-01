"use client";

import { Phone } from "lucide-react";
import { ABBrandImage } from "./components/brand/ABBrandImage";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ArrowIcon } from "./icons";
import { MotionPauseButton, SceneMotionController } from "./components/motion/SceneMotionController";
import { siteConfig } from "./site-config";
import "./styles/scenes-motion.css";

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileCtaVisible, setMobileCtaVisible] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  // Keep speculative assets off media-heavy pages until the menu opens.
  const prefetchNavigation = (pathname !== "/" && pathname !== "/studio" && pathname !== "/experience") || menuOpen;
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const mobileBarRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const originRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const origin = originRef.current;
    if (!origin || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      headerRef.current?.toggleAttribute("data-scrolled", !entry.isIntersecting);
    });
    observer.observe(origin);
    return () => observer.disconnect();
  }, []);

  const topSentinelRef = useRef<HTMLDivElement>(null);
  const ctaShown = mobileCtaVisible && !menuOpen;

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(([entry]) => {
      root.style.setProperty("--sticky-height", `${entry.borderBoxSize[0].blockSize}px`);
    });
    observer.observe(header);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--sticky-height");
    };
  }, []);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    menuButtonRef.current?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    // Set after hydration so the no-script second row stays usable.
    nav.inert = !menuOpen;
    if (!menuOpen) return;
    nav.scrollTop = 0;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && menuOpen) {
        closeMenu();
        return;
      }

      if (event.key !== "Tab" || !menuOpen || !navRef.current) return;

      const navItems = Array.from(
        navRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      const focusableItems = [menuButtonRef.current, ...navItems].filter(
        (item): item is HTMLElement => item !== null,
      );
      const firstItem = focusableItems[0];
      const lastItem = focusableItems.at(-1);

      if (!firstItem || !lastItem) return;
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if ((event.shiftKey && document.activeElement === navItems[0]) ||
                 (!event.shiftKey && document.activeElement === lastItem)) {
        event.preventDefault();
        firstItem.focus({ preventScroll: true });
      }
    };

    const backgroundRegions = [
      document.querySelector(".skip-link"),
      document.querySelector(".brand"),
      document.querySelector(".header-actions"),
      document.querySelector(".nav-shortcuts"),
      document.getElementById("main-content"),
      document.querySelector(".site-footer"),
    ].filter((element): element is HTMLElement => element instanceof HTMLElement && !element.inert);

    window.addEventListener("resize", closeMenu);
    window.addEventListener("popstate", closeMenu);
    document.addEventListener("keydown", onKeyDown);
    document.body.classList.add("nav-open");
    backgroundRegions.forEach((region) => {
      region.inert = true;
    });
    let focusFrame: number | null = null;
    const focusFirstLink = () => {
      const firstLink = navRef.current?.querySelector<HTMLElement>("a");
      if (!firstLink) return;
      if (window.getComputedStyle(firstLink).visibility === "visible") {
        firstLink.focus({ preventScroll: true });
        if (document.activeElement === firstLink) return;
      }
      focusFrame = window.requestAnimationFrame(focusFirstLink);
    };
    focusFrame = window.requestAnimationFrame(focusFirstLink);
    return () => {
      if (focusFrame !== null) window.cancelAnimationFrame(focusFrame);
      window.removeEventListener("resize", closeMenu);
      window.removeEventListener("popstate", closeMenu);
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("nav-open");
      backgroundRegions.forEach((region) => {
        region.inert = false;
      });
    };
  }, [menuOpen, closeMenu]);

  // Restrained mobile Call + Quote bar: hidden until hero passes, hidden over #contact, footer, or occupied text/controls.
  useEffect(() => {
    const mobileViewport = window.matchMedia("(max-width: 720px)");
    const eligibleRoute = pathname !== "/privacy" && pathname !== "/terms" && pathname !== "/contact" && pathname !== "/studio";
    const heroTarget = document.querySelector(".folio-hero, .gr-wi-hero, .gr-cs-hero, .service-hero, .studio-about") ?? topSentinelRef.current;
    const conversionAreas = Array.from(new Set([
      document.getElementById("contact"),
      document.querySelector(".site-footer"),
      ...Array.from(document.querySelectorAll("[data-conversion-area]")),
    ].filter((element): element is Element => element !== null)));
    const BAND_SELECTOR = "#main-content :is(form, input, select, textarea)";
    const BAND_CHUNK = 80;

    const SHOW_DELAY_MS = 120;
    const visibleConversionAreas = new Set<Element>();
    const observedConversionAreas = new Set<Element>();
    const bandOccupants = new Set<Element>();
    let heroObserved = false;
    let heroInView = true;
    let showTimer: number | null = null;
    let rendered = false;
    let tracking = false;
    let heroObserver: IntersectionObserver | null = null;
    let conversionObserver: IntersectionObserver | null = null;
    let bandObserver: IntersectionObserver | null = null;
    let resizeTimer: number | null = null;
    let bandReady = false;
    let bandGeneration = 0;
    let chunkHandle: number | null = null;

    const publish = (visible: boolean) => {
      if (visible === rendered) return;
      rendered = visible;
      setMobileCtaVisible(visible);
    };
    const evaluate = () => {
      if (showTimer !== null) {
        window.clearTimeout(showTimer);
        showTimer = null;
      }
      const clear = eligibleRoute
        && mobileViewport.matches
        && heroObserved
        && !heroInView
        && observedConversionAreas.size === conversionAreas.length
        && visibleConversionAreas.size === 0
        && bandReady
        && bandOccupants.size === 0;
      if (!clear) {
        publish(false);
        return;
      }
      if (rendered) return;
      showTimer = window.setTimeout(() => {
        showTimer = null;
        publish(true);
      }, SHOW_DELAY_MS);
    };

    const buildBandObserver = () => {
      bandObserver?.disconnect();
      bandOccupants.clear();
      bandReady = false;
      const generation = ++bandGeneration;
      // Avoid forced synchronous reflow (getComputedStyle/offsetHeight) during first scroll:
      // the mobile bar is 60px tall + 12px bottom inset + 12px safety buffer = 84px.
      const band = 84;
      bandObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) bandOccupants.add(entry.target);
          else bandOccupants.delete(entry.target);
        });
        evaluate();
      }, { rootMargin: `${-Math.max(0, window.innerHeight - band)}px 0px 0px 0px`, threshold: 0 });
      const targets = Array.from(document.querySelectorAll(BAND_SELECTOR));
      const observer = bandObserver;
      let index = 0;
      const step = () => {
        chunkHandle = null;
        if (generation !== bandGeneration || !tracking) return;
        const end = Math.min(index + BAND_CHUNK, targets.length);
        for (; index < end; index += 1) observer.observe(targets[index]);
        if (index < targets.length) {
          chunkHandle = window.setTimeout(step, 24);
        } else {
          bandReady = true;
          evaluate();
        }
      };
      step();
    };
    const onResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        if (tracking) buildBandObserver();
      }, 150);
    };

    const stopTracking = () => {
      if (!tracking) return;
      tracking = false;
      heroObserver?.disconnect();
      conversionObserver?.disconnect();
      bandObserver?.disconnect();
      visibleConversionAreas.clear();
      observedConversionAreas.clear();
      bandOccupants.clear();
      bandReady = false;
      bandGeneration += 1;
      if (chunkHandle !== null) window.clearTimeout(chunkHandle);
      chunkHandle = null;
      heroObserved = false;
      heroInView = true;
      window.removeEventListener("resize", onResize);
      if (showTimer !== null) window.clearTimeout(showTimer);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      showTimer = null;
      resizeTimer = null;
      publish(false);
    };
    const startTracking = () => {
      if (tracking || !mobileViewport.matches || !eligibleRoute || !heroTarget) return;
      tracking = true;
      heroObserver = new IntersectionObserver(([entry]) => {
        if (!entry) return;
        heroObserved = true;
        heroInView = entry.isIntersecting;
        evaluate();
      }, { threshold: 0 });
      heroObserver.observe(heroTarget);
      conversionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          observedConversionAreas.add(entry.target);
          if (entry.isIntersecting) visibleConversionAreas.add(entry.target);
          else visibleConversionAreas.delete(entry.target);
        });
        evaluate();
      }, { threshold: 0 });
      conversionAreas.forEach((element) => conversionObserver?.observe(element));
      buildBandObserver();
      window.addEventListener("resize", onResize, { passive: true });
    };
    const START_DELAY_MS = 250;
    const hasIdle = typeof window.requestIdleCallback === "function";
    let idleHandle: number | null = null;
    let startTimer: number | null = null;
    const cancelIdle = () => {
      if (startTimer !== null) window.clearTimeout(startTimer);
      startTimer = null;
      if (idleHandle === null) return;
      if (hasIdle) window.cancelIdleCallback(idleHandle);
      else window.clearTimeout(idleHandle);
      idleHandle = null;
    };
    const handleViewportChange = () => {
      cancelIdle();
      if (!mobileViewport.matches) return stopTracking();
      const begin = () => {
        idleHandle = null;
        startTracking();
      };
      startTimer = window.setTimeout(() => {
        startTimer = null;
        idleHandle = hasIdle ? window.requestIdleCallback(begin, { timeout: 1500 }) : window.setTimeout(begin, 0);
      }, START_DELAY_MS);
    };

    mobileViewport.addEventListener("change", handleViewportChange);
    handleViewportChange();

    return () => {
      cancelIdle();
      stopTracking();
      mobileViewport.removeEventListener("change", handleViewportChange);
    };
  }, [pathname]);

  useEffect(() => {
    if (pathname !== "/") return;
    // Mobile nav drawer is hidden until opened (and handleMenuToggle computes the active section on open),
    // so skip continuous section-tracking React re-renders during mobile scrolling.
    const desktopNav = window.matchMedia("(min-width: 961px)");
    const sections = ["work", "services", "pricing", "about", "contact"]
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);
    if (sections.length === 0) return;

    let observer: IntersectionObserver | undefined;
    const trackReadingLine = () => {
      observer?.disconnect();
      if (!desktopNav.matches) return;
      const visibleSections = new Set<string>();
      const line = Math.floor(window.innerHeight / 2);
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) visibleSections.add(entry.target.id);
            else visibleSections.delete(entry.target.id);
          });
          const next = sections.find((section) => visibleSections.has(section.id))?.id ?? null;
          setActiveSection((prev) => (prev === next ? prev : next));
        },
        { rootMargin: `${-line}px 0px ${line - window.innerHeight + 2}px 0px`, threshold: 0 },
      );
      sections.forEach((section) => observer?.observe(section));
    };
    trackReadingLine();
    desktopNav.addEventListener("change", trackReadingLine);
    window.addEventListener("resize", trackReadingLine, { passive: true });
    return () => {
      observer?.disconnect();
      desktopNav.removeEventListener("change", trackReadingLine);
      window.removeEventListener("resize", trackReadingLine);
      setActiveSection(null);
    };
  }, [pathname]);

  const handleMenuToggle = () => {
    if (menuOpen) return closeMenu();
    const button = menuButtonRef.current;
    const nav = navRef.current;
    if (!button || !nav) return;
    const bounds = button.getBoundingClientRect();
    const right = document.documentElement.clientWidth - bounds.right;
    if (pathname === "/") {
      const readingLine = window.innerHeight * 0.5;
      const current = document.querySelectorAll<HTMLElement>("#work, #services, #pricing, #about, #contact");
      setActiveSection(Array.from(current).find((section) => {
        const { top, bottom } = section.getBoundingClientRect();
        return top <= readingLine && bottom > readingLine;
      })?.id ?? null);
    }
    // One click-time snapshot, never a scroll or animation-frame measurement.
    nav.style.setProperty("--menu-top", `${bounds.top}px`);
    nav.style.setProperty("--menu-right", `${right}px`);
    nav.style.setProperty("--pill-width", `${bounds.width}px`);
    nav.style.setProperty("--pill-height", `${bounds.height}px`);
    setMenuOpen(true);
  };

  const handleNavLinkClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!menuOpen) return;
    const { hash, pathname: destination } = new URL(event.currentTarget.href);
    if (pathname === "/" && destination === "/" && hash) setActiveSection(hash.slice(1));
    // Unlock scrolling and remove inert before the router handles the fragment.
    flushSync(closeMenu);
  };

  const routeSection = pathname.startsWith("/work") ? "work"
    : pathname.startsWith("/services") ? "services"
    : pathname.startsWith("/guides") ? "pricing"
    : pathname.startsWith("/about") ? "about"
    : pathname.startsWith("/contact") ? "contact"
    : pathname.startsWith("/experience") || pathname.startsWith("/demo") ? "experience"
    : pathname.startsWith("/studio") ? "studio"
    : null;
  const navLinkCurrent = (id: string) => (routeSection === id ? "page" : pathname === "/" && activeSection === id ? "location" : undefined);
  const navLinkClass = (id: string) => (navLinkCurrent(id) ? "is-active" : undefined);
  const quoteHref = pathname === "/" || pathname === "/contact" ? "#project-enquiry" : "/contact#project-enquiry";

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SceneMotionController />
      <div ref={originRef} className="cta-sentinel" aria-hidden="true" />
      <header className="site-header" ref={headerRef} data-mobile-bar-visible={ctaShown ? "true" : undefined}>
        <noscript><style>{`
          .site-header { position: relative; }
          .site-header .nav-wrap { flex-wrap: wrap; padding-block: 8px; }
          .site-header .menu-toggle, .site-header .nav-shortcuts, .site-header .menu-backdrop { display: none; }
          .site-header .menu-shell { display: contents; }
          .site-header .site-nav { display: flex; flex-wrap: wrap; gap: 0 16px; visibility: visible; opacity: 1; position: static; order: 4; width: 100%; max-height: none; padding: 0; border: 0; outline: 0; box-shadow: none; background: none; clip-path: none; pointer-events: auto; }
          .site-header .site-nav > a, .site-header .site-nav .nav-secondary-group a { width: auto; min-height: 44px; padding: 0; border: 0; font: 500 .875rem var(--font-sans); }
          .site-header .site-nav .nav-secondary-group { display: contents; }
          .site-header .site-nav :is(.nav-secondary-label, .nav-phone, .nav-quote), .site-header .site-nav::before { display: none; }
        `}</style></noscript>
        <div className={`container nav-wrap${pathname === "/" ? " nav-wrap--home" : ""}`}>
          <Link prefetch={prefetchNavigation} className="brand" href="/" aria-label="AB Web Studio home">
            <ABBrandImage decorative eager />
          </Link>

          <div className="nav-shortcuts">
            <Link href="/work" prefetch={prefetchNavigation} aria-current={navLinkCurrent("work")}>Work</Link>
            {pathname === "/" && (
              <>
                <a href="#services" aria-current={navLinkCurrent("services")}>Services</a>
                <a href="#pricing" aria-current={navLinkCurrent("pricing")}>Pricing</a>
                <a href="#about" aria-current={navLinkCurrent("about")}>About</a>
              </>
            )}
            <Link href="/studio" prefetch={false} aria-current={navLinkCurrent("studio")}>Virtual Studio</Link>
          </div>

          <div
            className="menu-shell"
            role={menuOpen ? "dialog" : undefined}
            aria-modal={menuOpen || undefined}
            aria-label={menuOpen ? "Site menu" : undefined}
          >
            <div className="menu-backdrop" aria-hidden="true" onClick={closeMenu} />
            <button
              ref={menuButtonRef}
              className="menu-toggle"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="primary-navigation"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={handleMenuToggle}
            >
              <span className="menu-label" aria-hidden="true">{menuOpen ? "Close" : "Menu"}</span>
              <span className="menu-bars" aria-hidden="true"><i /><i /></span>
            </button>

            <nav
              ref={navRef}
              id="primary-navigation"
              className={`site-nav${menuOpen ? " is-open" : ""}`}
              aria-label="Primary navigation"
            >
              <Link href="/work" prefetch={prefetchNavigation} onClick={handleNavLinkClick} className={navLinkClass("work")} aria-current={navLinkCurrent("work")}>Work</Link>
              <Link href="/services" prefetch={prefetchNavigation} onClick={handleNavLinkClick} className={navLinkClass("services")} aria-current={navLinkCurrent("services")}>Services</Link>
              <Link href={pathname === "/" ? "#pricing" : "/guides/website-cost-australia"} prefetch={prefetchNavigation} onClick={handleNavLinkClick} className={navLinkClass("pricing")} aria-current={navLinkCurrent("pricing")}>Pricing</Link>
              <Link href="/about" prefetch={prefetchNavigation} onClick={handleNavLinkClick} className={navLinkClass("about")} aria-current={navLinkCurrent("about")}>About</Link>
              <Link href="/contact" prefetch={prefetchNavigation} onClick={handleNavLinkClick} className={navLinkClass("contact")} aria-current={navLinkCurrent("contact")}>Contact</Link>

              <div className="nav-secondary-group">
                <p className="nav-secondary-label">Explore</p>
                <Link href="/experience" prefetch={false} onClick={handleNavLinkClick} className={navLinkClass("experience")} aria-current={navLinkCurrent("experience")}>Interactive demos</Link>
                <Link href="/studio" prefetch={false} onClick={handleNavLinkClick} className={navLinkClass("studio")} aria-current={navLinkCurrent("studio")}>Virtual Studio</Link>
                <Link href="/#process" prefetch={prefetchNavigation} onClick={handleNavLinkClick}>How it works</Link>
              </div>

              <Link href={quoteHref} prefetch={false} onClick={handleNavLinkClick} className="nav-quote">
                Get a free quote <ArrowIcon />
              </Link>
              <a className="nav-phone" href={`tel:${siteConfig.phoneInternational}`} onClick={handleNavLinkClick}>
                <Phone size={16} aria-hidden="true" />
                Call {siteConfig.phoneDisplay}
              </a>
            </nav>
          </div>

          <div className="header-actions">
            {pathname === "/" && <MotionPauseButton className="motion-pause-inline header-motion" />}
            <a className="header-phone" href={`tel:${siteConfig.phoneInternational}`} aria-label={`Call ${siteConfig.phoneDisplay}`}>
              <Phone size={16} aria-hidden="true" />
              <span>{siteConfig.phoneDisplay}</span>
            </a>
            <Link
              className="header-project-cta"
              href={quoteHref}
              prefetch={false}
              aria-current={routeSection === "contact" ? "page" : undefined}
              tabIndex={ctaShown ? -1 : undefined}
              aria-hidden={ctaShown ? true : undefined}
            >
              Get a free quote <ArrowIcon />
            </Link>
          </div>
        </div>
      </header>
      <div ref={topSentinelRef} className="cta-sentinel" aria-hidden="true" />
      <div
        ref={mobileBarRef}
        className={`mobile-action-bar${ctaShown ? " is-visible" : ""}`}
        inert={!ctaShown}
        aria-hidden={ctaShown ? undefined : true}
      >
        <a
          className="mobile-call-cta"
          href={`tel:${siteConfig.phoneInternational}`}
          tabIndex={ctaShown ? undefined : -1}
        >
          <Phone size={16} aria-hidden="true" />
          Call
        </a>
        <Link
          prefetch={prefetchNavigation}
          className="mobile-project-cta"
          href={quoteHref}
          tabIndex={ctaShown ? undefined : -1}
        >
          Get a free quote <ArrowIcon />
        </Link>
      </div>
    </>
  );
}
