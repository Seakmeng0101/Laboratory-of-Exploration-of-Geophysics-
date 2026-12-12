import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAllServices } from '../api/service.api';
import { Service } from '../types';
import { DIVISIONS, slugify } from './divisions';

export const SEP = ' | ';
export const NAV = '__service__';     // __service__ | Division A | Ground magnetics
export const RENAME = '__rename__';   // __rename__ | <service slug> | New name
export const HIDE = '__hide__';       // __hide__ | <service slug>

export interface NavItem {
  slug: string;
  label: string;               // shown on screen (can be renamed)
  name: string;                // original name
  customId?: Service['id'];    // set only for services added from the web
  renameId?: Service['id'];    // marker entry holding the new name
}

export interface NavGroup {
  code: string;
  name: string;
  accent: string;
  revenue: number;
  items: NavItem[];
}

export const normalize = (s: any): Service => ({ ...s, id: s.id ?? s._id });

export const parseMarker = (raw: string) => {
  const [tag, ...rest] = raw.split(SEP);
  return { tag, rest };
};

export function useDivisions() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    getAllServices()
      .then((res: any) => setServices((res.data.services as any[]).map(normalize)))
      .catch((err: any) => console.log('error:', err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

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
      revenue: d.revenue,
      items: [
        ...d.services.filter(sv => !markers.hidden.has(slugify(sv))).map(sv => toItem(sv)),
        ...markers.custom.filter(c => c.code === d.code).map(c => toItem(c.label, c.id)),
      ],
    }));
  }, [markers]);

  return { services, groups, loading, refresh };
}