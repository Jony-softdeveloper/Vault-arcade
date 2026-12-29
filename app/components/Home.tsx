import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import type { Game } from "@/app/data/games";
import { FAQ, FEATURES, PERKS, STATS, TICKER, TOP_PLAYERS } from "@/app/data/home";
import { FeatureIcon, FloatingSilhouettes } from "./HomeArt";
import { MiniCardSkeletons } from "./GameSkeletons";
import RevealRoot from "./RevealRoot";

const FEATURED_GAMES_COUNT = 6;
const PODIUM_SIZE = 3;

function MiniCard({ game }: { game: Game }) {
  return (
    <Link href={`/juego/${game.id}`} className="mini-card">
      <div className="mini-cover">
        <div className={"cover-bg " + game.cover} />
      </div>
      <div className="mini-meta">
        <div className="mini-title">{game.title}</div>
        <div className="mini-cat">{game.cat}</div>
      </div>
    </Link>
  );
}

export default function Home({ gamesPromise }: { gamesPromise: Promise<Game[]> }) {
  return (
    <RevealRoot className="home fade-in">
      <HeroSection />
      <FeaturesSection />
      <GamesSection gamesPromise={gamesPromise} />
      <StatsSection />
      <ActivitySection />
      <PricingSection />
      <FinalCallSection />
    </RevealRoot>
  );
}

function HeroSection() {
  return (
    <section className="home-hero">
      <FloatingSilhouettes />
      <div className="home-hero-inner">
        <div className="hero-eyebrow pixel neon-yellow">
          ▸ INSERTA UNA MONEDA<span className="blink">_</span>
        </div>
        <h1 className="home-title">
          <span className="line-1">EL ARCADE</span>
          <span className="line-2">CLÁSICO ESTÁ</span>
          <span className="line-3">DE VUELTA</span>
        </h1>
        <p className="home-sub">
          Juega los mejores clásicos directamente en tu navegador.<br />
          Sin descargas. Sin costo. Solo diversión.
        </p>
        <div className="home-ctas">
          <Link href="/gallery" className="btn xl pulse">▶  EXPLORAR JUEGOS</Link>
          <Link href="/acceso" className="btn xl magenta">✦  CREAR CUENTA</Link>
        </div>
        <div className="hero-scroll" aria-hidden="true">
          <span>DESLIZA</span>
          <span className="arrow">▼</span>
        </div>
      </div>
    </section>
  );
}

function Section({ number, color, title, children }: { number: string; color: string; title: string; children: ReactNode }) {
  return (
    <section className="home-section reveal">
      <div className="section-head">
        <div className={`kicker pixel neon-${color}`}>{`// ${number}`}</div>
        <h2 className="section-title">{title}</h2>
        <div className="section-rule" />
      </div>
      {children}
    </section>
  );
}

function FeaturesSection() {
  return (
    <Section number="01" color="magenta" title="¿POR QUÉ ARCADE VAULT?">
      <div className="feature-grid">
        {FEATURES.map((feature, i) => (
          <div key={feature.title} className={"feature-card " + feature.color} style={{ transitionDelay: `${i * 80}ms` }}>
            <FeatureIcon kind={feature.icon} />
            <div className="ft-title pixel">{feature.title}</div>
            <div className="ft-desc">{feature.desc}</div>
          </div>
        ))}
      </div>
    </Section>
  );
}

async function FeaturedGames({ gamesPromise }: { gamesPromise: Promise<Game[]> }) {
  const games = await gamesPromise;
  return games.slice(0, FEATURED_GAMES_COUNT).map((game) => <MiniCard key={game.id} game={game} />);
}

function GamesSection({ gamesPromise }: { gamesPromise: Promise<Game[]> }) {
  return (
    <Section number="02" color="cyan" title="JUEGOS DISPONIBLES AHORA">
      <div className="mini-rail">
        <Suspense fallback={<MiniCardSkeletons count={FEATURED_GAMES_COUNT} />}>
          <FeaturedGames gamesPromise={gamesPromise} />
        </Suspense>
      </div>
      <div style={{ textAlign: "center", marginTop: 24 }}>
        <Link href="/gallery" className="btn lg">VER TODOS LOS JUEGOS →</Link>
      </div>
    </Section>
  );
}

