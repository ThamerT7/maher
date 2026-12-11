import React, { useId } from 'react'
import { cx } from '../lib/format.js'

// «مَاهِر» shaped with HarfBuzz from Aref Ruqaa Bold; outlines are inlined so the
// wordmark never depends on webfont loading. Letters take currentColor, the
// harakat (fatha on م, kasra under ه) are gold: the app checks harakat, so they
// are the signature.
const WM_VIEWBOX = '-51 -802 1513.2 858.1'
const WM_LETTERS = [
  'M375 -139Q386 -145 387 -162Q388 -179 373 -181Q364 -182 356 -173V-174Q337 -153 310 -145Q238 -126 160 -113Q82 -100 14 -76Q0 -70 8 -63Q20 -53 86 -33Q119 -23 139.5 -17Q160 -11 168 -9Q232 4 268 -10.5Q304 -25 327 -69Q337 -89 348 -107.5Q359 -126 375 -139Z',
  'M552 -335Q552 -338 554 -344Q571 -380 596 -389Q599 -390 603 -390Q624 -390 637 -351L639 -347Q626 -337 609 -328Q592 -319 571 -313Q570 -313 570 -313Q570 -313 570 -313Q566 -313 559 -320.5Q552 -328 552 -335ZM664 -530Q641 -530 613 -496Q579 -456 549.5 -407Q520 -358 495 -299V-300Q494 -299 494 -297.5Q494 -296 493 -294H492V-295Q489 -294 485.5 -294Q482 -294 479 -293H478Q448 -284 425 -273.5Q402 -263 385 -244Q351 -209 330 -160V-159Q315 -141 315 -127Q315 -120 320 -112Q325 -104 332 -104Q339 -104 350 -118Q376 -144 405 -154.5Q434 -165 471 -176Q474 -177 481.5 -178.5Q489 -180 500 -183Q502 -183 504 -183.5Q506 -184 508 -184Q512 -185 515 -185Q518 -185 521 -185H526Q651 -185 733 -249Q779 -284 823 -352Q868 -421 874 -478Q875 -486 875 -493Q875 -500 875 -507Q875 -520 874 -533.5Q873 -547 871 -560Q867 -581 864 -603Q861 -625 857 -648Q847 -715 818 -734Q800 -746 781 -746Q768 -746 757 -742Q733 -734 709.5 -716Q686 -698 665.5 -676Q645 -654 630 -635Q611 -610 591.5 -584Q572 -558 561 -526Q561 -525 560.5 -524.5Q560 -524 560 -524Q560 -520 568 -520L569 -521Q581 -521 585 -525Q607 -550 628 -580Q649 -610 681 -626Q693 -631 700 -631Q715 -631 726.5 -620.5Q738 -610 742 -601Q784 -514 784 -393Q784 -385 784 -376.5Q784 -368 783 -360Q758 -344 727.5 -332.5Q697 -321 659 -314Q673 -340 685 -363.5Q697 -387 707 -409Q715 -424 715 -445Q715 -459 708.5 -479Q702 -499 691 -514.5Q680 -530 664 -530Z',
  'M977 -570 1016 0 1078 -118 1040 -687Z',
  'M1212 -165Q1130 -140 1038 -129L1016 0Q1083 -16 1141.5 -31Q1200 -46 1255 -74Q1317 -105 1346 -140Q1365 -163 1375 -178Q1385 -193 1391.5 -213Q1398 -233 1405 -270Q1413 -308 1366 -309Q1318 -311 1301 -305Q1275 -305 1250 -250Q1237 -222 1228 -200.5Q1219 -179 1212 -165Z',
]
const WM_MARKS = [
  'M551 -76 518 -24Q564 -47 620.5 -67.5Q677 -88 729 -106L758 -152Q708 -134 653.5 -115Q599 -96 551 -76Z',
  'M1198 -491 1165 -439Q1211 -462 1267.5 -482.5Q1324 -503 1376 -521L1405 -567Q1355 -549 1300.5 -530Q1246 -511 1198 -491Z',
]
const WM_RATIO = 1.8
const WM_HEIGHT = { md: 44, lg: 76, xl: 112 }

