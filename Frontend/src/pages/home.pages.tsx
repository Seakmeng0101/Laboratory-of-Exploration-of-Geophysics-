import { useEffect, useState, useCallback, useRef, memo } from 'react';
import { Link } from 'react-router-dom';
import { getAllProjects } from '../api/project.api';
import { Project } from '../types';
import { useDivisions, NavGroup } from '../components/useDivisions';
import mex1 from '../assets/mex1.jpg';
import mex2 from '../assets/mex2.jpg';
import mex3 from '../assets/mex3.jpg';
import Footer from '../components/Footer';
import logo1 from '../assets/logo1.jpg';
import logo2 from '../assets/logo2.jpg';
import logo3 from '../assets/logo3.webp';
import logo4 from '../assets/logo4.png';

/* ------------------------------------------------------------------ */
/* Design tokens                                                      */
/* ------------------------------------------------------------------ */

const FontStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');

    .surface-root {
      --paper: #EDEBE1;
      --paper-dim: #E3E0D2;
      --ink: #1B211D;
      --ink-soft: #4B5049;
      --moss: #33513B;
      --moss-dark: #24392A;
      --slate: #3E5A68;
      --ochre: #92662E;
      --line: #C9C4B4;
      background: var(--paper);
      color: var(--ink);
      font-family: 'Inter', sans-serif;
    }
    .font-display { font-family: 'Fraunces', serif; font-optical-sizing: auto; }
    .font-mono { font-family: 'IBM Plex Mono', monospace; }

    .reveal {
      opacity: 0;
      transform: translateY(14px);
      transition: opacity 0.7s ease, transform 0.7s ease;
    }
    .reveal.is-visible { opacity: 1; transform: translateY(0); }

    @media (prefers-reduced-motion: reduce) {
      .reveal { opacity: 1; transform: none; transition: none; }
    }

    .surface-root :focus-visible {
      outline: 2px solid var(--moss);
      outline-offset: 3px;
    }
  `}</style>
);

/* ------------------------------------------------------------------ */
/* Scroll-reveal wrapper                                              */
/* ------------------------------------------------------------------ */

const Reveal = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`reveal ${visible ? 'is-visible' : ''} ${className}`}>
      {children}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Carousel                                                           */
/* ------------------------------------------------------------------ */

interface CarouselProps {
  images: { src: string; alt: string }[];
  intervalMs?: number;
  autoPlay?: boolean;
}

const ChevronIcon = ({ direction }: { direction: 'left' | 'right' }) => (
  <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
    <path
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      d={direction === 'left' ? 'm15 19-7-7 7-7' : 'm9 5 7 7-7 7'}
    />
  </svg>
);

const Carousel = ({ images, intervalMs = 3800, autoPlay = true }: CarouselProps) => {
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const prev = useCallback(() => {
    setCurrent((p) => (p === 0 ? images.length - 1 : p - 1));
  }, [images.length]);

  const next = useCallback(() => {
    setCurrent((p) => (p + 1) % images.length);
  }, [images.length]);

  useEffect(() => {
    if (!autoPlay || isPaused) return;
    const interval = setInterval(next, intervalMs);
    return () => clearInterval(interval);
  }, [autoPlay, isPaused, intervalMs, next]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [prev, next]);

  return (
    <div
      className="relative w-full bg-[var(--ink)]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      role="region"
    >
      <div className="relative h-[calc(100svh-4rem)] min-h-[420px] overflow-hidden">
        {images.map((img, index) => (
          <div
            key={index}
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              index === current ? 'opacity-100 z-10' : 'opacity-0 z-0'
            }`}
            aria-hidden={index !== current}
          >
            <img
              src={img.src}
              alt={img.alt}
              className="w-full h-full object-cover object-[center_30%]"
              loading={index === 0 ? 'eager' : 'lazy'}
            />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--ink)]/60 via-transparent to-transparent z-20 pointer-events-none" />
      </div>

      <button
        type="button"
        onClick={prev}
        aria-label="Previous slide"
        className="absolute left-0 top-0 z-30 flex h-full items-center px-4 text-[var(--paper)]"
      >
        <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[var(--ink)]/40 hover:bg-[var(--ink)]/60 backdrop-blur-sm">
          <ChevronIcon direction="left" />
        </span>
      </button>

      <button
        type="button"
        onClick={next}
        aria-label="Next slide"
        className="absolute right-0 top-0 z-30 flex h-full items-center px-4 text-[var(--paper)]"
      >
        <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[var(--ink)]/40 hover:bg-[var(--ink)]/60 backdrop-blur-sm">
          <ChevronIcon direction="right" />
        </span>
      </button>

      {/* Dots */}
      <div className="absolute bottom-4 right-6 z-30 flex gap-2">
        {images.map((_, index) => (
          <button
            key={index}
            type="button"
            onClick={() => setCurrent(index)}
            aria-label={`Go to slide ${index + 1}`}
            className={`h-2 rounded-full transition-all ${
              index === current ? 'w-6 bg-[var(--paper)]' : 'w-2 bg-[var(--paper)]/50'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Overview                                                           */
/* ------------------------------------------------------------------ */

const OverviewSection = () => (
  <section className="max-w-6xl mx-auto px-4 pt-6 pb-14 grid grid-cols-1">
    <Reveal>
      <div className="h-full bg-[var(--paper-dim)] border-l-2 border-emerald-800 rounded-r-xl p-7">
        <h2 className="font-display text-2xl font-medium mb-3 text-center">WHO WE ARE</h2>
        <p className="text-[var(--ink-soft)] leading-relaxed">
          Exploration Geophysics Lab is a Cambodian company based in Phnom Penh. Our mission is to leverage advanced
          geophysical technologies—together with drone surveying and AI-assisted data analytics—supported by local
          scientific expertise, to help reduce exploration risk and improve decision-making for government agencies,
          mining companies, engineering firms, and development partners.
        </p>
      </div>
    </Reveal>
  </section>
);

/* ------------------------------------------------------------------ */
/* Business Divisions (live: reads the same data as the Services page) */
/* ------------------------------------------------------------------ */

const DivisionCard = ({ division }: { division: NavGroup }) => (
  <div
    className="h-full bg-[var(--paper-dim)] border-l-2 rounded-r-xl p-6 flex flex-col"
    style={{ borderColor: division.accent }}
  >
    <p className="font-mono text-[11px] tracking-widest text-[var(--ink-soft)] mb-1">
      {division.code.toUpperCase()}
    </p>
    <h3 className="font-display text-xl font-medium mb-3">{division.name}</h3>

    <p className="font-mono text-[10px] tracking-widest text-[var(--ink-soft)] mb-2">SERVICES</p>
    <ul className="space-y-1.5 mb-5 flex-1">
      {division.items.map((item) => (
        <li key={item.slug}>
          <Link
            to={`/services?service=${item.slug}`}
            className="group flex items-start gap-2 text-sm text-[var(--ink-soft)] hover:text-[var(--moss)] transition-colors"
          >
            <span
              className="mt-1.5 w-1 h-1 rounded-full flex-shrink-0"
              style={{ backgroundColor: division.accent }}
            />
            <span className="border-b border-transparent group-hover:border-[var(--moss)]">{item.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

const BusinessDivisions = () => {
  const { groups } = useDivisions();

  return (
    <section className="max-w-6xl mx-auto px-4 py-14">
      <Reveal className="text-center mb-10">
        <p className="font-mono text-[11px] tracking-widest text-[var(--ink-soft)] mb-2">WHAT WE DO</p>
        <h2 className="font-display text-3xl font-medium">Business Divisions</h2>
      </Reveal>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-stretch">
        {groups.map((division) => (
          <Reveal key={division.code} className="h-full">
            <DivisionCard division={division} />
          </Reveal>
        ))}
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Scope of Service                                                   */
/* ------------------------------------------------------------------ */

const SCOPE_OF_SERVICE = [
  'Mining and mineral exploration',
  'Groundwater exploration',
  'Infrastructure development',
  'Environmental assessment',
  'Energy projects',
  'GIS and remote sensing',
];

const CheckIcon = () => (
  <svg className="w-5 h-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
    <path stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
  </svg>
);

const ScopeOfService = () => (
  <section className="max-w-6xl mx-auto px-4 py-14">
    <Reveal className="text-center mb-10">
      <p className="font-mono text-[11px] tracking-widest text-[var(--ink-soft)] mb-2">WHAT WE OFFER</p>
      <h2 className="font-display text-3xl font-medium">Scope of Service</h2>
    </Reveal>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
      {SCOPE_OF_SERVICE.map((item) => (
        <Reveal key={item}>
          <div className="flex items-center gap-3 bg-[var(--paper-dim)] rounded-lg px-4 py-3">
            <span className="flex-shrink-0 w-7 h-7 rounded-full bg-[var(--moss)] flex items-center justify-center">
              <CheckIcon />
            </span>
            <span className="text-sm font-medium text-[var(--ink)]">{item}</span>
          </div>
        </Reveal>
      ))}
    </div>
  </section>
);

/* ------------------------------------------------------------------ */
/* Our Clients                                                        */
/* ------------------------------------------------------------------ */

interface Client {
  name: string;
  logo?: string;
  url?: string;
}

const CLIENTS: Client[] = [
  { name: 'ITC', logo: logo1 },
  { name: 'MPWT', logo: logo2 },
  { name: 'MME', logo: logo3 },
  { name: 'Royal Govt.', logo: logo4 },
];

const LogoBadge = memo(({ client }: { client: Client }) => {
  const [failed, setFailed] = useState(false);
  const showLogo = client.logo && !failed;

  const badge = (
    <div className="shrink-0 w-36 h-36 rounded-full bg-white border border-[var(--line)] flex items-center justify-center overflow-hidden mx-5 transform-gpu transition-transform duration-200 ease-out hover:scale-110 motion-reduce:transition-none motion-reduce:hover:scale-100">
      {showLogo ? (
        <img
          src={client.logo}
          alt={client.name}
          width={144}
          height={144}
          decoding="async"
          draggable={false}
          onError={() => setFailed(true)}
          className="w-full h-full object-contain p-4 select-none"
        />
      ) : (
        <span className="font-mono text-[10px] text-[var(--ink-soft)] text-center px-2 leading-tight">
          {client.name}
        </span>
      )}
    </div>
  );

  if (!client.url) return badge;

  return (
    <a
      href={client.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Visit ${client.name} website`}
      className="shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--moss)] focus-visible:ring-offset-2"
    >
      {badge}
    </a>
  );
});

