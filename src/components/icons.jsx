/**
 * icons.jsx — bespoke icon set for «مَاهِر | MAHER»
 *
 * A small, cohesive set for the app's core actions. Visually compatible with
 * lucide-react (24×24 box, round caps/joins, stroke-based) so both can coexist,
 * but with an Islamic-geometric / calligraphic character:
 *
 *   - pointed (ogee / horseshoe) arches        → IconHome, IconListen, IconMic
 *   - 8-point star (two squares rotated 45°)    → IconMastery
 *   - kufic-straight lines with rounded ends    → IconMushaf, IconTest, IconHaraka
 *   - one small Arabic-letter-style "dot" accent per icon (r = 1.2, filled)
 *
 * Geometry notes:
 *   - viewBox 0 0 24 24, ~1.5px optical padding → live area ≈ 2.5 … 21.5
 *     (stroke 1.75 adds 0.875 on each side of a path).
 *   - All path data uses absolute commands, 1-decimal precision.
 *
 * Usage:
 *   import { IconMic, ICONS } from './icons.jsx'
 *   <IconMic size={20} className="text-emerald-700" />
 *   <IconStop fill="currentColor" />      // `fill` passes through → solid stop square
 */

const Svg = ({ size = 24, strokeWidth = 1.75, children, ...rest }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...rest}
  >
    {children}
  </svg>
)

/** The Arabic-letter "dot" accent. stroke="none" keeps it exactly r=1.2. */
const Dot = ({ cx, cy, r = 1.2 }) => (
  <circle cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />
)

/* ------------------------------------------------------------------------ */
/* 1. الرئيسية — mihrab: pointed horseshoe arch on a baseline, dot at apex   */
/*    legs x=7 / x=17 from y=20 to y=12, bulge out to x≈6.3 then up to the  */
/*    ogee apex (12,4); baseline 3.5…20.5 at y=20.                           */
/* ------------------------------------------------------------------------ */
export const IconHome = (props) => (
  <Svg {...props}>
    <path d="M7 20 V12 C5.8 7.6 9.2 5.2 12 4 C14.8 5.2 18.2 7.6 17 12 V20" />
    <path d="M3.5 20 H20.5" />
    <Dot cx={12} cy={8.5} />
  </Svg>
)

/* ------------------------------------------------------------------------ */
/* 2. المصحف — open book seen slightly from above, central spine.           */
/*    outer corners (3.5,5.2)/(20.5,5.2) top, (3.5,18.5)/(20.5,18.5) bottom; */
/*    pages dip to the spine (12,6.5)…(12,19.8). Right page: one kufic line  */
/*    and a dot (ayah marker).                                               */
/* ------------------------------------------------------------------------ */
export const IconMushaf = (props) => (
  <Svg {...props}>
    <path d="M12 6.5 C9.8 4.8 6.8 4.6 3.5 5.2 V18.5 C6.8 17.9 9.8 18.1 12 19.8 C14.2 18.1 17.2 17.9 20.5 18.5 V5.2 C17.2 4.6 14.2 4.8 12 6.5 Z" />
    <path d="M12 6.5 V19.8" />
    <path d="M15.3 10 H18.7" />
    <Dot cx={17} cy={13.8} />
  </Svg>
)

/* ------------------------------------------------------------------------ */
/* 3. microphone — capsule with a pointed-arch (ogee) crown instead of a     */
/*    round top. Capsule x 9.25…14.75, apex (12,3.5), bottom arc centre      */
/*    (12,12.5) r2.75. Holder arc r5 → bottom y=17.5, stem to 21, base.      */
/* ------------------------------------------------------------------------ */
export const IconMic = (props) => (
  <Svg {...props}>
    <path d="M9.3 12.5 V7.5 C9.3 5.6 10.8 4.6 12 3.5 C13.2 4.6 14.7 5.6 14.7 7.5 V12.5 A2.7 2.7 0 0 1 9.3 12.5 Z" />
    <path d="M7 11.5 V12.5 A5 5 0 0 0 17 12.5 V11.5" />
    <path d="M12 17.5 V21" />
    <path d="M9.5 21 H14.5" />
    <Dot cx={12} cy={9} />
  </Svg>
)

