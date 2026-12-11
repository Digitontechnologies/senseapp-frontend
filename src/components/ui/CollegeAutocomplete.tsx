import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Building2, Check, GraduationCap, Loader2 } from 'lucide-react';
import { api } from '../../api/client';

export interface CollegeEntry {
  name: string;
  city: string;
  state: string;
  type?: string;
  degrees?: string[];
  aliases?: string[];
  aisheCode?: string;
}

export function getDegreesForCollege(college?: CollegeEntry | null): string[] {
  if (college?.degrees && college.degrees.length > 0) {
    return [...college.degrees, 'Others'];
  }

  if (college?.type === 'Engineering') {
    const isNationalTech = /\b(IIT|NIT|IIIT|BITS)\b/i.test(college.name);
    if (isNationalTech) {
      return ['B.Tech', 'M.Tech', 'Dual Degree (B.Tech + M.Tech)', 'M.Sc', 'MCA', 'MBA', 'Ph.D', 'Others'];
    }
    return ['B.E.', 'B.Tech', 'M.E.', 'M.Tech', 'MCA', 'MBA', 'Others'];
  }

  if (college?.type === 'Arts & Science') {
    return ['B.Sc', 'BCA', 'B.Com', 'BBA', 'B.A', 'M.Sc', 'MCA', 'M.Com', 'M.A', 'Others'];
  }

  if (college?.type === 'Polytechnic') {
    return ['Diploma', 'B.E.', 'B.Tech', 'Others'];
  }

  if (college?.type === 'Management') {
    return ['BBA', 'MBA', 'B.Com', 'M.Com', 'Others'];
  }

  if (college?.type === 'Education') {
    return ['B.Ed', 'M.Ed', 'B.Sc', 'B.A', 'Others'];
  }

  if (college?.type === 'Medical & Health') {
    return ['B.Pharm', 'M.Pharm', 'B.Sc', 'M.Sc', 'MBBS', 'BDS', 'Others'];
  }

  return [
    'B.E.',
    'B.Tech',
    'B.Sc',
    'BCA',
    'B.Com',
    'BBA',
    'B.A',
    'M.E.',
    'M.Tech',
    'M.Sc',
    'MCA',
    'MBA',
    'M.Com',
    'Others',
  ];
}

export function getDepartmentsForDegree(degree: string): string[] {
  const d = degree.trim().toLowerCase();
  if (!d) return [];

  if (
    d === 'b.e.' ||
    d === 'b.tech' ||
    d === 'm.e.' ||
    d === 'm.tech' ||
    d === 'diploma' ||
    d.includes('dual degree')
  ) {
    return [
      'CSE',
      'IT',
      'AI & DS',
      'AI & ML',
      'ECE',
      'EEE',
      'Mechanical',
      'Civil',
      'Cyber Security',
      'Data Science',
      'Mechatronics',
      'Aerospace',
      'Biotechnology',
      'Chemical',
      'Others',
    ];
  }

  if (d === 'b.sc' || d === 'm.sc') {
    return [
      'Computer Science',
      'Information Technology',
      'Data Science',
      'AI & ML',
      'Cyber Security',
      'Mathematics',
      'Physics',
      'Chemistry',
      'Biotechnology',
      'Microbiology',
      'Visual Communication',
      'Statistics',
      'Electronics',
      'Others',
    ];
  }

  if (d === 'bca' || d === 'mca') {
    return [
      'Computer Applications',
      'Software Engineering',
      'Cloud & Cyber Security',
      'Data Science',
      'AI & ML',
      'Others',
    ];
  }

  if (d === 'b.com' || d === 'm.com') {
    return [
      'General',
      'Accounting & Finance',
      'Computer Applications (CA)',
      'Corporate Secretaryship',
      'Banking & Insurance',
      'Professional Accounting',
      'International Business',
      'Others',
    ];
  }

  if (d === 'bba' || d === 'mba') {
    return [
      'General Management',
      'Finance',
      'Human Resources (HR)',
      'Marketing',
      'Business Analytics',
      'Information Systems',
      'Operations',
      'International Business',
      'Others',
    ];
  }

  if (d === 'b.a' || d === 'm.a') {
    return [
      'English Literature',
      'Economics',
      'History',
      'Political Science',
      'Psychology',
      'Sociology',
      'Tamil Literature',
      'Journalism & Mass Comm',
      'Others',
    ];
  }

  return [
    'Computer Science & Engineering',
    'Information Technology',
    'AI & Data Science',
    'Electronics & Communication',
    'Commerce & Finance',
    'Management',
    'Science & Humanities',
    'Others',
  ];
}