const OurClients = () => (
  <section className="bg-[var(--paper-dim)] py-14 px-4">
    <div className="max-w-5xl mx-auto text-center">
      <h2 className="font-display text-3xl font-medium mb-2">Our Clients</h2>
      <p className="font-mono text-[11px] tracking-widest text-[var(--ink-soft)] mb-10">
        ORGANIZATIONS WE HAVE WORKED WITH
      </p>

      <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
          {[...CLIENTS, ...CLIENTS].map((client, i) => (
            <LogoBadge key={`${client.name}-${i}`} client={client} />
          ))}
        </div>
      </div>
    </div>
  </section>
);

/* ------------------------------------------------------------------ */
/* Recent news (same data as the Projects page)                       */
/* ------------------------------------------------------------------ */

const parseDescription = (desc: string[]): string[] => {
  try {
    if (!desc || desc.length === 0) return [];
    const first = desc[0];
    if (typeof first === 'string' && first.startsWith('[')) return JSON.parse(first);
    return desc;
  } catch {
    return desc;
  }
};

const NewsCard = ({ item }: { item: Project }) => {
  const bullets = parseDescription(item.description);
  const image = item.images?.[0] ? `http://localhost:4000/${item.images[0]}` : null;

  const linkClass =
    'inline-block self-start text-sm font-medium text-[var(--ink)] border-b border-[var(--ink)] pb-0.5 hover:text-[var(--moss)] hover:border-[var(--moss)] transition-colors';

  return (
    <div className="h-full bg-[var(--paper-dim)] rounded-xl overflow-hidden flex flex-col border border-[var(--line)] transition-transform hover:-translate-y-1">
      {image && (
        <img src={image} alt={item.title.trim()} className="w-full h-40 object-cover" loading="lazy" />
      )}
      <div className="p-5 flex flex-col flex-1">
        <p className="font-mono text-[11px] tracking-widest text-[var(--ink-soft)] mb-2">
          {item.company_title?.toUpperCase()}
        </p>
        <h3 className="font-display text-lg font-medium mb-2">{item.title.trim()}</h3>
        <p className="text-sm text-[var(--ink-soft)] flex-1 mb-5 line-clamp-4">{bullets[0]}</p>
        {item.link ? (
          <a href={item.link} target="_blank" rel="noreferrer" className={linkClass}>
            Learn more →
          </a>
        ) : (
          <Link to={`/projects/${item.id}`} className={linkClass}>
            Learn more →
          </Link>
        )}
      </div>
    </div>
  );
};

