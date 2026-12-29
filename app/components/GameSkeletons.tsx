// Loading placeholders that keep the final size of each card
export function CardSkeletons({ count = 6 }: { count?: number }) {
  return Array.from({ length: count }, (_, i) => (
    <div key={i} className="card skeleton" aria-hidden="true">
      <div className="cover">
        <span className="skeleton-text pixel">CARGANDO</span>
      </div>
      <div className="meta">
        <div className="skeleton-line title-line" />
        <div className="skeleton-line desc-line" />
        <div className="skeleton-line button-line" />
      </div>
    </div>
  ));
}

export function MiniCardSkeletons({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <div key={i} className="mini-card skeleton" aria-hidden="true">
      <div className="mini-cover">
        <span className="skeleton-text pixel">CARGANDO</span>
      </div>
      <div className="mini-meta">
        <div className="skeleton-line title-line" />
        <div className="skeleton-line cat-line" />
      </div>
    </div>
  ));
}
