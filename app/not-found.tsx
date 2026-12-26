import Link from "next/link";

export default function NotFound() {
  return (
    <div className="av-hero fade-in">
      <h1 className="flicker">404</h1>
      <div className="sub">
        GAME OVER <span className="blink">_</span>
      </div>
      <p style={{ margin: "32px 0", color: "var(--ink-dim)" }}>
        Esta pantalla no existe en el Vault.
      </p>
      <Link href="/gallery" className="btn lg">VOLVER A LA BIBLIOTECA</Link>
    </div>
  );
}