const FALLBACK_COLLEGES: CollegeEntry[] = [
  { name: 'IIT Madras - Indian Institute of Technology Madras', city: 'Chennai', state: 'Tamil Nadu', type: 'Engineering', aliases: ['IITM'] },
  { name: 'NIT Trichy - National Institute of Technology Tiruchirappalli', city: 'Tiruchirappalli', state: 'Tamil Nadu', type: 'Engineering', aliases: ['NITT'] },
  { name: 'PSG College of Technology', city: 'Coimbatore', state: 'Tamil Nadu', type: 'Engineering', aliases: ['PSG'] },
  { name: 'SRM Institute of Science and Technology, Kattankulathur', city: 'Chennai', state: 'Tamil Nadu', type: 'University', aliases: ['SRM'] },
  { name: 'VIT Vellore - Vellore Institute of Technology', city: 'Vellore', state: 'Tamil Nadu', type: 'University', aliases: ['VIT'] },
  { name: 'Loyola College', city: 'Chennai', state: 'Tamil Nadu', type: 'Arts & Science' },
  { name: 'Christ University', city: 'Bengaluru', state: 'Karnataka', type: 'Arts & Science' },
  { name: 'RV College of Engineering (RVCE)', city: 'Bengaluru', state: 'Karnataka', type: 'Engineering', aliases: ['RVCE'] },
];

let cachedLocalColleges: CollegeEntry[] | null = null;
let pendingLocalFetch: Promise<CollegeEntry[]> | null = null;

function loadLocalColleges(): Promise<CollegeEntry[]> {
  if (cachedLocalColleges) return Promise.resolve(cachedLocalColleges);
  if (!pendingLocalFetch) {
    pendingLocalFetch = fetch('/data/indian-colleges.json')
      .then((res) => (res.ok ? res.json() : FALLBACK_COLLEGES))
      .then((data: CollegeEntry[]) => {
        cachedLocalColleges = Array.isArray(data) && data.length > 0 ? data : FALLBACK_COLLEGES;
        return cachedLocalColleges;
      })
      .catch(() => FALLBACK_COLLEGES);
  }
  return pendingLocalFetch;
}

export async function resolveCollegeByName(name: string): Promise<CollegeEntry | null> {
  const q = name.trim().toLowerCase();
  if (!q) return null;
  const local = await loadLocalColleges();
  const exact = local.find((c) => c.name.toLowerCase() === q);
  if (exact) return exact;
  const partial = local.find((c) => c.name.toLowerCase().includes(q));
  if (partial) return partial;
  try {
    const res = await api.get('/public/colleges', { params: { q: name.trim(), limit: 5 } });
    const list = (res.data?.colleges || []) as CollegeEntry[];
    return list.find((c) => c.name.toLowerCase() === q) || list[0] || null;
  } catch {
    return null;
  }
}

interface CollegeAutocompleteProps {
  value: string;
  onChange: (val: string) => void;
  onSelectCollege?: (college: CollegeEntry | null) => void;
  onBlur?: () => void;
  placeholder?: string;
  variant?: 'dark' | 'light';
}

function highlightMatch(text: string, query: string) {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <span className="text-[#C6F432] font-semibold">{text.slice(idx, idx + q.length)}</span>
      {text.slice(idx + q.length)}
    </>
  );
}