function StatsSection() {
  return (
    <section className="home-stats reveal">
      <div className="stats-inner">
        {STATS.map((stat, i) => (
          <div key={stat.unit} className="stat-block" style={{ transitionDelay: `${i * 90}ms` }}>
            <div className="stat-n neon-yellow">{stat.value}</div>
            <div className="stat-u pixel">{stat.unit}</div>
            <div className="stat-s">{stat.note}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function ActivitySection() {
  return (
    <Section number="03" color="yellow" title="ACTIVIDAD EN VIVO">
      <div className="activity-grid">
        <LatestScoresCard />
        <TopPlayersCard />
      </div>
    </Section>
  );
}

function LatestScoresCard() {
  return (
    <div className="activity-card">
      <div className="ac-head">
        <div className="ac-title pixel">▸ ÚLTIMAS PUNTUACIONES</div>
      </div>
      <div className="ticker">
        {TICKER.map((row, i) => (
          <div key={row.player} className="tick-row" style={{ animationDelay: `${i * 60}ms` }}>
            <span className={"tk-p neon-" + row.color}>{row.player}</span>
            <span className="tk-mid">▸ {row.game}</span>
            <span className="tk-s">+{formatScore(row.score)}</span>
            <span className="tk-t">{row.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TopPlayersCard() {
  return (
    <div className="activity-card">
      <div className="ac-head">
        <div className="ac-title pixel neon-magenta">▸ TOP JUGADORES · HOY</div>
        <Link href="/salon" className="lb-link">VER SALÓN →</Link>
      </div>
      <div className="top-list">
        {TOP_PLAYERS.map((row, i) => {
          const rank = i + 1;
          const podiumClass = rank <= PODIUM_SIZE ? ` top${rank}` : "";
          return (
            <div key={row.player} className={"top-row" + podiumClass}>
              <span className="tp-rk">#{String(rank).padStart(2, "0")}</span>
              <span className="tp-p">{row.player}</span>
              <span className="tp-s">{formatScore(row.score)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function formatScore(score: number) {
  return score.toLocaleString("es-ES");
}

function PricingSection() {
  return (
    <Section number="04" color="green" title="PRECIOS">
      <div className="pricing-grid">
        <PriceCard />
        <FaqList />
      </div>
    </Section>
  );
}

function PriceCard() {
  return (
    <div className="price-card">
      <div className="pc-label pixel">PLAN ÚNICO</div>
      <div className="pc-name pixel">JUGADOR VAULT</div>
      <div className="pc-amount">
        <span className="pc-amount-n">$0</span>
        <span className="pc-amount-u">/ SIEMPRE</span>
      </div>
      <div className="pc-tag">SIN TRUCOS · SIN LETRA PEQUEÑA</div>
      <ul className="pc-list">
        {PERKS.map((perk) => (
          <li key={perk}>✔ {perk}</li>
        ))}
      </ul>
      <Link href="/acceso" className="btn xl pulse" style={{ width: "100%" }}>EMPEZAR GRATIS →</Link>
      <div className="pc-foot">No pedimos tarjeta. Nunca lo haremos.</div>
      <div className="pc-stamp pixel">FREE<br />PLAY</div>
    </div>
  );
}

function FaqList() {
  return (
    <div className="pricing-faq">
      {FAQ.map((item) => (
        <div key={item.question} className="faq-item">
          <div className="faq-q pixel">{item.question}</div>
          <div className="faq-a">{item.answer}</div>
        </div>
      ))}
    </div>
  );
}

function FinalCallSection() {
  return (
    <section className="home-final reveal">
      <h2 className="final-title pixel">¿LISTO PARA JUGAR?</h2>
      <Link href="/gallery" className="btn xl pulse final-cta">INSERTAR MONEDA →</Link>
      <div className="final-tag">Gratis. Sin registro obligatorio. Empieza en segundos.</div>
    </section>
  );
}
