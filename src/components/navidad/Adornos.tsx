/**
 * Adornos navideños en SVG, para posar sobre tarjetas.
 *
 * Son decorativos: van con aria-hidden y sin capturar toques.
 */

/** Ramita de acebo: tres hojas y tres bayas, para una esquina de tarjeta. */
export const Acebo = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 120 100" aria-hidden="true">
    <defs>
      <linearGradient id="nv-hoja" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#3fae6e" />
        <stop offset="100%" stopColor="#0f5a32" />
      </linearGradient>
      <radialGradient id="nv-baya" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#ff8a8f" />
        <stop offset="45%" stopColor="#e30613" />
        <stop offset="100%" stopColor="#6b0309" />
      </radialGradient>
    </defs>
    {/* Hojas de borde dentado, girando alrededor del centro de las bayas. */}
    {[-35, 30, 105].map((ang) => (
      <g key={ang} transform={`rotate(${ang} 60 52)`}>
        <path
          d="M60,52 C68,40 74,34 88,30 C86,36 92,38 96,36 C94,44 98,48 104,48 C96,56 84,60 60,52 Z"
          fill="url(#nv-hoja)"
          stroke="#0b3d22"
          strokeWidth="1"
        />
        <path d="M60,52 C74,46 86,42 100,40" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" fill="none" />
      </g>
    ))}
    {[
      [56, 54],
      [66, 50],
      [61, 62],
    ].map(([cx, cy]) => (
      <g key={`${cx}-${cy}`}>
        <circle cx={cx} cy={cy} r="7" fill="url(#nv-baya)" />
        <circle cx={cx - 2.2} cy={cy - 2.4} r="1.8" fill="rgba(255,255,255,0.7)" />
      </g>
    ))}
  </svg>
);

/** Moño de regalo, rojo con filo dorado: para la tarjeta del QR. */
export const Mono = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 160 90" aria-hidden="true">
    <defs>
      <linearGradient id="nv-cinta" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ff3344" />
        <stop offset="100%" stopColor="#9e0510" />
      </linearGradient>
    </defs>
    {/* Puntas que cuelgan */}
    <path d="M72,50 L50,88 L62,84 L70,92 L80,56 Z" fill="url(#nv-cinta)" stroke="#e8c77a" strokeWidth="1.5" />
    <path d="M88,50 L110,88 L98,84 L90,92 L80,56 Z" fill="url(#nv-cinta)" stroke="#e8c77a" strokeWidth="1.5" />
    {/* Lazos */}
    <path d="M80,46 C60,10 18,14 22,38 C25,58 60,56 80,46 Z" fill="url(#nv-cinta)" stroke="#e8c77a" strokeWidth="1.8" />
    <path d="M80,46 C100,10 142,14 138,38 C135,58 100,56 80,46 Z" fill="url(#nv-cinta)" stroke="#e8c77a" strokeWidth="1.8" />
    <path d="M78,44 C62,26 36,24 34,36" stroke="rgba(255,255,255,0.35)" strokeWidth="2" fill="none" />
    {/* Nudo */}
    <ellipse cx="80" cy="47" rx="12" ry="10" fill="#c8050f" stroke="#e8c77a" strokeWidth="1.8" />
  </svg>
);
