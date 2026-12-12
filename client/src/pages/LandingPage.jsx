/**
 * DockGate — Calm, Decluttered Liquid Glass Landing Page
 * Warm #f5f2ec editorial paper, gentle scroll-drifting mesh, true Chromium
 * SVG Liquid Glass on floating controls (frosted fallback elsewhere),
 * grounded interactive elements, and zero flying/overlapping scroll motion.
 */
import { useCallback, useEffect, useId, useRef, useState, version } from 'react';
import BrandMark from '../components/BrandMark.jsx';
import BlurText from '../components/reactbits/BlurText/BlurText.jsx';
import ReactBitsCountUp from '../components/reactbits/CountUp/CountUp.jsx';
import Magnet from '../components/reactbits/Magnet/Magnet.jsx';
import GlareHover from '../components/reactbits/GlareHover/GlareHover.jsx';

/* ─────────────────────────── helpers ─────────────────────────── */

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (n, a, b) => (n < a ? a : n > b ? b : n);
const clamp01 = (n) => clamp(n, 0, 1);

function useReveal(root) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.setAttribute('data-js', '');
    const items = Array.from(el.querySelectorAll('[data-reveal]'));
    if (typeof IntersectionObserver === 'undefined' || reducedMotion()) {
      items.forEach((i) => i.setAttribute('data-in', ''));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.setAttribute('data-in', '');
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -6% 0px' }
    );
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  }, [root]);
}

/* ─────────────────────────── Liquid Glass helper ─────────────────────────── */

function supportsSvgBackdrop() {
  if (typeof navigator === 'undefined' || typeof window === 'undefined')
    return false;
  const ua = navigator.userAgent;
  const chromium =
    /(Chrome|Chromium)\/\d+/.test(ua) && !/Firefox|FxiOS|CriOS|EdgiOS/.test(ua);
  const transparencyOk = !window.matchMedia(
    '(prefers-reduced-transparency: reduce)'
  ).matches;
  return chromium && transparencyOk;
}

function buildDisplacementMap(w, h, radius, bezel) {
  const W = Math.max(2, Math.round(w));
  const H = Math.max(2, Math.round(h));
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(W, H);
  const hw = W / 2;
  const hh = H / 2;
  const r = Math.min(radius, hw, hh);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = i + 0.5 - hw;
      const y = j + 0.5 - hh;
      const qx = Math.abs(x) - (hw - r);
      const qy = Math.abs(y) - (hh - r);
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const sd = Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
      const d = -sd;
      let nx = 0;
      let ny = 0;
      let mag = 0;
      if (d > 0 && d < bezel) {
        if (qx > 0 && qy > 0) {
          const l = Math.hypot(qx, qy) || 1;
          nx = (qx / l) * Math.sign(x);
          ny = (qy / l) * Math.sign(y);
        } else if (qx > qy) nx = Math.sign(x);
        else ny = Math.sign(y);
        const t = d / bezel;
        mag = Math.pow(1 - t, 2.4);
      }
      const k = (j * W + i) * 4;
      img.data[k] = 128 + nx * mag * 127;
      img.data[k + 1] = 128 + ny * mag * 127;
      img.data[k + 2] = 128;
      img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

function Glass({
  className = '',
  style,
  children,
  radius = 9999,
  bezel = 16,
  strength = 38,
  refract = true,
  ...rest
}) {
  const ref = useRef(null);
  const rawId = useId();
  const id = `fd-dg-g${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [map, setMap] = useState(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !refract || !supportsSvgBackdrop()) return;
    let raf = 0;
    let last = '';
    const build = () => {
      raf = 0;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const key = `${w}x${h}`;
      if (!w || !h || key === last) return;
      last = key;
      setMap({
        w,
        h,
        url: buildDisplacementMap(
          w,
          h,
          Math.min(radius, h / 2, w / 2),
          Math.min(bezel, h / 2, w / 2)
        ),
      });
    };
    const ro = new ResizeObserver(() => {
      if (!raf) raf = requestAnimationFrame(build);
    });
    ro.observe(el);
    build();
    return () => {
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [refract, radius, bezel]);

  const on = !!map?.url;
  return (
    <div
      ref={ref}
      className={`fd-dg-glass ${className}`}
      data-refract={on || undefined}
      style={
        on
          ? {
              ...style,
              backdropFilter: `url(#${id})`,
              WebkitBackdropFilter: `url(#${id})`,
            }
          : style
      }
      {...rest}
    >
      {on && map && (
        <svg
          className="fd-dg-glass-svg"
          width="0"
          height="0"
          aria-hidden="true"
          focusable="false"
        >
          <filter
            id={id}
            x="0"
            y="0"
            width={map.w}
            height={map.h}
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={map.url}
              x="0"
              y="0"
              width={map.w}
              height={map.h}
              preserveAspectRatio="none"
              result="map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={strength}
              xChannelSelector="R"
              yChannelSelector="G"
              result="dr"
            />
            <feColorMatrix
              in="dr"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="r"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={strength * 0.93}
              xChannelSelector="R"
              yChannelSelector="G"
              result="dg"
            />
            <feColorMatrix
              in="dg"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="g"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={strength * 0.86}
              xChannelSelector="R"
              yChannelSelector="G"
              result="db"
            />
            <feColorMatrix
              in="db"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="b"
            />
            <feBlend in="r" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b" mode="screen" result="rgb" />
            <feGaussianBlur in="rgb" stdDeviation="0.7" result="soft" />
            <feColorMatrix in="soft" type="saturate" values="1.4" />
          </filter>
        </svg>
      )}
      {children}
    </div>
  );
}

/* ─────────────────────────── photography ─────────────────────────── */

const FETCH_PRIORITY =
  Number.parseInt(version, 10) >= 19 ? 'fetchPriority' : 'fetchpriority';

const PHOTOS = {
  bays: {
    name: 'Northgate Loading Bays',
    src: '/img/dockgate/bays.jpg',
    alt: 'Modern warehouse loading bays with freight trucks docked at concrete aprons',
  },
  gate: {
    name: 'Main Gatehouse',
    src: '/img/dockgate/gate.jpg',
    alt: 'Warehouse security gatehouse with barrier arm and approaching freight truck',
  },
  yard: {
    name: 'Distribution Yard',
    src: '/img/dockgate/yard.jpg',
    alt: 'Aerial view of a structured distribution yard with lined freight bays',
  },
  supervisor: {
    name: 'Dock Operations',
    src: '/img/dockgate/bays.jpg',
    alt: 'Freight trucks lined up across modern warehouse loading bays',
  },
  supplier: {
    name: 'Inbound Fleet',
    src: '/img/dockgate/supplier.jpg',
    alt: 'Commercial freight truck arriving at warehouse staging yard',
  },
};

function Pic({ id, eager = false, alt }) {
  const p = PHOTOS[id] || PHOTOS.bays;
  const priority = eager ? { [FETCH_PRIORITY]: 'high' } : {};
  return (
    <div className="fd-dg-shot">
      <img
        className="fd-dg-shot-img"
        src={p.src}
        alt={alt ?? p.alt}
        decoding="async"
        loading={eager ? 'eager' : 'lazy'}
        {...priority}
      />
    </div>
  );
}

/* ─────────────────────────── icons ─────────────────────────── */

function Logo() {
  return <BrandMark size={24} />;
}

function Spark() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="8" cy="8" r="2" fill="currentColor" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path
        d="M6 3.5L10.5 8 6 12.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path
        d="M3.5 8.5l3 3 6-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ─────────────────────────── calm mesh backdrop ─────────────────────────── */

