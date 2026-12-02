// Watch-style analog clock (SVG). Hands move smoothly; colours come from the theme.
//   <AnalogClock date={now} size={132} />
const AnalogClock = ({ date, size = 132 }) => {
    const h = date.getHours() % 12;
    const m = date.getMinutes();
    const s = date.getSeconds();
    const secA = s * 6;
    const minA = (m + s / 60) * 6;
    const hourA = (h + m / 60) * 30;

    const ticks = Array.from({ length: 60 }, (_, i) => {
        const major = i % 5 === 0;
        return (
            <line
                key={i}
                x1="100" y1={major ? 16 : 18} x2="100" y2={major ? 28 : 23}
                stroke={major ? '#ffffff' : 'rgba(255,255,255,0.45)'}
                strokeWidth={major ? 3 : 1.2}
                strokeLinecap="round"
                transform={`rotate(${i * 6} 100 100)`}
            />
        );
    });

    const numerals = [12, 3, 6, 9].map((n) => {
        const a = (n % 12) * 30 * (Math.PI / 180);
        return (
            <text key={n} x={100 + Math.sin(a) * 58} y={100 - Math.cos(a) * 58 + 5} textAnchor="middle" fontSize="15" fontWeight="600" fill="rgba(255,255,255,0.92)" fontFamily="var(--font-inter)">
                {n}
            </text>
        );
    });

    return (
        <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label={date.toLocaleTimeString('en-IN')} className="drop-shadow-[0_18px_30px_rgba(0,0,0,0.35)]">
            <defs>
                <radialGradient id="ac-face" cx="50%" cy="38%" r="70%">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
                    <stop offset="100%" stopColor="rgba(0,0,0,0.28)" />
                </radialGradient>
                <linearGradient id="ac-bezel" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.85)" />
                    <stop offset="50%" stopColor="rgba(255,255,255,0.2)" />
                    <stop offset="100%" stopColor="rgba(255,255,255,0.6)" />
                </linearGradient>
            </defs>
            {/* Bezel and face */}
            <circle cx="100" cy="100" r="96" fill="url(#ac-bezel)" />
            <circle cx="100" cy="100" r="90" fill="color-mix(in srgb, var(--primary-color) 55%, #140a05)" />
            <circle cx="100" cy="100" r="90" fill="url(#ac-face)" />
            <circle cx="100" cy="100" r="86" fill="none" stroke="rgba(255,255,255,0.15)" />
            {ticks}
            {numerals}
            <text x="100" y="138" textAnchor="middle" fontSize="8" letterSpacing="2" fill="rgba(255,255,255,0.55)" fontFamily="var(--font-inter)">BMG</text>

            {/* Hour hand */}
            <g transform={`rotate(${hourA} 100 100)`}>
                <path d="M96.5 108 L98 52 Q100 46 102 52 L103.5 108 Z" fill="#ffffff" />
            </g>
            {/* Minute hand */}
            <g transform={`rotate(${minA} 100 100)`}>
                <path d="M97.5 110 L99 30 Q100 25 101 30 L102.5 110 Z" fill="rgba(255,255,255,0.95)" />
            </g>
            {/* Second hand */}
            <g transform={`rotate(${secA} 100 100)`}>
                <line x1="100" y1="122" x2="100" y2="24" stroke="#ffd27a" strokeWidth="1.6" strokeLinecap="round" />
                <circle cx="100" cy="122" r="3.5" fill="#ffd27a" />
            </g>
            <circle cx="100" cy="100" r="5.5" fill="#ffd27a" stroke="#ffffff" strokeWidth="1.5" />
        </svg>
    );
};

export default AnalogClock;