const RecentNewsSection = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllProjects()
      .then((res: any) => setProjects(res.data.projects.slice(0, 3)))
      .catch((err: any) => console.log('error loading recent projects:', err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="max-w-6xl mx-auto px-4 py-14">
      <Reveal className="text-center mb-10">
        <h2 className="font-display text-3xl font-medium">Recent News</h2>
        <p className="font-mono text-[11px] tracking-widest text-[var(--ink-soft)] mb-2">
          we have been working with some projects
        </p>
      </Reveal>

      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl border border-[var(--line)] overflow-hidden animate-pulse">
              <div className="h-40 bg-[var(--paper-dim)]" />
              <div className="p-5 space-y-2">
                <div className="h-3 w-1/3 bg-[var(--paper-dim)] rounded-full" />
                <div className="h-4 w-2/3 bg-[var(--paper-dim)] rounded-full" />
                <div className="h-3 w-full bg-[var(--paper-dim)] rounded-full" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && projects.length === 0 && (
        <p className="text-center text-[var(--ink-soft)]">No projects yet.</p>
      )}

      {!loading && projects.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {projects.map((item) => (
            <Reveal key={item.id} className="h-full">
              <NewsCard item={item} />
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

const IMAGES = [
  { src: mex1, alt: 'Geophysical survey work 1' },
  { src: mex2, alt: 'Geophysical survey work 2' },
  { src: mex3, alt: 'Geophysical survey work 3' },
];

const Home = () => (
  <div className="surface-root">
    <FontStyles />
    <Carousel images={IMAGES} />
    <OverviewSection />
    <RecentNewsSection />
    <BusinessDivisions />
    <ScopeOfService />
    <OurClients />
    <Footer />
  </div>
);

export default Home;