function Mesh() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    let raf = 0;
    const run = () => {
      raf = 0;
      const max = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      el.style.setProperty('--m', clamp01(window.scrollY / max).toFixed(4));
    };
    const q = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };
    q();
    window.addEventListener('scroll', q, { passive: true });
    window.addEventListener('resize', q);
    return () => {
      window.removeEventListener('scroll', q);
      window.removeEventListener('resize', q);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div className="fd-dg-mesh" aria-hidden="true" ref={ref}>
      <i className="fd-dg-blob fd-dg-b1" />
      <i className="fd-dg-blob fd-dg-b2" />
      <i className="fd-dg-blob fd-dg-b3" />
      <i className="fd-dg-grain" />
    </div>
  );
}

/* ─────────────────────────── nav ─────────────────────────── */

const LINKS = [
  ['#roles', 'How it works'],
  ['#numbers', 'Metrics'],
  ['#pricing', 'Pricing'],
  ['#faq', 'FAQ'],
];

function Nav({ onNavigateLogin }) {
  const [condensed, setCondensed] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setCondensed(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <header
      className="fd-dg-nav"
      data-condensed={condensed || undefined}
      data-open={open || undefined}
    >
      <Glass className="fd-dg-nav-glass" refract={false} aria-hidden="true" />
      <div className="fd-dg-nav-in">
        <a href="#top" className="fd-dg-brand" aria-label="DockGate home">
          <Logo />
          <span>DockGate</span>
        </a>
        <nav className="fd-dg-nav-links" aria-label="Primary">
          {LINKS.map(([h, l]) => (
            <a key={h} href={h}>
              {l}
            </a>
          ))}
        </nav>
        <div className="fd-dg-nav-right">
          <button
            type="button"
            onClick={() => onNavigateLogin('login')}
            className="fd-dg-nav-signin"
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => onNavigateLogin('register')}
            className="fd-dg-btn fd-dg-btn-sm"
          >
            Book a slot
          </button>
          <button
            type="button"
            className="fd-dg-burger"
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>
      <div className="fd-dg-sheet" hidden={!open}>
        {LINKS.map(([h, l]) => (
          <a key={h} href={h} onClick={() => setOpen(false)}>
            {l}
          </a>
        ))}
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            onNavigateLogin('login');
          }}
        >
          Sign in
        </button>
      </div>
    </header>
  );
}

/* ─────────────────────────── grounded hero ─────────────────────────── */

const ORDER = ['bays', 'gate', 'yard'];

const HUB_SLIDES = [
  { label: 'Keystone Cargo Hub', bay: 'BAY-04', slot: '2:00 PM', dot: '#16a34a', prompt: 'Keystone Cargo Hub · 2:00 PM · Standard 20ft' },
  { label: 'Keystone Cold Wing', bay: 'BAY-03', slot: '3:00 PM', dot: '#e8862a', prompt: 'Keystone Cargo Hub · 3:00 PM · Cold / Reefer' },
  { label: 'Keystone Heavy Yard', bay: 'BAY-05', slot: '4:00 PM', dot: '#2563eb', prompt: 'Keystone Cargo Hub · 4:00 PM · Flatbed' },
];