/* ------------------------------------------------------------------------ */
/* 4. stop — plain 10×10 rounded square, centred. Pass `fill="currentColor"` */
/*    to get a solid square (the prop overrides the helper's fill="none").   */
/* ------------------------------------------------------------------------ */
export const IconStop = (props) => (
  <Svg {...props}>
    <rect x="7" y="7" width="10" height="10" rx="2.5" />
  </Svg>
)

/* ------------------------------------------------------------------------ */
/* 5. التسميع — "eye closed": almond eye outline, iris replaced by a closed  */
/*    lid curve (7.5…16.5, bowing down to y≈11.9), tear-shaped dot below it. */
/*    almond spans y ≈ 7.1 … 17.1.                                           */
/* ------------------------------------------------------------------------ */
export const IconTasmee = (props) => (
  <Svg {...props}>
    <path d="M2.5 12 C6 5.5 18 5.5 21.5 12 C18 18.8 6 18.8 2.5 12 Z" />
    <path d="M7.5 9.8 C9.3 12.6 14.7 12.6 16.5 9.8" />
    <Dot cx={12} cy={14.8} />
  </Svg>
)

/* ------------------------------------------------------------------------ */
/* 6. tajweed colours — three overlapping circles r4.5 in a triangle:        */
/*    (12,8) top, (8,14.5) left, (16,14.5) right. Top one tinted .35.        */
/*    (No separate dot: the tinted circle is this icon's accent.)            */
/* ------------------------------------------------------------------------ */
export const IconTajweed = (props) => (
  <Svg {...props}>
    <circle cx="12" cy="8" r="4.5" fill="currentColor" fillOpacity="0.35" />
    <circle cx="8" cy="14.5" r="4.5" />
    <circle cx="16" cy="14.5" r="4.5" />
  </Svg>
)

/* ------------------------------------------------------------------------ */
/* 7. تدبّر — oil lamp: shallow bowl (rim y=14, x 4.5…19.5, belly to y=20),  */
/*    short wick, teardrop flame apex (12,3.5) with round base r2.5 at       */
/*    (12,9.3); the dot sits in the flame's heart.                           */
/* ------------------------------------------------------------------------ */
export const IconTadabbur = (props) => (
  <Svg {...props}>
    <path d="M4.5 14 H19.5 C19.5 17.8 16 20 12 20 C8 20 4.5 17.8 4.5 14 Z" />
    <path d="M12 12 V14" />
    <path d="M12 3.5 C13.8 6 14.5 7.5 14.5 9.3 A2.5 2.5 0 0 1 9.5 9.3 C9.5 7.5 10.2 6 12 3.5 Z" />
    <Dot cx={12} cy={9.3} />
  </Svg>
)

/* ------------------------------------------------------------------------ */
/* 8. استماع — headphones whose band is a pointed arch (echo of the mihrab). */
/*    band legs x=3.5 / 20.5 from y=14 up to y=11.5, apex (12,3.5);          */
/*    cups: 3.5…8.5 and 15.5…20.5, y 14…20.5. Dot under the apex.            */
/* ------------------------------------------------------------------------ */
export const IconListen = (props) => (
  <Svg {...props}>
    <path d="M3.5 14 V11.5 C3.5 7.5 7 4.6 12 3.5 C17 4.6 20.5 7.5 20.5 11.5 V14" />
    <path d="M3.5 14 H6.5 A2 2 0 0 1 8.5 16 V18.5 A2 2 0 0 1 6.5 20.5 H3.5 Z" />
    <path d="M20.5 14 H17.5 A2 2 0 0 0 15.5 16 V18.5 A2 2 0 0 0 17.5 20.5 H20.5 Z" />
    <Dot cx={12} cy={9} />
  </Svg>
)