export function CollegeAutocomplete({
  value,
  onChange,
  onSelectCollege,
  onBlur,
  placeholder = 'Your College / University',
  variant = 'dark',
}: CollegeAutocompleteProps) {
  const isLight = variant === 'light';
  const [localColleges, setLocalColleges] = useState<CollegeEntry[]>(cachedLocalColleges || FALLBACK_COLLEGES);
  const [remoteColleges, setRemoteColleges] = useState<CollegeEntry[]>([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    loadLocalColleges().then((data) => {
      if (active) setLocalColleges(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const query = value.trim();
  const shouldSuggest = query.length >= 2;

  // Debounced live search across 70,000+ AISHE Indian colleges via backend
  useEffect(() => {
    if (!shouldSuggest) {
      setRemoteColleges([]);
      setSearchingRemote(false);
      return;
    }

    let cancelled = false;
    setSearchingRemote(true);

    const timer = setTimeout(() => {
      api
        .get('/public/colleges', { params: { q: query, limit: 20 } })
        .then((res) => {
          if (!cancelled) {
            setRemoteColleges(Array.isArray(res.data?.colleges) ? res.data.colleges : []);
          }
        })
        .catch(() => {
          if (!cancelled) setRemoteColleges([]);
        })
        .finally(() => {
          if (!cancelled) setSearchingRemote(false);
        });
    }, 140);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, shouldSuggest]);

  const localSuggestions = useMemo(() => {
    if (!shouldSuggest) return [];
    const q = query.toLowerCase();

    const scored: { entry: CollegeEntry; score: number }[] = [];
    for (const entry of localColleges) {
      const nameLower = entry.name.toLowerCase();
      const cityLower = entry.city.toLowerCase();
      const stateLower = entry.state.toLowerCase();
      const aliasMatch = entry.aliases?.some((a) => a.toLowerCase().includes(q));
      const aliasExact = entry.aliases?.some((a) => a.toLowerCase().startsWith(q));

      if (nameLower.startsWith(q) || aliasExact) {
        scored.push({ entry, score: 3 });
      } else if (nameLower.includes(q) || aliasMatch) {
        scored.push({ entry, score: 2 });
      } else if (cityLower.includes(q) || stateLower.includes(q)) {
        scored.push({ entry, score: 1 });
      }
    }

    return scored
      .sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name))
      .slice(0, 8)
      .map((s) => s.entry);
  }, [localColleges, query, shouldSuggest]);

  const suggestions = useMemo(() => {
    if (!shouldSuggest) return [];
    const seen = new Set<string>();
    const merged: CollegeEntry[] = [];

    for (const item of [...localSuggestions, ...remoteColleges]) {
      const key = `${item.name.toLowerCase()}|${item.city.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
      if (merged.length >= 20) break;
    }

    return merged;
  }, [localSuggestions, remoteColleges, shouldSuggest]);

  const updateCoords = () => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setCoords({
      top: rect.bottom + 6,
      left: rect.left,
      width: rect.width,
    });
  };

  useEffect(() => {
    if (!open) return;
    updateCoords();
    const handleScrollOrResize = () => updateCoords();
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open, query, suggestions.length]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectCollege = (entry: CollegeEntry) => {
    onChange(entry.name);
    onSelectCollege?.(entry);
    setOpen(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter' && open) {
      const chosen = suggestions[highlightedIndex];
      if (chosen) {
        e.preventDefault();
        selectCollege(chosen);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const showDropdown = open && shouldSuggest && suggestions.length > 0;

  return (
    <div ref={containerRef} className="relative">
      <Building2 className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => {
          const nextVal = e.target.value;
          onChange(nextVal);
          const matched =
            [...localColleges, ...remoteColleges].find(
              (c) => c.name.toLowerCase() === nextVal.trim().toLowerCase()
            ) || null;
          onSelectCollege?.(matched);
          setOpen(true);
        }}
        onFocus={() => {
          if (shouldSuggest) setOpen(true);
        }}
        onBlur={onBlur}
        onKeyDown={handleKeyDown}
        autoComplete="off"
        placeholder={placeholder}
        className={
          isLight
            ? 'w-full rounded-lg border border-slate-300 bg-white text-slate-900 placeholder-slate-400 pl-10 pr-9 py-2 text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all'
            : 'w-full rounded-xl border border-white/[0.1] bg-[#0F1318]/85 text-white placeholder-slate-500 pl-10 pr-9 py-2.5 text-sm focus:outline-none focus:border-[#C6F432]/60 focus:ring-2 focus:ring-[#C6F432]/15 transition-all'
        }
      />

      {searchingRemote && (
        <Loader2
          className={`w-3.5 h-3.5 animate-spin absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${
            isLight ? 'text-blue-600' : 'text-[#C6F432]'
          }`}
        />
      )}

      {showDropdown &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              zIndex: 9999,
            }}
            className={`rounded-xl border backdrop-blur-2xl overflow-hidden ${
              isLight
                ? 'border-slate-200 bg-white/98 shadow-[0_14px_34px_rgba(15,23,42,0.14)]'
                : 'border-white/[0.12] bg-[#161B22]/98 shadow-[0_18px_48px_rgba(0,0,0,0.7)]'
            }`}
          >
            <div
              className={`px-3 py-1.5 border-b flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider ${
                isLight ? 'border-slate-100 text-slate-500' : 'border-white/[0.06] text-slate-400'
              }`}
            >
              <span>All-India College Suggestions</span>
              <span className={isLight ? 'text-blue-600' : 'text-[#C6F432]'}>{suggestions.length} found</span>
            </div>
            <div className="max-h-60 overflow-y-auto py-1">
              {suggestions.map((item, idx) => {
                const isActive = idx === highlightedIndex;
                const isSelected = value.trim().toLowerCase() === item.name.toLowerCase();
                return (
                  <button
                    key={`${item.aisheCode || item.name}-${item.city}`}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      selectCollege(item);
                    }}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`w-full text-left px-3 py-2 flex items-start gap-2.5 text-xs transition-colors cursor-pointer ${
                      isLight
                        ? isActive
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                        : isActive
                        ? 'bg-[#C6F432]/12 text-white'
                        : 'text-slate-300 hover:bg-white/[0.05]'
                    }`}
                  >
                    <GraduationCap
                      className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                        isActive || isSelected
                          ? isLight
                            ? 'text-[#C6F432]'
                            : 'text-[#C6F432]'
                          : 'text-slate-500'
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="truncate leading-snug">{highlightMatch(item.name, query)}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-slate-500">
                          {item.city}, {item.state}
                        </span>
                        {item.type && (
                          <span
                            className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                              isLight ? 'bg-slate-100 text-slate-600' : 'bg-white/[0.06] text-slate-400'
                            }`}
                          >
                            {item.type}
                          </span>
                        )}
                      </div>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#C6F432] shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
