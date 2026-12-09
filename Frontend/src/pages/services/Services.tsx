import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { getAllServices, createService, updateService, deleteService } from '../../api/service.api';
import { Service } from '../../types';
import { DIVISIONS, FOOTER_PROPS, slugify } from '../../components/divisions';
import FontStyles from '../../components/FontStyles';


const API_URL = 'http://localhost:4000';

interface NavItem {
  slug: string;
  label: string; // shown on screen (can be renamed)
  name: string; // original name: entries are saved under this
  customId?: Service['id']; // set only for services added from the web
  renameId?: Service['id']; // marker entry that holds the new name, if renamed
}
interface NavGroup {
  code: string;
  name: string;
  accent: string;
  items: NavItem[];
}

/* Some backends (MongoDB) return "_id" instead of "id". Update and delete need
   the id in the URL, so make sure every service always has an "id". */
const normalize = (s: any): Service => ({ ...s, id: s.id ?? s._id });

/* Readable error: shows the HTTP status and tells you when it is a network / CORS problem. */
const errMsg = (err: any, fallback: string) => {
  console.error(fallback, err?.response?.status, err?.response?.data ?? err);
  if (!err?.response) {
    return `${fallback} Cannot reach the server. Check that the backend is running and that CORS allows PUT and DELETE.`;
  }
  const status = err.response.status;
  const message = err.response.data?.message || err.response.statusText || '';
  return `${fallback} (${status}${message ? `: ${message}` : ''})`;
};

/* Newest first, so a newly added entry always lands at the top of its service.
   Works with numeric ids (bigger id = newer). If your ids are not numbers
   (MongoDB ObjectId / UUID), it falls back to createdAt, and if that is missing
   too, the API order is kept as-is. */
const newestFirst = (a: Service, b: Service) => {
  const x = Number(a.id);
  const y = Number(b.id);
  if (!Number.isNaN(x) && !Number.isNaN(y)) return y - x;

  const ca = new Date((a as any).createdAt).getTime();
  const cb = new Date((b as any).createdAt).getTime();
  if (!Number.isNaN(ca) && !Number.isNaN(cb)) return cb - ca;

  return 0;
};

/* No backend change needed: the service is stored inside the saved title as
   "Ground magnetics | Survey in Kampong Speu".  Old entries whose title is just
   the service name still work (they simply have no extra heading). */
const SEP = ' | ';

const parseTitle = (raw: string) => {
  const i = raw.indexOf(SEP);
  return i === -1
    ? { service: raw.trim(), title: '' }
    : { service: raw.slice(0, i).trim(), title: raw.slice(i + SEP.length).trim() };
};

/* Services added from the web are stored as marker entries:
   "__service__ | Division A | Ground magnetics" (no backend change needed). */
const NAV = '__service__'; // __service__ | Division A | Ground magnetics   (a service added from the web)
const RENAME = '__rename__'; // __rename__ | <service slug> | New name       (a renamed service)
const HIDE = '__hide__'; // __hide__ | <service slug>                        (a deleted built-in service)

const parseMarker = (raw: string) => {
  const [tag, ...rest] = raw.split(SEP);
  return { tag, rest };
};

const belongsTo = (entry: Service, slug: string) => slugify(parseTitle(entry.title).service) === slug;