/* ------------------------------------------------------------------------ */
/* 9. اختبرني — rounded tablet (x 4.5…19.5, y 2.75…21.25) with two kufic    */
/*    lines (right-aligned, as Arabic text), a dot at the head of the short  */
/*    line, and a single bent check stroke.                                  */
/* ------------------------------------------------------------------------ */
export const IconTest = (props) => (
  <Svg {...props}>
    <rect x="4.5" y="2.8" width="15" height="18.5" rx="3.5" />
    <path d="M8.5 8 H15.5" />
    <path d="M11.5 11.5 H15.5" />
    <Dot cx={8.5} cy={11.5} />
    <path d="M8.5 16.5 L10.5 18.5 L15.5 13.5" />
  </Svg>
)

/* ------------------------------------------------------------------------ */
/* 10. الأكاديمية — reed pen (qalam) on the diagonal, nib at bottom-left.    */
/*     centreline A(18,6) → N(8.5,15.5) body, N → T(6,18) nib; half-width    */
/*     1.75 → perpendicular offset (±1.24, ±1.24). Rounded back end.         */
/*     Nib slit T→N. Ink dot just beyond the tip at (4.2,19.8).              */
/* ------------------------------------------------------------------------ */
export const IconAcademy = (props) => (
  <Svg {...props}>
    <path d="M16.8 4.8 A1.75 1.75 0 0 1 19.2 7.2 L9.7 16.7 L6 18 L7.3 14.3 Z" />
    <path d="M6 18 L8.5 15.5" />
    <Dot cx={4.2} cy={19.8} />
  </Svg>
)

/* ------------------------------------------------------------------------ */
/* 11. إتقاني — 8-point star: axis square half-size 6.3 (5.7…18.3) and the   */
/*     45°-rotated square with the same circumradius (vertices at 12±8.9).   */
/*     Dot in the centre.                                                    */
/* ------------------------------------------------------------------------ */
export const IconMastery = (props) => (
  <Svg {...props}>
    <path d="M5.7 5.7 H18.3 V18.3 H5.7 Z" />
    <path d="M12 3.1 L20.9 12 L12 20.9 L3.1 12 Z" />
    <Dot cx={12} cy={12} />
  </Svg>
)

/* ------------------------------------------------------------------------ */
/* 12. ابحث بصوتك — magnifier (lens centre (10.5,10.5) r6.5, handle to       */
/*     (19.5,19.5)) with a "voice" dot in the lens centre.                   */
/* ------------------------------------------------------------------------ */
export const IconSearch = (props) => (
  <Svg {...props}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.2 15.2 L19.5 19.5" />
    <Dot cx={10.5} cy={10.5} />
  </Svg>
)

/* ------------------------------------------------------------------------ */
/* 13. harakat check — a kufic ب-like word: baseline y=15 (4.5…19.5) with   */
/*     the initial upstroke at the right (x=19.5, up to y=11), a fatha bar   */
/*     slanting above the middle, and the letter dot below.                  */
/* ------------------------------------------------------------------------ */
export const IconHaraka = (props) => (
  <Svg {...props}>
    <path d="M4.5 15 H19.5 V11" />
    <path d="M9.5 9.5 L14.5 7.5" />
    <Dot cx={12} cy={19} />
  </Svg>
)

/* ------------------------------------------------------------------------ */
/* 14. play / pause — simple, same stroke language.                          */
/* ------------------------------------------------------------------------ */
export const IconPlay = (props) => (
  <Svg {...props}>
    <path d="M8 4.5 L19.5 12 L8 19.5 Z" />
  </Svg>
)

export const IconPause = (props) => (
  <Svg {...props}>
    <rect x="6.5" y="4.5" width="3.5" height="15" rx="1.5" />
    <rect x="14" y="4.5" width="3.5" height="15" rx="1.5" />
  </Svg>
)

/* ------------------------------------------------------------------------ */

export const ICONS = {
  home: IconHome,
  mushaf: IconMushaf,
  mic: IconMic,
  stop: IconStop,
  tasmee: IconTasmee,
  tajweed: IconTajweed,
  tadabbur: IconTadabbur,
  listen: IconListen,
  test: IconTest,
  academy: IconAcademy,
  mastery: IconMastery,
  search: IconSearch,
  haraka: IconHaraka,
  play: IconPlay,
  pause: IconPause,
}

export default ICONS