function Hero({ onNavigateLogin }) {
  const [front, setFront] = useState(0);
  const [paused, setPaused] = useState(false);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (paused || reducedMotion()) return;
    const id = window.setInterval(() => {
      setFront((f) => (f + 1) % ORDER.length);
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused]);

  const handleSubmit = useCallback(
    (e) => {
      e.preventDefault();
      setBusy(true);
      window.setTimeout(() => {
        setBusy(false);
        onNavigateLogin('register');
      }, reducedMotion() ? 0 : 450);
    },
    [onNavigateLogin]
  );

  const slide = HUB_SLIDES[front];

  return (
    <section className="fd-dg-hero" id="top">
      <div className="fd-dg-wrap fd-dg-hero-in">
        <div className="fd-dg-hero-copy">
          <p className="fd-dg-kicker fd-dg-in" style={{ '--d': '0ms' }}>
            Warehouse Dock Scheduling
          </p>
          <h1 className="fd-dg-h1">
            <BlurText
              text="Docks, on schedule."
              delay={110}
              animateBy="words"
              direction="top"
              stepDuration={0.35}
              blur={8}
              distance={26}
              trigger="load"
            />
          </h1>
          <p className="fd-dg-lede fd-dg-in" style={{ '--d': '210ms' }}>
            Book 1-hour unloading slots across your warehouses, issue instant
            4-digit gate passes to drivers, and clear gate queues for good.
          </p>

          <form
            className="fd-dg-in fd-dg-prompt-wrap"
            style={{ '--d': '290ms' }}
            onSubmit={handleSubmit}
          >
            <Glass className="fd-dg-prompt" radius={9999} bezel={16} strength={36}>
              <Spark />
              <label className="fd-dg-sr" htmlFor="fd-dg-prompt-input">
                Enter warehouse or truck plate
              </label>
              <input
                id="fd-dg-prompt-input"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={slide.prompt}
                autoComplete="off"
              />
              <Magnet padding={40} magnetStrength={5}>
                <button
                  type="submit"
                  className="fd-dg-btn fd-dg-btn-sm"
                  data-busy={busy || undefined}
                >
                  {busy ? 'Opening…' : 'Book slot'}
                </button>
              </Magnet>
            </Glass>
          </form>

          <div className="fd-dg-hero-sub fd-dg-in" style={{ '--d': '360ms' }}>
            <button
              type="button"
              onClick={() => onNavigateLogin('login')}
              className="fd-dg-text-link"
            >
              Sign in to workspace →
            </button>
            <span className="fd-dg-fine">
              Free for 1 warehouse · No driver app needed
            </span>
          </div>
        </div>

        {/* Grounded 3-Card Photo Fan + Single Anchored Liquid Glass Status Pill */}
        <div className="fd-dg-hero-stage fd-dg-in" style={{ '--d': '180ms' }}>
          <div
            className="fd-dg-fan"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            {ORDER.map((pid, i) => (
              <button
                key={pid}
                type="button"
                className="fd-dg-fan-card"
                data-pos={(i - front + ORDER.length) % ORDER.length}
                aria-pressed={i === front}
                aria-label={`Preview ${PHOTOS[pid].name}`}
                onClick={() => setFront(i)}
              >
                <Pic id={pid} eager={i === 0} />
              </button>
            ))}
          </div>

          <div className="fd-dg-stage-dock">
            <Glass className="fd-dg-chip" radius={9999} bezel={12} strength={28}>
              <span className="fd-dg-chip-label">
                <span>Facility</span>
                <b>{slide.label}</b>
              </span>
              <span className="fd-dg-chip-sep" aria-hidden="true" />
              <span className="fd-dg-chip-label">
                <span>Bay</span>
                <b>{slide.bay}</b>
              </span>
              <span className="fd-dg-chip-sep" aria-hidden="true" />
              <span className="fd-dg-chip-label">
                <span>Slot</span>
                <b>{slide.slot}</b>
              </span>
            </Glass>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────── logos ─────────────────────────── */

function Logos() {
  const names = [
    'NORTHGATE HUB',
    'Acme Freight',
    'veridian cold',
    'Chakan Logistics',
    'DECCAN 3PL',
    'Bhiwandi Park',
    'Kaveri Supply',
    'Apex Carriers',
  ];
  return (
    <section className="fd-dg-logos" aria-label="Warehouses running on DockGate">
      <p className="fd-dg-mini" data-reveal="">
        Built for distribution hubs, 3PLs, and manufacturing plants
      </p>
      <div className="fd-dg-marquee">
        <ul>
          {[...names, ...names].map((n, i) => (
            <li
              key={i}
              aria-hidden={i >= names.length || undefined}
              className={`fd-dg-wm-${i % 4}`}
            >
              {n}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ─────────────────────────── grounded 3-role showcase ─────────────────────────── */

const ROLES = [
  {
    id: 'supplier',
    label: 'Supplier',
    kicker: '01 · Carrier & Supplier Portal',
    title: 'Book an open bay in 15 seconds.',
    body: 'Pick a truck, choose an open 1-hour slot, and confirm. DockGate assigns the bay and sends the 4-digit PIN straight to the driver.',
    photo: 'supplier',
    pill: 'Instant Pass · Verified',
    bullets: [
      'Live 1-hour slot grid with automatic bay assignment',
      'Shareable driver pass with bay number and Maps directions',
      '1-click truck swap or cancellation before arrival',
    ],
  },
  {
    id: 'guard',
    label: 'Gate Guard',
    kicker: '02 · Main Gate Security',
    title: 'Match the 4-digit PIN. Open the gate.',
    body: 'Guards only see today’s scheduled and docked trucks. PO numbers, challans, and supplier details stay hidden. One tap checks a vehicle in and directs it to its bay.',
    photo: 'gate',
    pill: 'Gate View · PIN & Plate Only',
    bullets: [
      'Instant 4-digit PIN or plate verification on one screen',
      'Commercial paperwork and POs stay hidden at the gate',
      'One-tap check-in and check-out with automatic time logs',
    ],
  },
  {
    id: 'supervisor',
    label: 'Dock Supervisor',
    kicker: '03 · Warehouse Command Board',
    title: 'Run one hub or a fleet of twenty.',
    body: 'Monitor live bays on an interactive yard map, pause a damaged bay while upcoming trucks automatically move to open bays, and keep a complete record of every check-in.',
    photo: 'supervisor',
    pill: '8 Bays Live · Auto-Reassign',
    bullets: [
      'Multi-warehouse switcher + shareable booking links',
      '1-click bay maintenance pause with automatic truck moves',
      'Permanent gate log with daily CSV export',
    ],
  },
];

function RoleShowcase({ onNavigateLogin }) {
  const [active, setActive] = useState('supplier');
  const role = ROLES.find((r) => r.id === active) || ROLES[0];

  return (
    <section className="fd-dg-sec" id="roles">
      <div className="fd-dg-wrap">
        <div className="fd-dg-head fd-dg-head-row" data-reveal="">
          <div>
            <p className="fd-dg-kicker">Three roles, one shared schedule</p>
            <h2 className="fd-dg-h2">
              Everyone sees{' '}
              <span className="fd-dg-mute">only what they need.</span>
            </h2>
          </div>

          <Glass
            className="fd-dg-pills"
            radius={9999}
            bezel={14}
            strength={28}
            role="tablist"
            aria-label="DockGate roles"
          >
            {ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={r.id === active}
                onClick={() => setActive(r.id)}
              >
                {r.label}
              </button>
            ))}
          </Glass>
        </div>

        <div key={role.id} className="fd-dg-role-card fd-dg-fade-in">
          <div className="fd-dg-role-copy">
            <span className="fd-dg-role-kicker">{role.kicker}</span>
            <h3>{role.title}</h3>
            <p className="fd-dg-p">{role.body}</p>
            <ul className="fd-dg-role-list">
              {role.bullets.map((b) => (
                <li key={b}>
                  <Check />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <div className="fd-dg-role-act">
              <Magnet padding={55} magnetStrength={4}>
                <button
                  type="button"
                  onClick={() => onNavigateLogin('login')}
                  className="fd-dg-btn"
                >
                  Open {role.label} Portal
                </button>
              </Magnet>
            </div>
          </div>

          <div className="fd-dg-role-media">
            <GlareHover
              width="100%"
              height="100%"
              borderRadius="24px"
              glareColor="#ffffff"
              glareOpacity={0.28}
              glareAngle={-35}
              glareSize={35}
              transitionDuration={700}
              className="w-full h-full"
            >
              <Pic id={role.photo} />
            </GlareHover>
            <div className="fd-dg-role-pill">
              <Glass className="fd-dg-chip" radius={9999} bezel={12} strength={26}>
                <span>{role.pill}</span>
              </Glass>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────── count-up stats ─────────────────────────── */

function Stats() {
  const items = [
    { to: 6, dec: 0, suf: ' min', label: 'median gate check-in with 4-digit PIN' },
    { to: 38.5, dec: 1, suf: 'm', label: 'average unloading dwell time per bay' },
    { to: 88, dec: 0, suf: '%', label: 'on-time bay arrivals across hubs' },
    { to: 0, dec: 0, suf: '', label: 'double-booked bays' },
  ];
  return (
    <section className="fd-dg-stats" id="numbers" aria-label="DockGate in numbers">
      <div className="fd-dg-wrap">
        <dl className="fd-dg-stats-row">
          {items.map((s, n) => (
            <div key={s.label} data-reveal="" style={{ '--i': n }}>
              <dt>
                <ReactBitsCountUp
                  to={s.to}
                  decimals={s.dec}
                  suffix={s.suf}
                  duration={1.3}
                  easing="expo"
                  replayOnHover
                />
              </dt>
              <dd>{s.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ─────────────────────────── pricing ─────────────────────────── */

const PLANS = [
  {
    name: 'Starter',
    m: 0,
    y: 0,
    blurb: 'Run one warehouse with zero paper registers.',
    feats: [
      '1 warehouse · up to 6 bays',
      'Unlimited supplier bookings',
      '4-digit Gate Pass + Driver Link',
      'Gate Guard PIN check-in console',
    ],
    cta: 'Start free',
  },
  {
    name: 'Warehouse Pro',
    m: 79,
    y: 64,
    blurb: 'For high-volume hubs eliminating detention fees.',
    feats: [
      'Up to 5 warehouses · unlimited bays',
      'Live GPS approach map & ETAs',
      'Auto-reassign on bay maintenance',
      '30-min auto no-show slot release',
      'Permanent gate log + CSV export',
    ],
    cta: 'Start 14-day trial',
    hot: true,
  },
  {
    name: 'Fleet Enterprise',
    m: 249,
    y: 199,
    blurb: 'Multi-region 3PLs with custom rules & SSO.',
    feats: [
      'Unlimited warehouses & guard booths',
      'Custom operating shifts & quotas',
      'Dedicated onboarding & API access',
      'SSO & tamper-proof audit logs',
      'Priority support',
    ],
    cta: 'Get started',
  },
];

function Pricing({ onNavigateLogin }) {
  const [yearly, setYearly] = useState(true);
  return (
    <section className="fd-dg-sec" id="pricing">
      <div className="fd-dg-wrap">
        <div className="fd-dg-head fd-dg-head-center" data-reveal="">
          <p className="fd-dg-kicker">Pricing</p>
          <h2 className="fd-dg-h2">
            Less than one detention fine.{' '}
            <span className="fd-dg-mute">Every month.</span>
          </h2>
          <Glass
            className="fd-dg-seg"
            radius={9999}
            bezel={14}
            strength={28}
            role="radiogroup"
            aria-label="Billing period"
            data-yearly={yearly || undefined}
          >
            <i className="fd-dg-seg-thumb" aria-hidden="true" />
            <button
              type="button"
              role="radio"
              aria-checked={!yearly}
              onClick={() => setYearly(false)}
            >
              Monthly
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={yearly}
              onClick={() => setYearly(true)}
            >
              Yearly <em>save 20%</em>
            </button>
          </Glass>
        </div>
        <div className="fd-dg-plans">
          {PLANS.map((p, n) => (
            <article
              key={p.name}
              className="fd-dg-plan"
              data-hot={p.hot || undefined}
              data-reveal=""
              style={{ '--i': n }}
            >
              <div className="fd-dg-plan-top">
                <h3>{p.name}</h3>
                {p.hot && <span className="fd-dg-plan-tag">Most popular</span>}
              </div>
              <p className="fd-dg-plan-blurb">{p.blurb}</p>
              <div className="fd-dg-price">
                <span className="fd-dg-price-n" key={yearly ? 'y' : 'm'}>
                  ${yearly ? p.y : p.m}
                </span>
                <span className="fd-dg-price-per">
                  {p.m === 0 ? 'forever' : '/ month'}
                </span>
              </div>
              <p className="fd-dg-plan-bill">
                {p.m === 0
                  ? 'No credit card required'
                  : yearly
                  ? `$${p.y * 12} billed yearly`
                  : 'Billed monthly, cancel anytime'}
              </p>
              <button
                type="button"
                onClick={() => onNavigateLogin('register')}
                className={`fd-dg-btn ${p.hot ? '' : 'fd-dg-btn-soft'}`}
              >
                {p.cta}
              </button>
              <ul>
                {p.feats.map((f) => (
                  <li key={f}>
                    <Check />
                    {f}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────── faq ─────────────────────────── */

const FAQ = [
  [
    'Do truck drivers need to install an app or create an account?',
    'No. Each confirmed booking creates a simple pass link with the 4-digit PIN, bay number, Google Maps directions, and optional 1-tap GPS sharing.',
  ],
  [
    'Can two suppliers ever double-book the same loading bay?',
    'No. Once a bay is booked for an hour, it locks immediately so no other supplier can reserve that same slot.',
  ],
  [
    'What can Gate Guards see at the security booth?',
    'Gate guards only see today’s scheduled and docked trucks, plus their PIN and bay number. POs, challans, and supplier details stay hidden.',
  ],
  [
    'What happens if a bay breaks down mid-shift?',
    'Supervisors pause the bay in one click. DockGate automatically moves upcoming appointments for that bay into open matching bays and logs every change permanently.',
  ],
];

function Faq() {
  return (
    <section className="fd-dg-sec fd-dg-sec-tight" id="faq">
      <div className="fd-dg-wrap">
        <div className="fd-dg-head fd-dg-head-center" data-reveal="">
          <p className="fd-dg-kicker">Questions</p>
          <h2 className="fd-dg-h2">
            Good to know{' '}
            <span className="fd-dg-mute">before your first shift.</span>
          </h2>
        </div>
        <div className="fd-dg-faq" data-reveal="">
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>
                <span>{q}</span>
                <Chevron />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────── CTA + footer ─────────────────────────── */

function Cta({ onNavigateLogin }) {
  return (
    <section className="fd-dg-cta">
      <div className="fd-dg-wrap">
        <div className="fd-dg-cta-card" data-reveal="">
          <div className="fd-dg-cta-copy">
            <h2 className="fd-dg-cta-h">Run your loading bays on time.</h2>
            <p className="fd-dg-p">
              Sign in as a Supplier, Gate Guard, or Dock Supervisor to get
              started.
            </p>
            <div className="fd-dg-cta-btns">
              <button
                type="button"
                onClick={() => onNavigateLogin('register')}
                className="fd-dg-btn"
              >
                Start free
              </button>
              <button
                type="button"
                onClick={() => onNavigateLogin('login')}
                className="fd-dg-btn fd-dg-btn-soft"
              >
                Sign in
              </button>
            </div>
          </div>
          <div className="fd-dg-cta-shot">
            <Pic id="yard" />
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer({ onNavigateLogin }) {
  const cols = [
    ['Product', ['Supplier Portal', 'Gate Guard Console', 'Supervisor Board', 'Driver Pass']],
    ['Capabilities', ['Multi-Warehouse', 'Bay Maintenance', 'Live Approach Map', 'Audit Trail']],
    ['Access', ['Sign In', 'Create Account']],
  ];
  return (
    <footer className="fd-dg-foot">
      <div className="fd-dg-wrap">
        <div className="fd-dg-foot-top">
          <div>
            <a href="#top" className="fd-dg-brand" aria-label="DockGate home">
              <Logo />
              <span>DockGate</span>
            </a>
            <p className="fd-dg-foot-p">
              Loading-bay scheduling and 4-digit gate passes for warehouses.
            </p>
          </div>
          {cols.map(([h, items]) => (
            <div key={h}>
              <h4>{h}</h4>
              <ul>
                {items.map((it) => (
                  <li key={it}>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigateLogin(
                          it === 'Create Account' ? 'register' : 'login'
                        )
                      }
                    >
                      {it}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="fd-dg-foot-bot">
          <span>© 2026 DockGate Operations</span>
          <span>Role-based access · Complete gate history.</span>
        </div>
      </div>
    </footer>
  );
}

/* ─────────────────────────── page ─────────────────────────── */

export default function LandingPage({ onNavigateLogin }) {
  const root = useRef(null);
  useReveal(root);

  return (
    <div className="fd-dg" ref={root}>
      <style>{css}</style>
      <Mesh />
      <Nav onNavigateLogin={onNavigateLogin} />
      <main>
        <Hero onNavigateLogin={onNavigateLogin} />
        <Logos />
        <RoleShowcase onNavigateLogin={onNavigateLogin} />
        <Stats />
        <Pricing onNavigateLogin={onNavigateLogin} />
        <Faq />
        <Cta onNavigateLogin={onNavigateLogin} />
      </main>
      <Footer onNavigateLogin={onNavigateLogin} />
    </div>
  );
}

/* ─────────────────────────── styles ─────────────────────────── */

const css = `
.fd-dg {
  --fd-ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --fd-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --fd-dur-1: 120ms;
  --fd-dur-2: 240ms;
  --fd-dur-3: 420ms;
  --fd-dur-4: 640ms;

  --fd-dg-ink: #16161d;
  --fd-dg-ink-2: #2a2a33;
  --fd-dg-mute: #4f4f5c;
  --fd-dg-paper: #f5f2ec;
  --fd-dg-line: rgba(22, 22, 29, 0.08);
  --fd-dg-accent: #8a3f14;
  --fd-dg-glass-tint: rgba(255, 255, 255, 0.24);
  --fd-dg-glass-frost: rgba(255, 255, 255, 0.62);
  --fd-dg-sans: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Plus Jakarta Sans", "Inter", "Segoe UI", Roboto, sans-serif;

  position: relative; display: block; margin: 0; padding: 0; isolation: isolate; overflow-x: clip;
  background: var(--fd-dg-paper); color: var(--fd-dg-ink);
  font: 400 1rem/1.5 var(--fd-dg-sans); letter-spacing: -0.01em; text-align: left;
  -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;
  overflow-x: clip; color-scheme: light;
}
.fd-dg, .fd-dg *, .fd-dg *::before, .fd-dg *::after { box-sizing: border-box; }
.fd-dg :where(h1, h2, h3, h4, p, ul, ol, li, dl, dt, dd, figure, figcaption, blockquote, main, header, footer, section, nav, article, label, form) {
  margin: 0; padding: 0; border: 0; font: inherit; color: inherit; letter-spacing: inherit; background: none;
}
.fd-dg :where(ul, ol) { list-style: none; }
.fd-dg :where(a) { color: inherit; text-decoration: none; }
.fd-dg :where(button, input) { appearance: none; -webkit-appearance: none; margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; letter-spacing: inherit; text-align: inherit; line-height: inherit; border-radius: 0; box-shadow: none; }
.fd-dg :where(button) { cursor: pointer; }
.fd-dg :where(svg) { display: block; overflow: visible; }
.fd-dg :where(b, strong) { font-weight: 600; }
.fd-dg :where(em) { font-style: normal; }
.fd-dg :where(a, button, input, [tabindex]):focus-visible { outline: 2px solid rgba(138, 63, 20, 0.7); outline-offset: 2px; }
.fd-dg-sr { position: absolute !important; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }

.fd-dg-wrap { width: 100%; max-width: 1180px; margin: 0 auto; padding: 0 32px; }
.fd-dg-kicker { font: 600 0.875rem/1.3 var(--fd-dg-sans); color: var(--fd-dg-accent); }
.fd-dg-h2 { margin-top: 10px; max-width: 18em; font: 600 clamp(2rem, 4.2vw, 3.25rem)/1.06 var(--fd-dg-sans); letter-spacing: -0.035em; text-wrap: balance; }
.fd-dg-mute { color: #6e6e7a; }
.fd-dg-p { margin-top: 16px; max-width: 36em; font: 400 1.0625rem/1.55 var(--fd-dg-sans); color: var(--fd-dg-mute); }
.fd-dg-mini { font: 500 0.875rem/1.4 var(--fd-dg-sans); color: var(--fd-dg-mute); text-align: center; }
.fd-dg-head-row { display: flex; justify-content: space-between; align-items: flex-end; gap: 28px; flex-wrap: wrap; }
.fd-dg-head-center { display: flex; flex-direction: column; align-items: center; text-align: center; }
.fd-dg-head-center .fd-dg-h2 { margin-left: auto; margin-right: auto; }
.fd-dg-sec { position: relative; padding: 104px 0; }
.fd-dg-sec-tight { padding: 80px 0; }

/* calm backdrop */
.fd-dg-mesh { position: fixed; inset: -10vh -10vw; z-index: -1; pointer-events: none; overflow: hidden; --m: 0; }
.fd-dg-blob { position: absolute; display: block; width: 58vmax; height: 58vmax; border-radius: 50%; opacity: 0.78; will-change: transform; }
.fd-dg-b1 { left: -12vmax; top: -18vmax; background: radial-gradient(closest-side, #f0d2bd, rgba(240,210,189,0)); transform: translate3d(calc(var(--m) * 16vw), calc(var(--m) * 18vh), 0); }
.fd-dg-b2 { right: -16vmax; top: -4vmax; background: radial-gradient(closest-side, #d6dde0, rgba(214,221,224,0)); transform: translate3d(calc(var(--m) * -14vw), calc(var(--m) * 20vh), 0); }
.fd-dg-b3 { left: 16vw; bottom: -22vmax; background: radial-gradient(closest-side, #f7dcb8, rgba(247,220,184,0)); transform: translate3d(calc(var(--m) * -12vw), calc(var(--m) * -14vh), 0); }
.fd-dg-grain { position: absolute; inset: 0; opacity: 0.28; mix-blend-mode: soft-light; background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.5'/></svg>"); }

/* liquid glass */
.fd-dg-glass {
  position: relative; isolation: isolate;
  background: var(--fd-dg-glass-frost);
  -webkit-backdrop-filter: blur(18px) saturate(180%); backdrop-filter: blur(18px) saturate(180%);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -1px 0 rgba(255,255,255,0.35),
    inset 1px 0 0 rgba(255,255,255,0.5), inset -1px 0 0 rgba(255,255,255,0.5),
    0 1px 2px rgba(22,22,29,0.06), 0 12px 32px -12px rgba(22,22,29,0.2);
}
.fd-dg-glass[data-refract] { background: var(--fd-dg-glass-tint); }
.fd-dg-glass::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; background: linear-gradient(160deg, rgba(255,255,255,0.5), rgba(255,255,255,0) 40%, rgba(255,255,255,0) 70%, rgba(255,255,255,0.2)); mix-blend-mode: soft-light; z-index: 1; }
.fd-dg-glass > * { position: relative; z-index: 2; }
.fd-dg-glass-svg { position: absolute !important; width: 0; height: 0; overflow: hidden; pointer-events: none; }

/* buttons */
.fd-dg-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 46px; padding: 0 22px; border-radius: 9999px;
  background: var(--fd-dg-ink); color: #fff; font: 500 0.9375rem/1 var(--fd-dg-sans); letter-spacing: -0.01em; white-space: nowrap;
  transition: transform var(--fd-dur-1) var(--fd-ease-out), background-color var(--fd-dur-2) var(--fd-ease-out);
}
.fd-dg-btn:hover { background: #000; }
.fd-dg-btn:active { transform: scale(0.97); }
.fd-dg-btn-sm { height: 36px; padding: 0 16px; font-size: 0.875rem; }
.fd-dg-btn-soft { background: rgba(22,22,29,0.06); color: var(--fd-dg-ink); }
.fd-dg-btn-soft:hover { background: rgba(22,22,29,0.11); }
.fd-dg-btn[data-busy] { background: var(--fd-dg-accent); }

/* nav */
.fd-dg-nav { position: sticky; top: 0; z-index: 50; display: block; height: 72px; }
.fd-dg-nav-glass {
  position: absolute; inset: 0; border-radius: 9999px; opacity: 0;
  clip-path: inset(0 0 0 0 round 0px);
  transition: opacity var(--fd-dur-3) var(--fd-ease-out), clip-path var(--fd-dur-4) var(--fd-ease-out);
}
.fd-dg-nav[data-condensed] .fd-dg-nav-glass, .fd-dg-nav[data-open] .fd-dg-nav-glass { opacity: 1; clip-path: inset(10px max(16px, calc((100% - 920px) / 2)) 10px max(16px, calc((100% - 920px) / 2)) round 9999px); }
.fd-dg-nav[data-open] .fd-dg-nav-glass { clip-path: inset(10px 16px -300px 16px round 28px); }
.fd-dg-nav-in { position: relative; z-index: 1; display: flex; align-items: center; gap: 24px; max-width: 1180px; height: 72px; margin: 0 auto; padding: 0 32px; transition: max-width var(--fd-dur-4) var(--fd-ease-out), padding var(--fd-dur-4) var(--fd-ease-out); }
.fd-dg-nav[data-condensed] .fd-dg-nav-in { max-width: 920px; padding: 0 24px 0 28px; }
.fd-dg-brand { display: inline-flex; align-items: center; gap: 8px; font: 600 1.0625rem/1 var(--fd-dg-sans); letter-spacing: -0.02em; }
.fd-dg-nav-links { display: flex; gap: 2px; margin: 0 auto; }
.fd-dg-nav-links a { display: inline-flex; align-items: center; height: 34px; padding: 0 14px; border-radius: 9999px; font: 500 0.875rem/1 var(--fd-dg-sans); color: var(--fd-dg-ink-2); transition: background-color var(--fd-dur-1) linear; }
.fd-dg-nav-links a:hover { background: rgba(22,22,29,0.06); }
.fd-dg-nav-right { display: flex; align-items: center; gap: 8px; }
.fd-dg-nav-signin { padding: 0 12px; font: 500 0.875rem/1 var(--fd-dg-sans); color: var(--fd-dg-ink-2); }
.fd-dg-burger { display: none; position: relative; width: 40px; height: 40px; border-radius: 9999px; }
.fd-dg-burger span { position: absolute; left: 12px; right: 12px; height: 1.5px; border-radius: 2px; background: var(--fd-dg-ink); transition: transform var(--fd-dur-3) var(--fd-spring); }
.fd-dg-burger span:first-child { top: 16px; }
.fd-dg-burger span:last-child { top: 23px; }
.fd-dg-nav[data-open] .fd-dg-burger span:first-child { transform: translateY(3.5px) rotate(45deg); }
.fd-dg-nav[data-open] .fd-dg-burger span:last-child { transform: translateY(-3.5px) rotate(-45deg); }
.fd-dg-sheet { position: relative; z-index: 1; display: grid; padding: 8px 40px 24px; }
.fd-dg-sheet[hidden] { display: none; }
.fd-dg-sheet a, .fd-dg-sheet button { padding: 13px 0; border-bottom: 1px solid var(--fd-dg-line); font: 600 1.125rem/1.2 var(--fd-dg-sans); text-align: left; }

/* grounded hero */
.fd-dg-hero { position: relative; padding: 64px 0 88px; }
.fd-dg-hero-in { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 56px; align-items: center; }
.fd-dg-in { animation: fd-dg-in 750ms var(--fd-ease-out) both; animation-delay: var(--d, 0ms); }
@keyframes fd-dg-in { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
.fd-dg-fade-in { animation: fd-dg-in 380ms var(--fd-ease-out) both; }
.fd-dg-h1 { margin-top: 16px; font: 650 clamp(3rem, 6.4vw, 5.5rem)/0.96 var(--fd-dg-sans); letter-spacing: -0.045em; }
.fd-dg-h1 > span { display: block; white-space: nowrap; }
.fd-dg-lede { margin-top: 22px; max-width: 28em; font: 400 clamp(1.0625rem, 1.4vw, 1.1875rem)/1.5 var(--fd-dg-sans); color: var(--fd-dg-mute); }
.fd-dg-prompt-wrap { margin-top: 32px; max-width: 520px; }
.fd-dg-prompt { display: flex; align-items: center; gap: 10px; height: 58px; padding: 0 10px 0 20px; border-radius: 9999px; color: var(--fd-dg-accent); }
.fd-dg-prompt input { flex: 1; min-width: 0; height: 100%; font: 450 0.9375rem/1 var(--fd-dg-sans); color: var(--fd-dg-ink); outline: none; }
.fd-dg-prompt input::placeholder { color: #5d5d6a; opacity: 1; }
.fd-dg-prompt:focus-within { box-shadow: inset 0 1px 0 rgba(255,255,255,0.95), 0 0 0 3px rgba(138,63,20,0.22), 0 12px 32px -12px rgba(22,22,29,0.2); }
.fd-dg-hero-sub { margin-top: 18px; display: flex; flex-wrap: wrap; align-items: center; gap: 18px; }
.fd-dg-text-link { font: 600 0.875rem/1 var(--fd-dg-sans); color: var(--fd-dg-ink); }
.fd-dg-text-link:hover { color: var(--fd-dg-accent); }
.fd-dg-fine { font: 400 0.8125rem/1.4 var(--fd-dg-sans); color: var(--fd-dg-mute); }

.fd-dg-hero-stage { position: relative; display: flex; flex-direction: column; align-items: center; gap: 20px; }
.fd-dg-fan { position: relative; width: 100%; aspect-ratio: 1 / 0.88; }
.fd-dg-fan-card { position: absolute; left: 50%; top: 50%; display: block; width: 64%; aspect-ratio: 4 / 4.6; border-radius: 26px; overflow: hidden; transform: translate(-50%, -50%); box-shadow: 0 34px 70px -34px rgba(40,28,16,0.45), 0 0 0 1px rgba(255,255,255,0.8); transition: transform 600ms var(--fd-ease-out); }
.fd-dg-fan-card[data-pos="0"] { z-index: 3; cursor: default; }
.fd-dg-fan-card[data-pos="1"] { z-index: 2; transform: translate(calc(-50% + 34%), calc(-50% + 3%)) rotate(5deg) scale(0.84); }
.fd-dg-fan-card[data-pos="2"] { z-index: 1; transform: translate(calc(-50% - 34%), calc(-50% + 3%)) rotate(-5deg) scale(0.84); }
.fd-dg-fan-card[data-pos="1"]:hover { transform: translate(calc(-50% + 36%), calc(-50% + 1%)) rotate(6deg) scale(0.86); }
.fd-dg-fan-card[data-pos="2"]:hover { transform: translate(calc(-50% - 36%), calc(-50% + 1%)) rotate(-6deg) scale(0.86); }
.fd-dg-stage-dock { display: flex; justify-content: center; width: 100%; }

.fd-dg-chip { display: inline-flex; align-items: center; gap: 12px; min-height: 48px; padding: 8px 22px 8px 18px; border-radius: 9999px; font: 500 0.875rem/1.2 var(--fd-dg-sans); color: var(--fd-dg-ink); white-space: nowrap; }
.fd-dg-chip-dot { width: 9px; height: 9px; border-radius: 50%; box-shadow: 0 0 0 3px rgba(255,255,255,0.75); }
.fd-dg-chip-label { display: flex; flex-direction: column; gap: 2px; }
.fd-dg-chip-label span { font: 500 0.6875rem/1.1 var(--fd-dg-sans); color: var(--fd-dg-mute); }
.fd-dg-chip-label b { font: 600 0.875rem/1.1 var(--fd-dg-sans); font-variant-numeric: tabular-nums; }
.fd-dg-chip-sep { width: 1px; align-self: stretch; margin: 2px 2px; background: rgba(22,22,29,0.12); }

/* photography */
.fd-dg-shot { position: absolute; inset: 0; overflow: hidden; background: #dcd7ce; }
.fd-dg-shot-img { display: block; width: 100%; height: 100%; object-fit: cover; }

/* logos */
.fd-dg-logos { padding: 16px 0 32px; }
.fd-dg-marquee { margin-top: 20px; overflow: hidden; -webkit-mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); }
.fd-dg-marquee ul { display: flex; width: max-content; gap: 60px; padding-right: 60px; animation: fd-dg-marq 44s linear infinite; }
.fd-dg-marquee li { white-space: nowrap; color: #3d3d48; }
@keyframes fd-dg-marq { to { transform: translateX(-50%); } }
.fd-dg-wm-0 { font: 600 1.0625rem/1 var(--fd-dg-sans); letter-spacing: 0.2em; }
.fd-dg-wm-1 { font: italic 500 1.3rem/1 Georgia, "Times New Roman", serif; }
.fd-dg-wm-2 { font: 700 1.3rem/1 var(--fd-dg-sans); letter-spacing: -0.04em; }
.fd-dg-wm-3 { font: 400 1.1875rem/1 var(--fd-dg-sans); letter-spacing: 0.02em; }

/* grounded 3-role showcase */
.fd-dg-pills { display: inline-flex; flex-wrap: wrap; gap: 4px; padding: 5px; border-radius: 9999px; }
.fd-dg-pills button { display: inline-flex; align-items: center; height: 38px; padding: 0 18px; border-radius: 9999px; font: 500 0.875rem/1 var(--fd-dg-sans); color: var(--fd-dg-ink); transition: background-color var(--fd-dur-2) var(--fd-ease-out), box-shadow var(--fd-dur-2) var(--fd-ease-out); }
.fd-dg-pills button:hover { background: rgba(22,22,29,0.05); }
.fd-dg-pills button[aria-selected="true"] { background: #fff; font-weight: 600; box-shadow: 0 1px 2px rgba(0,0,0,0.08), 0 6px 14px -6px rgba(30,20,60,0.25); }

.fd-dg-role-card { margin-top: 36px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 44px; align-items: center; padding: 40px; border-radius: 36px; background: rgba(255,255,255,0.78); box-shadow: 0 0 0 1px rgba(255,255,255,0.95), 0 36px 72px -44px rgba(40,28,16,0.42); }
.fd-dg-role-kicker { font: 600 0.8125rem/1.2 var(--fd-dg-sans); color: var(--fd-dg-accent); }
.fd-dg-role-copy h3 { margin-top: 10px; font: 600 clamp(1.75rem, 3.2vw, 2.5rem)/1.08 var(--fd-dg-sans); letter-spacing: -0.03em; }
.fd-dg-role-list { display: grid; gap: 12px; margin-top: 24px; }
.fd-dg-role-list li { display: flex; gap: 10px; align-items: flex-start; font: 450 0.9375rem/1.4 var(--fd-dg-sans); color: var(--fd-dg-ink-2); }
.fd-dg-role-list li svg { flex: none; margin-top: 3px; color: var(--fd-dg-accent); }
.fd-dg-role-act { margin-top: 28px; }
.fd-dg-role-media { position: relative; height: 400px; border-radius: 26px; overflow: hidden; box-shadow: 0 28px 56px -32px rgba(40,28,16,0.4); }
.fd-dg-role-pill { position: absolute; left: 16px; bottom: 16px; z-index: 2; }

/* stats */
.fd-dg-stats { padding: 12px 0 0; }
.fd-dg-stats-row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.fd-dg-stats-row div { padding: 26px; border-radius: 26px; background: rgba(255,255,255,0.76); box-shadow: 0 0 0 1px rgba(255,255,255,0.95), 0 20px 40px -30px rgba(40,28,16,0.32); }
.fd-dg-stats-row dt { font: 650 clamp(2.125rem, 3.6vw, 3.25rem)/1 var(--fd-dg-sans); letter-spacing: -0.05em; font-variant-numeric: tabular-nums; }
.fd-dg-stats-row dd { margin-top: 10px; font: 400 0.9375rem/1.4 var(--fd-dg-sans); color: var(--fd-dg-mute); }

/* pricing */
.fd-dg-seg { position: relative; display: inline-grid; grid-template-columns: 1fr 1fr; margin-top: 30px; padding: 5px; border-radius: 9999px; }
.fd-dg-seg button { position: relative; z-index: 3; display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 40px; padding: 0 20px; border-radius: 9999px; font: 500 0.9375rem/1 var(--fd-dg-sans); color: var(--fd-dg-ink); }
.fd-dg-seg em { font-size: 0.75rem; color: var(--fd-dg-accent); font-weight: 600; }
.fd-dg-seg-thumb { position: absolute; z-index: 2; top: 5px; bottom: 5px; left: 5px; width: calc(50% - 5px); border-radius: 9999px; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,0.08), 0 6px 16px -6px rgba(30,20,60,0.28); transition: transform var(--fd-dur-3) var(--fd-spring); }
.fd-dg-seg[data-yearly] .fd-dg-seg-thumb { transform: translateX(100%); }
.fd-dg-plans { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; margin-top: 48px; align-items: stretch; }
.fd-dg-plan { display: flex; flex-direction: column; padding: 30px; border-radius: 30px; background: rgba(255,255,255,0.82); box-shadow: 0 0 0 1px rgba(255,255,255,0.95), 0 28px 56px -40px rgba(40,28,16,0.38); }
.fd-dg-plan[data-hot] { background: var(--fd-dg-ink); color: #fff; box-shadow: 0 36px 72px -34px rgba(40,28,16,0.58); }
.fd-dg-plan-top { display: flex; justify-content: space-between; align-items: center; }
.fd-dg-plan h3 { font: 600 1.3rem/1.2 var(--fd-dg-sans); letter-spacing: -0.02em; }
.fd-dg-plan-tag { display: inline-flex; align-items: center; height: 26px; padding: 0 10px; border-radius: 9999px; background: rgba(255,255,255,0.14); font: 600 0.75rem/1 var(--fd-dg-sans); }
.fd-dg-plan-blurb { margin-top: 8px; font: 400 0.9375rem/1.45 var(--fd-dg-sans); color: var(--fd-dg-mute); }
.fd-dg-plan[data-hot] .fd-dg-plan-blurb, .fd-dg-plan[data-hot] .fd-dg-plan-bill, .fd-dg-plan[data-hot] .fd-dg-price-per { color: #b9b9c6; }
.fd-dg-price { display: flex; align-items: baseline; gap: 8px; margin-top: 26px; }
.fd-dg-price-n { display: inline-block; font: 650 3.25rem/1 var(--fd-dg-sans); letter-spacing: -0.055em; font-variant-numeric: tabular-nums; }
.fd-dg-price-per { font: 400 1rem/1 var(--fd-dg-sans); color: var(--fd-dg-mute); }
.fd-dg-plan-bill { margin-top: 8px; font: 400 0.8125rem/1.4 var(--fd-dg-sans); color: var(--fd-dg-mute); }
.fd-dg-plan .fd-dg-btn { margin-top: 24px; width: 100%; }
.fd-dg-plan[data-hot] .fd-dg-btn { background: #fff; color: var(--fd-dg-ink); }
.fd-dg-plan ul { display: grid; gap: 11px; margin-top: 24px; }
.fd-dg-plan li { display: flex; gap: 10px; align-items: center; font: 400 0.9375rem/1.35 var(--fd-dg-sans); }
.fd-dg-plan li svg { flex: none; color: var(--fd-dg-accent); }
.fd-dg-plan[data-hot] li svg { color: #f7dcb8; }

/* faq */
.fd-dg-faq { display: grid; gap: 12px; max-width: 740px; margin: 44px auto 0; }
.fd-dg-faq details { border-radius: 22px; background: rgba(255,255,255,0.82); box-shadow: 0 0 0 1px rgba(255,255,255,0.95), 0 18px 36px -30px rgba(40,28,16,0.35); }
.fd-dg-faq summary { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 20px 24px; border-radius: 22px; font: 600 1rem/1.35 var(--fd-dg-sans); letter-spacing: -0.015em; cursor: pointer; list-style: none; }
.fd-dg-faq summary::-webkit-details-marker { display: none; }
.fd-dg-faq summary svg { flex: none; color: var(--fd-dg-mute); transform: rotate(90deg); transition: transform var(--fd-dur-3) var(--fd-spring); }
.fd-dg-faq details[open] summary svg { transform: rotate(-90deg); }
.fd-dg-faq details p { max-width: 38em; padding: 0 24px 22px; font: 400 0.9375rem/1.55 var(--fd-dg-sans); color: var(--fd-dg-mute); }

/* cta */
.fd-dg-cta { padding: 24px 0 104px; }
.fd-dg-cta-card { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr); align-items: stretch; border-radius: 36px; overflow: hidden; background: rgba(255,255,255,0.8); box-shadow: 0 0 0 1px rgba(255,255,255,0.95), 0 44px 88px -48px rgba(40,28,16,0.45); }
.fd-dg-cta-copy { padding: 56px; }
.fd-dg-cta-h { font: 650 clamp(2rem, 4.2vw, 3.25rem)/1.02 var(--fd-dg-sans); letter-spacing: -0.04em; text-wrap: balance; }
.fd-dg-cta-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px; }
.fd-dg-cta-shot { position: relative; min-height: 340px; }

/* footer */
.fd-dg-foot { padding: 56px 0 32px; background: rgba(255,255,255,0.62); border-top: 1px solid rgba(255,255,255,0.9); }
.fd-dg-foot-top { display: grid; grid-template-columns: 1.6fr repeat(3, minmax(0, 1fr)); gap: 32px; }
.fd-dg-foot-p { margin-top: 14px; max-width: 22em; font: 400 0.875rem/1.5 var(--fd-dg-sans); color: var(--fd-dg-mute); }
.fd-dg-foot h4 { font: 600 0.8125rem/1 var(--fd-dg-sans); }
.fd-dg-foot ul { display: grid; gap: 10px; margin-top: 14px; }
.fd-dg-foot ul button { font: 400 0.875rem/1.3 var(--fd-dg-sans); color: var(--fd-dg-mute); transition: color var(--fd-dur-1) linear; text-align: left; }
.fd-dg-foot ul button:hover { color: var(--fd-dg-ink); }
.fd-dg-foot-bot { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-top: 48px; padding-top: 20px; border-top: 1px solid var(--fd-dg-line); font: 400 0.8125rem/1.3 var(--fd-dg-sans); color: var(--fd-dg-mute); }

/* subtle reveal */
.fd-dg[data-js] [data-reveal] { opacity: 0; transform: translateY(18px); transition: opacity var(--fd-dur-4) var(--fd-ease-out), transform 700ms var(--fd-ease-out); transition-delay: calc(var(--i, 0) * 70ms); }
.fd-dg[data-js] [data-reveal][data-in] { opacity: 1; transform: none; }

/* responsive */
@media (max-width: 1000px) {
  .fd-dg-nav-links, .fd-dg-nav-signin { display: none; }
  .fd-dg-burger { display: block; }
  .fd-dg-nav[data-condensed] .fd-dg-nav-in { max-width: none; padding: 0 32px; }
  .fd-dg-nav[data-condensed] .fd-dg-nav-glass { clip-path: inset(10px 16px 10px 16px round 9999px); }
  .fd-dg-hero-in { grid-template-columns: minmax(0, 1fr); gap: 40px; }
  .fd-dg-hero-stage { max-width: 560px; width: 100%; justify-self: center; }
  .fd-dg-role-card { grid-template-columns: 1fr; padding: 28px; gap: 28px; }
  .fd-dg-role-media { height: 300px; }
  .fd-dg-stats-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .fd-dg-plans { grid-template-columns: 1fr; max-width: 500px; margin-left: auto; margin-right: auto; }
  .fd-dg-cta-card { grid-template-columns: 1fr; }
  .fd-dg-cta-shot { min-height: 280px; }
}
@media (max-width: 720px) {
  .fd-dg-wrap, .fd-dg-nav-in, .fd-dg-nav[data-condensed] .fd-dg-nav-in { padding: 0 18px; }
  .fd-dg-nav-right .fd-dg-btn-sm { display: none; }
  .fd-dg-sheet { padding: 4px 24px 24px; }
  .fd-dg-sec { padding: 64px 0; }
  .fd-dg-hero { padding: 28px 0 56px; }
  .fd-dg-h1 { font-size: clamp(2.35rem, 10vw, 3.25rem); line-height: 1.02; }
  .fd-dg-h1 > span, .fd-dg-h1 > p { white-space: normal; }
  .fd-dg-lede { margin-top: 16px; font-size: 1rem; }
  .fd-dg-prompt-wrap { margin-top: 24px; max-width: 100%; }
  .fd-dg-prompt { height: 52px; padding: 0 8px 0 14px; gap: 8px; }
  .fd-dg-prompt input { font-size: 0.875rem; }
  .fd-dg-prompt .fd-dg-btn-sm { height: 36px; padding: 0 14px; font-size: 0.8125rem; }
  .fd-dg-hero-stage { max-width: 100%; overflow: hidden; padding: 8px 0 4px; }
  .fd-dg-fan { width: 100%; max-width: 340px; aspect-ratio: 1 / 0.96; }
  .fd-dg-fan-card { width: 62%; border-radius: 20px; }
  .fd-dg-fan-card[data-pos="1"] { transform: translate(calc(-50% + 25%), calc(-50% + 3%)) rotate(4deg) scale(0.8); }
  .fd-dg-fan-card[data-pos="2"] { transform: translate(calc(-50% - 25%), calc(-50% + 3%)) rotate(-4deg) scale(0.8); }
  .fd-dg-chip { max-width: 100%; flex-wrap: wrap; justify-content: center; white-space: normal; padding: 8px 14px; font-size: 0.78rem; gap: 8px 10px; border-radius: 20px; }
  .fd-dg-chip-label b { font-size: 0.8rem; }
  .fd-dg-pills { width: 100%; justify-content: space-between; border-radius: 22px; }
  .fd-dg-pills button { flex: 1 1 auto; justify-content: center; padding: 0 10px; height: 36px; font-size: 0.8125rem; }
  .fd-dg-role-card { padding: 22px 18px; border-radius: 26px; gap: 22px; }
  .fd-dg-role-media { height: 240px; border-radius: 20px; }
  .fd-dg-stats-row { gap: 12px; }
  .fd-dg-stats-row div { padding: 18px 16px; border-radius: 20px; }
  .fd-dg-stats-row dt { font-size: clamp(1.65rem, 7vw, 2.25rem); }
  .fd-dg-stats-row dd { font-size: 0.8125rem; }
  .fd-dg-seg { width: 100%; max-width: 330px; }
  .fd-dg-seg button { padding: 0 10px; font-size: 0.8125rem; gap: 5px; }
  .fd-dg-seg em { font-size: 0.6875rem; }
  .fd-dg-plan { padding: 24px 20px; border-radius: 24px; }
  .fd-dg-faq summary { padding: 16px 18px; font-size: 0.9375rem; }
  .fd-dg-faq details p { padding: 0 18px 18px; font-size: 0.875rem; }
  .fd-dg-cta { padding-bottom: 64px; }
  .fd-dg-cta-card { border-radius: 26px; }
  .fd-dg-cta-copy { padding: 28px 20px; }
  .fd-dg-cta-shot { min-height: 220px; }
  .fd-dg-foot-top { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .fd-dg-foot-top > div:first-child { grid-column: 1 / -1; }
}
@media (max-width: 420px) {
  .fd-dg-fan { max-width: 290px; }
  .fd-dg-fan-card[data-pos="1"] { transform: translate(calc(-50% + 22%), calc(-50% + 3%)) rotate(4deg) scale(0.78); }
  .fd-dg-fan-card[data-pos="2"] { transform: translate(calc(-50% - 22%), calc(-50% + 3%)) rotate(-4deg) scale(0.78); }
  .fd-dg-chip-sep { display: none; }
  .fd-dg-chip { gap: 8px 14px; }
}
@media (prefers-reduced-motion: reduce) {
  .fd-dg *, .fd-dg *::before, .fd-dg *::after { animation: none !important; transition-duration: 0.01ms !important; }
  .fd-dg[data-js] [data-reveal] { opacity: 1; transform: none; }
}
@media (prefers-reduced-transparency: reduce) {
  .fd-dg-glass, .fd-dg-glass[data-refract] { background: rgba(250,250,252,0.97); -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }
}
`;
