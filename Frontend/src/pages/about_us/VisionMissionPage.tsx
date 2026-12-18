import { useEffect, useState } from 'react'; 
import Footer from '../../components/Footer';
import { useAuth } from '../../hooks/useAuth';
import { getSections, saveSection, deleteSection } from '../../api/pageSection.api';
import missionImg from '../../assets/mission.webp';

type ValueItem = { name: string; text: string };
type Sections = {
  hero?: { title: string; text: string };
  vision?: { year: string; text: string };
  mission?: { text: string };
  values?: { items: ValueItem[] };
};
type Key = keyof Sections;

const DEFAULTS: Required<Sections> = {
  hero: { title: 'Exploring Beneath the Surface.Decoding the Earth Beneath Our Feet', text: '' },
  vision: { year: '2035', text: '' },
  mission: { text: '' },
  values: { items: [] },
};

const Styles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600&display=swap');
    .vm-root {
      --paper:#EDEBE1; --paper-dim:#E3E0D2; --ink:#1B211D; --ink-soft:#4B5049;
      --moss:#33513B; --slate:#3E5A68; --ochre:#92662E; --line:#C9C4B4;
      background:var(--paper); color:var(--ink); font-family:'Inter',sans-serif;
    }
    .vm-root .display { font-family:'Fraunces',serif; font-optical-sizing:auto; }
    @keyframes settle { from{transform:translateY(-28px);opacity:0} to{transform:translateY(0);opacity:1} }
    .layer { animation: settle .9s cubic-bezier(.2,.7,.2,1) both; }
    .layer:nth-child(1){animation-delay:.45s} .layer:nth-child(2){animation-delay:.3s}
    .layer:nth-child(3){animation-delay:.15s} .layer:nth-child(4){animation-delay:0s}
    @media (prefers-reduced-motion: reduce){ .layer{animation:none} }
    .vm-root :focus-visible { outline:2px solid var(--moss); outline-offset:3px; }
  `}</style>
);

const Strata = () => (
  <svg viewBox="0 0 600 440" className="w-full h-auto" role="img" aria-label="Layers of ground seen in cross-section">
    <g className="layer"><path d="M0 330 C120 300 230 360 340 332 S520 300 600 328 V440 H0Z" fill="#1B211D" /></g>
    <g className="layer"><path d="M0 250 C110 220 220 280 330 252 S510 222 600 248 V440 H0Z" fill="#3E5A68" /></g>
    <g className="layer"><path d="M0 170 C130 140 240 200 350 172 S520 146 600 168 V440 H0Z" fill="#33513B" /></g>
    <g className="layer"><path d="M0 95 C120 70 250 120 360 96 S520 74 600 92 V440 H0Z" fill="#92662E" /></g>
    <line x1="470" y1="40" x2="470" y2="420" stroke="#EDEBE1" strokeWidth="2" strokeDasharray="6 6" />
    {[110, 190, 270, 350].map(y => (
      <line key={y} x1="458" y1={y} x2="482" y2={y} stroke="#EDEBE1" strokeWidth="2" />
    ))}
  </svg>
);

const TITLES: Record<Key, string> = {
  hero: 'Hero section', vision: 'Vision', mission: 'Mission', values: 'Core values',
};

const inputClass =
  'w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-cyan-300';

const VisionMissionPage = () => {
  const { canEdit } = useAuth();
  const [sections, setSections] = useState<Sections>({});
  const [loading, setLoading] = useState(true);

  const [editKey, setEditKey] = useState<Key | null>(null);
  const [draft, setDraft] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteKey, setDeleteKey] = useState<Key | null>(null);

  const load = () => {
    setLoading(true);
    getSections()
      .then((res: any) => setSections(res.data.sections))
      .catch((err: any) => console.log('error:', err))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openEdit = (key: Key) => {
    setEditKey(key);
    setDraft(JSON.parse(JSON.stringify(sections[key] ?? DEFAULTS[key])));
    setError('');
  };

  const closeEdit = () => { setEditKey(null); setDraft(null); setError(''); };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editKey) return;
    setSaving(true);
    setError('');
    try {
      await saveSection(editKey, draft);
      closeEdit();
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteKey) return;
    try {
      await deleteSection(deleteKey);
      setDeleteKey(null);
      load();
    } catch (err) {
      console.log('delete error:', err);
    }
  };

  // Edit / Delete buttons shown to staff only
  const Controls = ({ k, dark = false }: { k: Key; dark?: boolean }) =>
    canEdit ? (
      <div className="flex gap-2">
        <button onClick={() => openEdit(k)}
          className="px-3 py-1.5 text-xs font-semibold rounded-md bg-cyan-500 text-white hover:bg-cyan-600 transition">
          Edit
        </button>
        <button onClick={() => setDeleteKey(k)}
          className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition ${
            dark ? 'border-white/40 text-white hover:bg-white/10' : 'border-red-300 text-red-600 hover:bg-red-50'
          }`}>
          Delete
        </button>
      </div>
    ) : null;

  // Shown to staff when a section was deleted
  const Restore = ({ k }: { k: Key }) =>
    canEdit && !sections[k] ? (
      <div className="max-w-6xl mx-auto px-4 py-3">
        <button onClick={() => openEdit(k)}
          className="px-4 py-2 text-xs font-semibold rounded-md border border-dashed border-gray-400 text-gray-600 hover:bg-white/60 transition">
          + Restore "{TITLES[k]}" section
        </button>
      </div>
    ) : null;

  if (loading) {
    return <div className="vm-root min-h-screen flex items-center justify-center text-sm text-gray-500">Loading…</div>;
  }

  const { hero, vision, mission, values } = sections;

  return (
    <div className="vm-root">
      <Styles />

      {/* Hero */}
{hero ? (
  <section className="max-w-7xl mx-auto px-4 pt-16 pb-14 grid md:grid-cols-[1fr_1.3fr] gap-10 items-center relative">
    {/* Text on the left */}
    <div>
      <div className="mb-4"><Controls k="hero" /></div>
      <h1 className="display text-4xl md:text-5xl font-medium leading-[1.05]">{hero.title}</h1>
      <p className="mt-6 text-[var(--ink-soft)] leading-relaxed max-w-md">{hero.text}</p>
    </div>

    {/* Image on the right, larger */}
    <div className="rounded-2xl overflow-hidden border border-[var(--line)] shadow-sm">
      <img
        src={missionImg}
        alt="Geophysical exploration fieldwork"
        className="w-full h-auto block"
      />
    </div>
  </section>
) : <Restore k="hero" />}

      {/* Vision */}
      {vision ? (
        <section className="bg-[var(--ink)] text-[var(--paper)]">
          <div className="max-w-6xl mx-auto px-4 py-16 grid md:grid-cols-[200px_1fr] gap-6 md:gap-12 items-start">
            <p className="display text-6xl md:text-7xl font-medium text-[var(--ochre)] leading-none">{vision.year}</p>
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="display text-2xl md:text-3xl font-medium">Vision</h2>
                <Controls k="vision" dark />
              </div>
              <p className="display text-xl md:text-2xl leading-relaxed max-w-2xl">{vision.text}</p>
            </div>
          </div>
        </section>
      ) : <Restore k="vision" />}

      {/* Mission */}
      {mission ? (
        <section className="max-w-6xl mx-auto px-4 py-16 grid md:grid-cols-[200px_1fr] gap-6 md:gap-12 items-start">
          <p className="display text-6xl md:text-7xl font-medium text-[var(--moss)] leading-none" aria-hidden="true">↓</p>
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="display text-2xl md:text-3xl font-medium">Mission</h2>
              <Controls k="mission" />
            </div>
            <p className="display text-xl md:text-2xl leading-relaxed max-w-2xl">{mission.text}</p>
          </div>
        </section>
      ) : <Restore k="mission" />}

      {/* Values */}
      {values ? (
        <section className="max-w-6xl mx-auto px-4 pb-20">
          <div className="flex items-center justify-between mb-8">
            <h2 className="display text-2xl md:text-3xl font-medium">Core values</h2>
            <Controls k="values" />
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            {values.items.map((v, i) => (
              <div key={i} className="bg-[var(--paper-dim)] rounded-xl border border-[var(--line)] p-6">
                <h3 className="display text-xl font-medium mb-2">{v.name}</h3>
                <p className="text-[var(--ink-soft)] leading-relaxed">{v.text}</p>
              </div>
            ))}
          </div>
        </section>
      ) : <Restore k="values" />}

      <Footer
        address="Room 405I, building I, Institute of Technology of Cambodia,  Russian Federation Boulevard, Phnom Penh, Cambodia"
        phone="+855 87550501 & +855 85818336"
        email="explorationgeophysicslab@gmail.com"
        facebookUrl="https://www.facebook.com/share/1C49f1S1tz/"
        telegramUrl="https://t.me/MuoyYiGeophysicist"
        linkedInUrl="https://www.linkedin.com/company/laboratory-of-exploration-geophysics-ggg-itc/"
      />

      {/* Edit modal */}
      {editKey && draft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={closeEdit}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800">Edit {TITLES[editKey]}</h3>
            </div>

            <form onSubmit={handleSave}>
              <div className="px-6 py-5 space-y-4">

                {editKey === 'hero' && (<>
                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-gray-700">Title</label>
                    <input className={inputClass} required value={draft.title}
                      onChange={e => setDraft({ ...draft, title: e.target.value })} />
                  </div>
                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-gray-700">Text</label>
                    <textarea className={`${inputClass} resize-none`} rows={5} required value={draft.text}
                      onChange={e => setDraft({ ...draft, text: e.target.value })} />
                  </div>
                </>)}

                {editKey === 'vision' && (<>
                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-gray-700">Year</label>
                    <input className={inputClass} required value={draft.year}
                      onChange={e => setDraft({ ...draft, year: e.target.value })} />
                  </div>
                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-gray-700">Vision text</label>
                    <textarea className={`${inputClass} resize-none`} rows={5} required value={draft.text}
                      onChange={e => setDraft({ ...draft, text: e.target.value })} />
                  </div>
                </>)}

                {editKey === 'mission' && (
                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-gray-700">Mission text</label>
                    <textarea className={`${inputClass} resize-none`} rows={6} required value={draft.text}
                      onChange={e => setDraft({ ...draft, text: e.target.value })} />
                  </div>
                )}

                {editKey === 'values' && (<>
                  {draft.items.map((item: ValueItem, i: number) => (
                    <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-3">
                      <input className={inputClass} required placeholder="Name" value={item.name}
                        onChange={e => {
                          const items = [...draft.items]; items[i] = { ...item, name: e.target.value };
                          setDraft({ ...draft, items });
                        }} />
                      <textarea className={`${inputClass} resize-none`} rows={3} required placeholder="Description"
                        value={item.text}
                        onChange={e => {
                          const items = [...draft.items]; items[i] = { ...item, text: e.target.value };
                          setDraft({ ...draft, items });
                        }} />
                      <button type="button" className="text-xs font-semibold text-red-500 hover:underline"
                        onClick={() => setDraft({ ...draft, items: draft.items.filter((_: any, idx: number) => idx !== i) })}>
                        Remove value
                      </button>
                    </div>
                  ))}
                  <button type="button"
                    className="w-full py-2 text-sm font-medium border border-dashed border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50"
                    onClick={() => setDraft({
                      ...draft,
                      items: [...draft.items, { name: '', text: '' }],
                    })}>
                    + Add value
                  </button>
                </>)}

                {error && <p className="text-sm text-red-500 bg-red-50 px-4 py-2.5 rounded-lg">{error}</p>}
              </div>

              <div className="flex gap-3 px-6 py-4 border-t border-gray-200">
                <button type="button" onClick={closeEdit}
                  className="flex-1 py-2.5 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition">
                  Cancel
                </button>
                <button type="submit" disabled={saving}
                  className="flex-1 py-2.5 text-sm font-semibold text-white bg-cyan-500 rounded-lg hover:bg-cyan-600 transition disabled:opacity-60">
                  {saving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete modal */}
      {deleteKey && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={() => setDeleteKey(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Delete section</h3>
            <p className="text-sm text-gray-500 mb-6">
              Delete the <strong>{TITLES[deleteKey]}</strong> section? Visitors will no longer see it. You can restore it later.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteKey(null)}
                className="flex-1 py-2.5 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition">
                Cancel
              </button>
              <button onClick={handleDelete}
                className="flex-1 py-2.5 text-sm font-semibold text-white bg-red-500 rounded-lg hover:bg-red-600 transition">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VisionMissionPage;