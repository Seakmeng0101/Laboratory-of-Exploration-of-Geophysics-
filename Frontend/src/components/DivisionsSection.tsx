import { Link } from 'react-router-dom';
import { useDivisions } from './useDivisions';

const DivisionsSection = () => {
  const { groups, loading } = useDivisions();

  if (loading && groups.every(g => g.items.length === 0)) {
    return <div className="max-w-6xl mx-auto px-4 py-12 text-sm text-[var(--ink-soft)]">Loading services…</div>;
  }

  return (
    <section className="max-w-6xl mx-auto px-4 py-16">
      <h2 className="font-display text-3xl font-medium mb-8">What we do</h2>
      <div className="grid md:grid-cols-2 gap-6">
        {groups.map(g => (
          <div
            key={g.code}
            className="rounded-xl bg-[var(--paper-dim)] border-l-4 p-6"
            style={{ borderColor: g.accent }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] tracking-widest text-[var(--ink-soft)] mb-1">
                  {g.code.toUpperCase()}
                </p>
                <h3 className="font-display text-xl font-medium">{g.name}</h3>
              </div>
              <span className="font-display text-2xl font-medium" style={{ color: g.accent }}>
                {g.revenue}%
              </span>
            </div>

            <ul className="mt-4 space-y-1.5">
              {g.items.map(item => (
                <li key={item.slug}>
                  <Link
                    to={`/services?service=${item.slug}`}
                    className="flex items-start gap-2 text-sm text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors"
                  >
                    <span className="mt-2 w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: g.accent }} />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};

export default DivisionsSection;