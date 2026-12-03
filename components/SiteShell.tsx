"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMotionValueEvent, useScroll } from "framer-motion";
import Header from "./Header";
import ProjectsPanel from "./ProjectsPanel";
import ProjectsTrigger from "./ProjectsTrigger";
import MarginContact from "./MarginContact";
import SmoothScroll from "./SmoothScroll";
import HeroSlideshow from "./HeroSlideshow";
import { useMeasure } from "@/lib/useMeasure";
import { revealProject, scrollToTop } from "@/lib/scroll";
import styles from "./SiteShell.module.css";

const subscribeNever = () => () => {};

// Whether the hero has left the viewport. From its layout size rather than a
// measured position, which would include a strip that is still sliding.
const isPastHero = (hero: HTMLElement | null) =>
  hero !== null && window.scrollY >= hero.offsetHeight - 1;

export default function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isProjectsOpen, setProjectsOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);
  const [projectsRef, projectsSize] = useMeasure<HTMLElement>();
  // False on the server and while hydrating, true from the first client
  // render after it (see the strips' flash guard below).
  const ready = useSyncExternalStore(subscribeNever, () => true, () => false);
  // Turns the strips' transitions on, a couple of frames after `ready`, so the
  // jump to their measured offsets on page load is not animated.
  const [animated, setAnimated] = useState(false);

  // A click outside the open Projecten panel shuts it, and does nothing else:
  // it is caught before it reaches the page, so it can't also open a project or
  // follow a link. The Projecten trigger keeps its own toggle.
  useEffect(() => {
    if (!isProjectsOpen) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element;
      if (target.closest('#site-projects, [aria-controls="site-projects"]')) return;
      event.preventDefault();
      event.stopPropagation();
      setProjectsOpen(false);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [isProjectsOpen]);

  // The close cross and back-to-top arrow of an open project only show once
  // the hero (and the header that scrolls away with it) has left the viewport.
  const heroRef = useRef<HTMLDivElement>(null);
  const [pastHero, setPastHero] = useState(false);
  // Whether they have been on screen on this page, so their exit only plays
  // when there is something to take away.
  const [actionsShown, setActionsShown] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", () => {
    const past = isPastHero(heroRef.current);
    setPastHero(past);
    if (past) setActionsShown(true);
  });

  const isHome = pathname === "/";
  const isProjectOpen = pathname.startsWith("/projecten/");
  // Going home leaves from where the page is, without scrolling up first.
  const goHome = () => router.push("/", { scroll: false });

  // The shell stays mounted across / and /projecten/[slug] (it is their shared
  // layout), so a link inside the panel has to close it itself.
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setProjectsOpen(false);
    setActionsShown(false);
  }

  // Only the content below the hero changes on navigation, and the links pass
  // `scroll: false`, so the scroll position is ours to move: back to the top,
  // where HeroSlideshow animates an opening project.
  const lastPathname = useRef(pathname);
  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    scrollToTop();
  }, [pathname]);

  // The strip's resting transform depends on projectsSize, which is only
  // known once the client has measured the panel. The server-rendered
  // HTML (and the first paint before hydration) can't know that value, so it
  // would briefly render with a 0px offset - i.e. the panel open. `.hStrip`
  // stays hidden via CSS by default (no JS required for that part) and is
  // only revealed once `ready`, when we're certain the transform is correct.
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setAnimated(true));
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className={`${styles.shell} ${animated ? styles.shellAnimated : ""}`}>
      <SmoothScroll />

      {/* The margin chrome can't live inside the strips: their transform would
          make `position: fixed` relative to the strip instead of the viewport.
          It sits in its own fixed layer and gets the same offset and
          transition as the strips, so it still moves as one sheet with them.
          The header is not part of it: it scrolls away with the hero. */}
      <div
        className={styles.chrome}
        style={{
          transform: `translateX(${isProjectsOpen ? projectsSize.width : 0}px)`,
          visibility: ready ? "visible" : "hidden",
        }}
      >
        {/* Clicking anywhere on an open project closes it, except in the side
            margins: these swallow the click and keep the normal pointer. */}
        {isProjectOpen && (
          <>
            <div className={`${styles.gutter} ${styles.gutterLeft}`} />
            <div className={`${styles.gutter} ${styles.gutterRight}`} />
          </>
        )}
        <ProjectsTrigger
          isOpen={isProjectsOpen}
          onToggle={() => setProjectsOpen((open) => !open)}
        />
        <MarginContact />
        {!isHome && (
          <div
            className={
              `${styles.actions} ` +
              `${pastHero ? styles.actionsVisible : actionsShown ? styles.actionsLeaving : ""}`
            }
            aria-hidden={!pastHero}
          >
            {/* Both glyphs are built from one vertical line: see the entrance
                in SiteShell.module.css. */}
            <div className={styles.rig}>
              {[styles.whole, styles.halfTop, styles.halfBottom].map((part) => (
                <svg key={part} className={`${styles.strand} ${part}`} aria-hidden="true">
                  <line x1="7" y1="0" x2="7" y2="100%" />
                </svg>
              ))}
              <Link
                href="/"
                scroll={false}
                className={styles.action}
                onClick={(event) => {
                  event.preventDefault();
                  goHome();
                }}
                aria-label="Sluiten"
                tabIndex={pastHero ? 0 : -1}
              >
                <svg viewBox="0 0 14 14" aria-hidden="true">
                  <g className={styles.cross}>
                    <path className={styles.stem} d="M7 1v12" />
                    <path className={styles.crossBar} d="M7 1v12" />
                  </g>
                </svg>
              </Link>
              <button
                type="button"
                className={styles.action}
                onClick={() => scrollToTop()}
                aria-label="Terug naar boven"
                tabIndex={pastHero ? 0 : -1}
              >
                <svg viewBox="0 0 14 14" aria-hidden="true">
                  <path className={styles.stem} d="M7 1v12" />
                  <path className={styles.flankLeft} d="M7 1v5.5" />
                  <path className={styles.flankRight} d="M7 1v5.5" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>

      <div
        className={styles.hStrip}
        style={{
          transform: `translateX(${isProjectsOpen ? 0 : -projectsSize.width}px)`,
          visibility: ready ? "visible" : "hidden",
        }}
      >
        <ProjectsPanel
          ref={projectsRef}
          isOpen={isProjectsOpen}
          onSelect={(href) => {
            // Picking the project that is already open doesn't change the
            // pathname, so nothing above would close the panel or scroll.
            if (href !== pathname) return;
            setProjectsOpen(false);
            revealProject();
          }}
        />

        <div
          className={`${styles.page} ${isProjectOpen ? styles.pageClosable : ""}`}
          onClick={(event) => {
            if (!isProjectOpen) return;
            // Links, buttons and the hero keep their own behaviour.
            if ((event.target as Element).closest("a, button, [data-own-click]")) return;
            goHome();
          }}
        >
          <main>
            <div id="hero-screen" className={styles.heroScreen} ref={heroRef}>
              <div className={styles.topBar}>
                <Header />
              </div>
              <HeroSlideshow />
            </div>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
