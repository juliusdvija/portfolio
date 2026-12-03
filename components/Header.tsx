"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { scrollToTop } from "@/lib/scroll";
import styles from "./Header.module.css";

export default function Header() {
  const isHome = usePathname() === "/";

  return (
    <header className={styles.header}>
      {/* Home: from a project the shell scrolls up itself (SiteShell), on the
          home page there is only the scrolling to do. */}
      <Link
        href="/"
        scroll={false}
        className={styles.logo}
        onClick={() => {
          if (isHome) scrollToTop();
        }}
      >
        Bob van Boekel
      </Link>
      <a
        href="https://www.instagram.com/bobvanboekel"
        target="_blank"
        rel="noopener noreferrer"
        className={styles.social}
        aria-label="Instagram"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" stroke="none" />
        </svg>
      </a>
    </header>
  );
}