export const Wordmark = ({ size = 'md', light, className }) => {
  const h = WM_HEIGHT[size] || WM_HEIGHT.md
  return (
    <div className={cx('flex flex-col items-center leading-none', className)}>
      <svg
        viewBox={WM_VIEWBOX}
        width={Math.round(h * WM_RATIO)}
        height={h}
        role="img"
        aria-label="مَاهِر"
        className={cx('block overflow-visible', light ? 'text-[var(--color-ivory)]' : 'text-[var(--color-brand)] dark:text-[#9CCDB9]')}
      >
        <g className="wm-letters" fill="currentColor">
          {WM_LETTERS.map((d, i) => <path key={i} d={d} />)}
        </g>
        <g className="wm-marks" fill={light ? 'var(--color-gold-300)' : 'var(--color-gold)'}>
          {WM_MARKS.map((d, i) => <path key={i} d={d} />)}
        </g>
      </svg>
      <span className={cx('tracking-[.45em] uppercase font-semibold mt-3', size === 'xl' ? 'text-sm' : 'text-[10px]', light ? 'text-[var(--color-gold-300)]' : 'text-[var(--color-gold-600)]')}>MAHER</span>
    </div>
  )
}

// Monogram: isolated «م» from Reem Kufi (wght 600) with a gold fatha, on a
// forest tile with a faint 8-point star behind. Geometry lives in a 100×100 box.
const MG_MEEM = 'M0 0 100 -166.7Q110 -146.7 130 -136.7Q150 -126.7 168 -126.7H340.3L400.3 0ZM400.5 0Q355.7 0 318.5 -22Q281.3 -44 259 -81.4Q236.7 -118.9 236.7 -163.3Q236.7 -208 256.8 -242.7Q277 -277.3 310 -299Q343 -320.7 379 -325.3Q384 -343.3 396.3 -358.7Q408.7 -374 416 -381.7Q492.7 -335.3 527.8 -282.5Q563 -229.7 563 -163.3Q563 -118.3 541 -81.2Q519 -44 482.2 -22Q445.3 0 400.5 0ZM400.3 -126.7Q416 -126.7 426.2 -137.3Q436.3 -147.9 436.3 -163.3Q436.3 -178.7 426.2 -189.4Q416 -200 400.3 -200Q384.6 -200 373.8 -189.4Q363 -178.7 363 -163.3Q363 -147.9 373.8 -137.3Q384.6 -126.7 400.3 -126.7Z'
const MG_MEEM_TRANSFORM = 'translate(27 70.6) scale(0.08171)'
const MG_STAR = 'M50 10 L63.2 20.1 L79.7 22.3 L81.9 38.8 L92 52 L81.9 65.2 L79.7 81.7 L63.2 83.9 L50 94 L36.8 83.9 L20.3 81.7 L18.1 65.2 L8 52 L18.1 38.8 L20.3 22.3 L36.8 20.1 Z'
const MG_FATHA = 'M66 30.4 L50 35.9'

export const Monogram = ({ size = 40, className }) => {
  const id = useId().replace(/:/g, '')
  const gid = `mg-${id}`
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label="ماهر"
      className={cx('block shrink-0 rounded-[28%] shadow-[0_6px_16px_-8px_rgba(35,77,62,.8)]', className)}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1" gradientTransform="rotate(15 .5 .5)">
          <stop offset="0" stopColor="#2A5A49" />
          <stop offset="1" stopColor="#1B3D31" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="28" fill={`url(#${gid})`} />
      <path d={MG_STAR} fill="none" stroke="#C5B486" strokeOpacity=".18" strokeWidth="1.2" strokeLinejoin="round" />
      <g transform={MG_MEEM_TRANSFORM}>
        <path d={MG_MEEM} fill="#F8F6EF" />
      </g>
      <path d={MG_FATHA} stroke="#C5B486" strokeWidth="4.2" strokeLinecap="round" fill="none" />
    </svg>
  )
}
