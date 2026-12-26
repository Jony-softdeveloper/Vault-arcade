"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { signOut, useUser } from "@/app/data/storage";

function NavBar({ pathname }: { pathname: string | null }) {
  const [open, setOpen] = useState(false);
  const user = useUser();
  const close = () => setOpen(false);

  const inLibrary = pathname === "/gallery" || Boolean(pathname?.startsWith("/juego/"));
  const homeClass = pathname === "/" ? "active" : "";
  const libraryClass = inLibrary ? "active" : "";
  const hallClass = pathname === "/salon" ? "active" : "";
  const authClass = pathname === "/acceso" ? "active" : "";

  return (
    <>
      <nav className="av-nav">
        <Link href="/" className="logo" onClick={close}>
          <div className="logo-mark" />
          <div className="logo-text neon-cyan">
            ARCADE <span className="neon-magenta">VAULT</span>
          </div>
        </Link>
        <div className="links">
          <Link href="/" className={homeClass}>Inicio</Link>
          <Link href="/gallery" className={libraryClass}>Biblioteca</Link>
          <Link href="/salon" className={hallClass}>Salón de la Fama</Link>
          {/* No href on purpose: the About page belongs to a future spec */}
          <a>Acerca de</a>
        </div>
        <div className="spacer" />
        <div className="coin-counter">
          <span className="coin" />
          <span>CRÉDITOS · 03</span>
        </div>
        {user ? (
          <button className="btn ghost auth-btn" onClick={signOut}>{user.name} ▾</button>
        ) : (
          <Link href="/acceso" className="btn auth-btn">Iniciar Sesión</Link>
        )}
        <button className="btn ghost hamburger" onClick={() => setOpen(true)} aria-label="Menú">≡</button>
      </nav>

      <div className={"av-mobile-backdrop" + (open ? " open" : "")} onClick={close} />
      <aside className={"av-mobile-panel" + (open ? " open" : "")} inert={!open}>
        <div className="pixel neon-cyan" style={{ fontSize: 11, marginBottom: 16 }}>MENÚ</div>
        <Link href="/" className={homeClass} onClick={close}>Inicio</Link>
        <Link href="/gallery" className={libraryClass} onClick={close}>Biblioteca</Link>
        <Link href="/salon" className={hallClass} onClick={close}>Salón de la Fama</Link>
        <a>Acerca de</a>
        <Link href="/acceso" className={authClass} onClick={close}>
          {user ? "Cuenta" : "Iniciar Sesión"}
        </Link>
        <div style={{ flex: 1 }} />
        <div className="pixel" style={{ fontSize: 9, color: "var(--ink-faint)", letterSpacing: "0.16em" }}>
          CRÉDITOS · 03
        </div>
      </aside>
    </>
  );
}

function ActiveNavBar() {
  return <NavBar pathname={usePathname()} />;
}

// usePathname suspends on unknown dynamic params (cacheComponents), so the
// prerendered fallback is the same bar without an active link.
export default function Nav() {
  return (
    <Suspense fallback={<NavBar pathname={null} />}>
      <ActiveNavBar />
    </Suspense>
  );
}