const ServicesPage = () => {
  const role = sessionStorage.getItem('role') || 'visitor';
  const canEdit = role === 'admin' || role === 'moderator';

  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  // modal state
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Service | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ title: '', description: '', link: '' });
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  // "add service to a division" modal
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [newService, setNewService] = useState({ code: DIVISIONS[0]?.code ?? '', label: '' });

  // "edit service name" modal
  const [showEditService, setShowEditService] = useState(false);
  const [editLabel, setEditLabel] = useState('');

  const fetchServices = () => {
    setLoading(true);
    getAllServices()
      .then(res => setServices((res.data.services as any[]).map(normalize)))
      .catch(err => console.log('error:', err))
      .finally(() => setLoading(false));
  };
  useEffect(() => { fetchServices(); }, []);

  /* ---------- navigation model: the divisions and services from the home page ---------- */
  const markers = useMemo(() => {
    const custom: { code: string; label: string; id: Service['id'] }[] = [];
    const renames: Record<string, { label: string; id: Service['id'] }> = {};
    const hidden = new Set<string>();
    services.forEach(sv => {
      const { tag, rest } = parseMarker(sv.title);
      if (tag === NAV && rest.length >= 2) {
        custom.push({ code: rest[0], label: rest.slice(1).join(SEP).trim(), id: sv.id });
      } else if (tag === RENAME && rest.length >= 2) {
        renames[rest[0]] = { label: rest.slice(1).join(SEP).trim(), id: sv.id };
      } else if (tag === HIDE && rest[0]) {
        hidden.add(rest[0]);
      }
    });
    return { custom, renames, hidden };
  }, [services]);

  const groups: NavGroup[] = useMemo(() => {
    const toItem = (name: string, customId?: Service['id']): NavItem => {
      const slug = slugify(name);
      const r = markers.renames[slug];
      return { slug, name, label: r?.label || name, customId, renameId: r?.id };
    };
    return DIVISIONS.map(d => ({
      code: d.code,
      name: d.name,
      accent: d.accent,
      items: [
        ...d.services.filter(sv => !markers.hidden.has(slugify(sv))).map(sv => toItem(sv)),
        ...markers.custom.filter(c => c.code === d.code).map(c => toItem(c.label, c.id)),
      ],
    }));
  }, [markers]);

  const allItems = groups.flatMap(g => g.items);
  const selectedSlug = params.get('service') || allItems[0]?.slug || '';
  const selectedGroup = groups.find(g => g.items.some(i => i.slug === selectedSlug));
  const selectedItem = allItems.find(i => i.slug === selectedSlug);
  const selectedLabel = selectedItem?.label ?? '';
  const selectedName = selectedItem?.name ?? '';
  const accent = selectedGroup?.accent ?? 'var(--moss)';

  // every entry saved for the selected service, newest first (new ones go on top)
  const entries = useMemo(
    () => services.filter(s => belongsTo(s, selectedSlug)).sort(newestFirst),
    [services, selectedSlug]
  );
  const hasDetails = (slug: string) => services.some(s => belongsTo(s, slug));

  /* ---------- modal handlers ---------- */
  // The entry is tied to the service you are on; the title is typed by the user.
  const openAddModal = () => {
    setEditingItem(null);
    setForm({ title: '', description: '', link: '' });
    setImage(null);
    setPreview(null);
    setError('');
    setShowModal(true);
  };

  const openEditModal = (item: Service) => {
    setEditingItem(item);
    setForm({ title: parseTitle(item.title).title, description: item.description, link: item.link || '' });
    setPreview(item.image ? `${API_URL}/${item.image}` : null);
    setImage(null);
    setError('');
    setShowModal(true);
  };

  const handleClose = () => {
    setShowModal(false);
    setEditingItem(null);
    setImage(null);
    setPreview(null);
    setError('');
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (editingItem && (editingItem.id === undefined || editingItem.id === null || editingItem.id === '')) {
      setError('This entry has no id, so it cannot be updated. Check what the backend returns (id or _id).');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', `${selectedName}${SEP}${form.title.trim()}`);
      formData.append('description', form.description);
      formData.append('link', form.link);
      if (image) formData.append('image', image);
      if (editingItem) await updateService(editingItem.id, formData);
      else await createService(formData);
      handleClose();
      fetchServices();
    } catch (err: any) {
      setError(errMsg(err, editingItem ? 'Could not update this entry.' : 'Could not save this entry.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (target: Service) => {
    if (target.id === undefined || target.id === null || target.id === '') {
      window.alert('This entry has no id, so it cannot be deleted. Check what the backend returns (id or _id).');
      return;
    }
    if (!window.confirm(`Delete "${parseTitle(target.title).title || target.title}"? This cannot be undone.`)) return;
    try {
      await deleteService(target.id);
      fetchServices();
    } catch (err: any) {
      window.alert(errMsg(err, 'Could not delete this entry.'));
    }
  };

  const openServiceModal = () => {
    setError('');
    setNewService({ code: selectedGroup?.code ?? DIVISIONS[0]?.code ?? '', label: '' });
    setShowServiceModal(true);
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newService.label.trim();
    const slug = slugify(label);
    if (!label) return;
    if (allItems.some(i => i.slug === slug)) {
      setError('This service already exists.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', [NAV, newService.code, label].join(SEP));
      fd.append('description', '-');
      fd.append('link', '');
      await createService(fd);
      setShowServiceModal(false);
      fetchServices();
      navigate(`/services?service=${slug}`, { replace: true });
    } catch (err: any) {
      setError(errMsg(err, 'Could not add this service.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openEditService = () => {
    if (!selectedItem) return;
    setError('');
    setEditLabel(selectedItem.label);
    setShowEditService(true);
  };

  // Rename: only the displayed name changes; the entries stay attached to the service.
  const handleEditService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    const label = editLabel.trim();
    if (!label) return;
    if (allItems.some(i => i.slug !== selectedItem.slug && slugify(i.label) === slugify(label))) {
      setError('A service with this name already exists.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', [RENAME, selectedItem.slug, label].join(SEP));
      fd.append('description', '-');
      fd.append('link', '');
      if (selectedItem.renameId !== undefined) await updateService(selectedItem.renameId, fd);
      else await createService(fd);
      setShowEditService(false);
      fetchServices();
    } catch (err: any) {
      setError(errMsg(err, 'Could not rename this service.'));
    } finally {
      setSubmitting(false);
    }
  };

  // Delete works for every service: added ones are removed, built-in ones are hidden.
  const handleDeleteService = async () => {
    if (!selectedItem) return;
    if (!window.confirm(`Delete the service "${selectedItem.label}" and all its entries? This cannot be undone.`)) return;
    try {
      const ids: Service['id'][] = entries.map(en => en.id);
      if (selectedItem.customId !== undefined) ids.push(selectedItem.customId);
      if (selectedItem.renameId !== undefined) ids.push(selectedItem.renameId);
      await Promise.all(ids.map(id => deleteService(id)));

      if (selectedItem.customId === undefined) {
        // built-in service: it lives in the code, so save a "hidden" marker instead
        const fd = new FormData();
        fd.append('title', [HIDE, selectedItem.slug].join(SEP));
        fd.append('description', '-');
        fd.append('link', '');
        await createService(fd);
      }
      fetchServices();
      navigate('/services', { replace: true });
    } catch (err: any) {
      window.alert(errMsg(err, 'Could not delete this service.'));
      fetchServices(); // some entries may already be deleted, so refresh the list
    }
  };

  /* ---------- UI ---------- */
  return (
    <div className="surface-root min-h-screen">
      <FontStyles />

      {/* Header */}
      <header className="max-w-6xl mx-auto px-4 pt-14 pb-8">
        <p className="font-mono text-[11px] tracking-widest text-[var(--ink-soft)] mb-2">WHAT WE OFFER</p>
        <h1 className="font-display text-4xl font-medium">Our Services</h1>
        <p className="mt-3 max-w-xl text-[var(--ink-soft)] leading-relaxed">
          Choose a service to see what the survey involves and what you receive.
        </p>
        {canEdit && (
          <button
            onClick={openServiceModal}
            className="mt-5 rounded-lg border border-[var(--moss)] px-4 py-2 text-sm font-medium text-[var(--moss)] hover:bg-[var(--paper-dim)] transition-colors"
          >
            + Add service
          </button>
        )}
      </header>

      <div className="max-w-6xl mx-auto px-4 pb-20 grid grid-cols-1 md:grid-cols-[17rem_1fr] gap-8 md:gap-12">
        {/* Mobile: grouped select */}
        <div className="md:hidden">
          <label htmlFor="service-select" className="font-mono text-[11px] tracking-widest text-[var(--ink-soft)]">
            SERVICE
          </label>
          <select
            id="service-select"
            value={selectedSlug}
            onChange={e => navigate(`/services?service=${e.target.value}`, { replace: true })}
            className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[var(--paper-dim)] px-4 py-3 text-sm"
          >
            {groups.map(g => (
              <optgroup key={g.code} label={g.name}>
                {g.items.map(i => (
                  <option key={i.slug} value={i.slug}>{i.label}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Desktop: sidebar */}
        <aside className="hidden md:block">
          <nav aria-label="Services" className="sticky top-6 space-y-7">
            {groups.map(group => (
              <div key={group.code}>
                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-[var(--line)]">
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: group.accent }} />
                  <p className="font-display text-base font-medium">{group.name}</p>
                </div>
                <ul className="space-y-0.5">
                  {group.items.map(item => {
                    const active = item.slug === selectedSlug;
                    return (
                      <li key={item.slug}>
                        <Link
                          to={`/services?service=${item.slug}`}
                          replace
                          aria-current={active ? 'page' : undefined}
                          className={`flex items-center justify-between rounded-md px-3 py-2 text-sm transition-colors ${
                            active
                              ? 'bg-[var(--moss)] text-[var(--paper)] font-medium'
                              : 'text-[var(--ink-soft)] hover:bg-[var(--paper-dim)] hover:text-[var(--ink)]'
                          }`}
                        >
                          {item.label}
                          {canEdit && !hasDetails(item.slug) && (
                            <span className="text-[10px] font-mono opacity-70">empty</span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        {/* Detail panel */}
        <main>
          {loading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-72 rounded-xl bg-[var(--paper-dim)]" />
              <div className="h-8 w-1/2 rounded bg-[var(--paper-dim)]" />
              <div className="h-4 w-full rounded bg-[var(--paper-dim)]" />
              <div className="h-4 w-2/3 rounded bg-[var(--paper-dim)]" />
            </div>
          ) : !selectedItem ? (
            <p className="text-[var(--ink-soft)]">No services yet. Use "+ Add service" to create one.</p>
          ) : (
            <article key={selectedSlug} className="border-l-2 pl-6 md:pl-8" style={{ borderColor: accent }}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-[11px] tracking-widest text-[var(--ink-soft)] mb-2">
                    {selectedGroup?.name.toUpperCase()}
                  </p>
                  <h2 className="font-display text-3xl font-medium leading-tight">{selectedLabel}</h2>
                </div>

                {canEdit && (
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={openEditService}
                      className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-medium hover:bg-[var(--paper-dim)] transition-colors"
                    >
                      Edit service
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteService}
                      className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors"
                    >
                      Delete service
                    </button>
                    <button
                      onClick={openAddModal}
                      className="rounded-lg bg-[var(--moss)] px-4 py-2 text-sm font-medium text-[var(--paper)] hover:bg-[var(--moss-dark)] transition-colors"
                    >
                      + Add to {selectedLabel}
                    </button>
                  </div>
                )}
              </div>

              {entries.length === 0 ? (
                <div className="mt-8 rounded-xl border border-dashed border-[var(--line)] bg-[var(--paper-dim)] p-8">
                  <p className="font-display text-lg font-medium mb-1">Details for this service are coming soon</p>
                  <p className="text-sm text-[var(--ink-soft)] max-w-md">
                    Contact us and we will explain how {selectedLabel.toLowerCase()} can fit your project.
                  </p>
                </div>
              ) : (
                entries.map((entry, index) => {
                  const bullets = entry.description.split('\n').filter(Boolean);
                  return (
                    <section
                      key={entry.id}
                      className={index === 0 ? 'mt-6' : 'mt-10 pt-10 border-t border-[var(--line)]'}
                    >
                      {canEdit && (
                        <div className="flex justify-end gap-2 mb-4">
                          <button
                            type="button"
                            onClick={() => openEditModal(entry)}
                            className="rounded-lg border border-[var(--line)] px-3 py-1.5 text-sm font-medium hover:bg-[var(--paper-dim)] transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(entry)}
                            className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      )}

                      {parseTitle(entry.title).title && (
                        <h3 className="font-display text-xl font-medium mb-4">{parseTitle(entry.title).title}</h3>
                      )}

                      {entry.image && (
                        <img
                          src={`${API_URL}/${entry.image}`}
                          alt={parseTitle(entry.title).title || selectedLabel}
                          className="w-full h-64 md:h-80 object-cover rounded-xl border border-[var(--line)]"
                        />
                      )}

                      <ul className={`space-y-2.5 max-w-2xl ${entry.image ? 'mt-6' : ''}`}>
                        {bullets.map((line, i) => (
                          <li key={i} className="flex items-start gap-3 text-[var(--ink-soft)] leading-relaxed">
                            <span
                              className="mt-2.5 w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: accent }}
                            />
                            {line}
                          </li>
                        ))}
                      </ul>

                      {entry.link && (
                        <a
                          href={entry.link}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-6 inline-block rounded-lg bg-[var(--moss)] px-5 py-2.5 text-sm font-medium text-[var(--paper)] hover:bg-[var(--moss-dark)] transition-colors"
                        >
                          Read more
                        </a>
                      )}
                    </section>
                  );
                })
              )}
            </article>
          )}
        </main>
      </div>

      {/* Add / Edit modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--ink)]/60 px-4"
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--paper)] shadow-xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--line)]">
              <h3 className="font-display text-xl font-medium">
                {editingItem ? 'Edit entry in' : 'Add to'} {selectedLabel}
              </h3>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close"
                className="w-8 h-8 rounded-lg text-[var(--ink-soft)] hover:bg-[var(--paper-dim)]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="px-6 py-5 space-y-4">
                {/* The service is fixed (the page you are on); the title is typed by the user */}
                <div className="flex items-center gap-2 rounded-lg bg-[var(--paper-dim)] px-4 py-2.5 text-sm">
                  <span className="font-mono text-[11px] tracking-widest text-[var(--ink-soft)]">SERVICE</span>
                  <span className="font-medium">{selectedLabel}</span>
                </div>

                <div className="flex flex-col items-center gap-2">
                  <div
                    className="w-40 h-28 rounded-xl border-2 border-dashed border-[var(--line)] flex items-center justify-center overflow-hidden cursor-pointer hover:border-[var(--moss)] transition-colors"
                    onClick={() => document.getElementById('service-image-upload')?.click()}
                  >
                    {preview ? (
                      <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs text-[var(--ink-soft)]">Click to upload photo</span>
                    )}
                  </div>
                  <input id="service-image-upload" type="file" accept="image/*" className="hidden" onChange={handleImage} />
                </div>

                <Field label="Title">
                  <input type="text" name="title" value={form.title} onChange={handleChange} required className={inputCls} />
                </Field>

                <Field label="Description points" hint="One per line">
                  <textarea name="description" value={form.description} onChange={handleChange} required rows={5} className={inputCls} />
                </Field>

                <Field label="Link" hint="Optional">
                  <input type="text" name="link" value={form.link} onChange={handleChange} className={inputCls} />
                </Field>

                {error && <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}
              </div>

              <div className="flex gap-3 px-6 py-4 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 rounded-lg border border-[var(--line)] py-2.5 text-sm font-medium hover:bg-[var(--paper-dim)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-lg bg-[var(--moss)] py-2.5 text-sm font-medium text-[var(--paper)] hover:bg-[var(--moss-dark)] transition-colors disabled:opacity-60"
                >
                  {submitting ? 'Saving…' : editingItem ? 'Save changes' : 'Add'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* Add service modal */}
      {showServiceModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--ink)]/60 px-4"
          onClick={() => setShowServiceModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAddService}
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[var(--paper)] shadow-xl"
          >
            <div className="px-6 py-4 border-b border-[var(--line)]">
              <h3 className="font-display text-xl font-medium">Add service</h3>
            </div>
            <div className="px-6 py-5 space-y-4">
              <Field label="Division">
                <select
                  value={newService.code}
                  onChange={e => setNewService(p => ({ ...p, code: e.target.value }))}
                  className={inputCls}
                >
                  {DIVISIONS.map(d => (
                    <option key={d.code} value={d.code}>{d.code}: {d.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Service name">
                <input
                  type="text"
                  value={newService.label}
                  onChange={e => setNewService(p => ({ ...p, label: e.target.value }))}
                  required
                  className={inputCls}
                />
              </Field>
              {error && <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}
            </div>
            <div className="flex gap-3 px-6 py-4 border-t border-[var(--line)]">
              <button
                type="button"
                onClick={() => setShowServiceModal(false)}
                className="flex-1 rounded-lg border border-[var(--line)] py-2.5 text-sm font-medium hover:bg-[var(--paper-dim)] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-lg bg-[var(--moss)] py-2.5 text-sm font-medium text-[var(--paper)] hover:bg-[var(--moss-dark)] transition-colors disabled:opacity-60"
              >
                {submitting ? 'Saving…' : 'Add service'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit service name modal */}
      {showEditService && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--ink)]/60 px-4"
          onClick={() => setShowEditService(false)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleEditService}
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[var(--paper)] shadow-xl"
          >
            <div className="px-6 py-4 border-b border-[var(--line)]">
              <h3 className="font-display text-xl font-medium">Edit service</h3>
            </div>
            <div className="px-6 py-5 space-y-4">
              <Field label="Service name">
                <input
                  type="text"
                  value={editLabel}
                  onChange={e => setEditLabel(e.target.value)}
                  required
                  className={inputCls}
                />
              </Field>
              {error && <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}
            </div>
            <div className="flex gap-3 px-6 py-4 border-t border-[var(--line)]">
              <button
                type="button"
                onClick={() => setShowEditService(false)}
                className="flex-1 rounded-lg border border-[var(--line)] py-2.5 text-sm font-medium hover:bg-[var(--paper-dim)] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-lg bg-[var(--moss)] py-2.5 text-sm font-medium text-[var(--paper)] hover:bg-[var(--moss-dark)] transition-colors disabled:opacity-60"
              >
                {submitting ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};

const inputCls =
  'w-full rounded-lg border border-[var(--line)] bg-white/60 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--moss)]/40';

const Field = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <div>
    <label className="block mb-1.5 text-sm font-medium">
      {label} {hint && <span className="font-normal text-[var(--ink-soft)]">({hint})</span>}
    </label>
    {children}
  </div>
);

export default ServicesPage;