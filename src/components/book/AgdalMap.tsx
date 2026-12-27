import styles from "./book.module.css";

/**
 * A simple drawn map of Agdal in the site's colours: a few main avenues and the shop.
 * Not to scale; the "Open in Google Maps" link next to it is the real one.
 */
export function AgdalMap({ label }: { label: string }) {
  // shop position on Avenue Fal Ould Oumeir. The viewBox shows x 40–340: the box is about 1.1 : 1,
  // and the drawing is wider (400), so the sides would be cut anyway.
  const shop = { x: 236, y: 136 };
  return (
    <svg className={styles.mapSvg} viewBox="40 0 300 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
      <rect width="400" height="260" fill="var(--cream-deep)" />
      {/* blocks */}
      <g fill="rgb(28 31 26 / 0.04)">
        <rect x="20" y="20" width="90" height="60" rx="4" />
        <rect x="130" y="16" width="70" height="44" rx="4" />
        <rect x="290" y="24" width="90" height="56" rx="4" />
        <rect x="24" y="190" width="80" height="50" rx="4" />
        <rect x="270" y="190" width="110" height="52" rx="4" />
      </g>
      {/* park */}
      <path d="M118 176c18-14 52-12 64 4 10 14 2 40-20 46-26 7-56-4-58-24-1-11 5-19 14-26Z" fill="var(--sage-soft)" />
      {/* small streets */}
      <g stroke="#f6f3ee" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M0 96h400M0 218h400M80 0v260M320 0v260M150 0l40 260" />
      </g>
      {/* main avenues */}
      <g stroke="#fff" strokeWidth="9" strokeLinecap="round" fill="none">
        <path d="M-10 236 L410 56" />
        <path d="M40 -10 L330 270" />
        <path d="M-10 150 Q200 168 410 146" />
      </g>
      <g fontFamily="var(--font-body)" fontSize="9" fill="var(--ink-soft)" letterSpacing="0.06em">
        {/* under the avenue, left of the crossings, where it has room */}
        <text x="56" y="217" transform="rotate(-23 56 217)">AV. FAL OULD OUMEIR</text>
        <text x="96" y="70" transform="rotate(44 96 70)">AV. IBN SINA</text>
        <text x="78" y="148">AV. DE FRANCE</text>
      </g>
      {/* the shop */}
      <circle className={styles.pulse} cx={shop.x} cy={shop.y} r="10" fill="var(--lime)" />
      <circle cx={shop.x} cy={shop.y} r="7" fill="var(--forest)" stroke="#fff" strokeWidth="2.5" />
      <g transform={`translate(${shop.x + 12} ${shop.y - 30})`}>
        <rect width="64" height="22" rx="11" fill="var(--forest)" />
        <text x="32" y="15" textAnchor="middle" fontFamily="var(--font-body)" fontSize="10" fontWeight="600" letterSpacing="0.12em" fill="var(--cream)">
          OPTÈRE
        </text>
      </g>
    </svg>
  );
}
