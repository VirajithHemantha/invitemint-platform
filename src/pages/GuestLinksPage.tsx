import { useEffect, useMemo, useState } from 'react';
import { CheckCircle, Copy, Heart, MessageCircle, Pencil, RotateCcw, Sparkles } from 'lucide-react';
import { fetchInvitation } from '../lib/api';
import { dateFormats } from '../lib/date';
import { deepMerge } from '../lib/merge';
import { applyTheme } from '../lib/theme';
import { getTemplate, TEMPLATES } from '../templates';
import type { InvitationConfig } from '../lib/types';

const PREFIXES = ['', 'Mr.', 'Mrs.', 'Mr. & Mrs.', 'Ms.', 'Miss', 'Dr.', 'Prof.', 'Rev.', 'Family'];

export function guestLink(slug: string, prefix: string, name: string) {
  const params = new URLSearchParams();
  if (prefix) params.set('prefix', prefix);
  params.set('name', name.trim());
  return `${window.location.origin}/${slug}?${params}`;
}

const DEFAULT_MESSAGE =
  'Dear {displayName} ❤️\n\n' +
  'With joyful hearts, we warmly invite you to celebrate one of the most special days of our lives as we begin our journey together.\n\n' +
  'Please view our wedding invitation and all the event details through the link below 🌐:\n\n' +
  '{generatedLink}\n\n' +
  'Your presence would truly mean the world to us, and we would be honored to celebrate this beautiful moment together.\n\n' +
  'With love,\n' +
  '❤️ {groomName} & {brideName}';

function useInvitationConfig(slug: string) {
  const [config, setConfig] = useState<InvitationConfig | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetchInvitation(slug)
      .then((saved) => {
        if (cancelled) return;
        const t = getTemplate(saved.template) ?? TEMPLATES[0];
        setConfig(deepMerge(t.defaults, saved));
      })
      .catch(() => { /* message still works without the couple's details */ });
    return () => { cancelled = true; };
  }, [slug]);
  return config;
}

/**
 * Prefix + guest name -> personal link + ready-to-send message.
 * Used by couples at /<slug>/links and inside the admin "Invitation is live" box.
 */
export function GuestLinkGenerator({ slug, compact = false }: { slug: string; compact?: boolean }) {
  const config = useInvitationConfig(slug);
  const storageKey = `invitemint-msg-v2-${slug}`;
  const [prefix, setPrefix] = useState('Mr. & Mrs.');
  const [guestName, setGuestName] = useState('');
  const [template, setTemplate] = useState(() => {
    try { return localStorage.getItem(storageKey) || DEFAULT_MESSAGE; } catch { return DEFAULT_MESSAGE; }
  });
  const [editing, setEditing] = useState(false);
  const [result, setResult] = useState<{ link: string; message: string } | null>(null);
  const [copied, setCopied] = useState<'link' | 'message' | null>(null);

  const details = useMemo(() => {
    if (!config) return { couple: '', date: '', venue: '', groom: '', bride: '' };
    const [a, b] = config.namesOrder === 'groom-first' ? [config.groom.name, config.bride.name] : [config.bride.name, config.groom.name];
    const d = dateFormats(config.dateTime);
    return {
      couple: `${a} & ${b}`,
      date: `${d.raw.weekday}, ${d.monthDayYear} at ${d.time}`,
      venue: [config.venue.name, config.venue.city].filter(Boolean).join(', '),
      groom: config.groom.name,
      bride: config.bride.name,
    };
  }, [config]);

  const saveTemplate = (value: string) => {
    setTemplate(value);
    try { localStorage.setItem(storageKey, value); } catch { /* private mode */ }
  };

  const generate = () => {
    if (!guestName.trim()) return;
    const link = guestLink(slug, prefix, guestName);
    const guest = `${prefix} ${guestName.trim()}`.trim();
    const message = template
      .replaceAll('{displayName}', guest)
      .replaceAll('{generatedLink}', link)
      .replaceAll('{groomName}', details.groom)
      .replaceAll('{brideName}', details.bride)
      .replaceAll('{guest}', guest)
      .replaceAll('{couple}', details.couple)
      .replaceAll('{date}', details.date)
      .replaceAll('{venue}', details.venue)
      .replaceAll('{link}', link)
      // drop lines that stayed empty because a detail was missing
      .split('\n').filter((line) => !/^\s*(📅|📍)\s*$/.test(line)).join('\n');
    const hasLink = template.includes('{link}') || template.includes('{generatedLink}');
    setResult({ link, message: hasLink ? message : `${message}\n\n${link}` });
    setCopied(null);
  };

  const copy = async (what: 'link' | 'message') => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(what === 'link' ? result.link : result.message);
      setCopied(what);
      setTimeout(() => setCopied(null), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const next = () => {
    setGuestName('');
    setResult(null);
  };

  const input = 'w-full px-4 py-3 rounded-xl border border-stone-300 focus:ring-2 focus:ring-[var(--color-brand-beige-deep)]/30 focus:border-[var(--color-brand-beige-deep)] outline-none bg-white text-stone-800';

  return (
    <div className={compact ? 'space-y-3' : 'space-y-5'}>
      {/* Guest */}
      <div className="grid grid-cols-[minmax(110px,140px)_1fr] gap-3">
        <select value={prefix} onChange={(e) => { setPrefix(e.target.value); setResult(null); }} className={input} aria-label="Prefix">
          {PREFIXES.map((p) => <option key={p} value={p}>{p || '(none)'}</option>)}
        </select>
        <input
          value={guestName}
          onChange={(e) => { setGuestName(e.target.value); setResult(null); }}
          onKeyDown={(e) => e.key === 'Enter' && generate()}
          placeholder="Guest name e.g. Perera"
          className={input}
          aria-label="Guest name"
        />
      </div>

      {/* Message template */}
      {editing ? (
        <div className="space-y-2">
          <textarea value={template} onChange={(e) => saveTemplate(e.target.value)} rows={10} className={`${input} text-sm leading-relaxed`} />
          <p className="text-[11px] text-stone-500">
            Filled in automatically: <b>{'{displayName}'}</b> <b>{'{generatedLink}'}</b> <b>{'{groomName}'}</b> <b>{'{brideName}'}</b> <b>{'{date}'}</b> <b>{'{venue}'}</b>
          </p>
          <div className="flex gap-3">
            <button type="button" onClick={() => setEditing(false)} className="text-sm font-medium text-stone-800 underline">Done</button>
            <button type="button" onClick={() => saveTemplate(DEFAULT_MESSAGE)} className="inline-flex items-center gap-1 text-sm text-stone-500"><RotateCcw className="w-3.5 h-3.5" /> Reset</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-stone-800">
          <Pencil className="w-3.5 h-3.5" /> Edit message
        </button>
      )}

      <button
        onClick={generate}
        disabled={!guestName.trim()}
        className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-white text-sm tracking-[0.15em] uppercase shadow-lg disabled:opacity-50 bg-[var(--color-brand-beige-deep)] hover:brightness-110 transition"
      >
        <Sparkles className="w-4 h-4" /> Create Invitation
      </button>

      {/* Result */}
      {result && (
        <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-3">
          <pre className="whitespace-pre-wrap font-sans text-sm text-stone-700 leading-relaxed bg-white rounded-xl border border-stone-200 p-4 max-h-72 overflow-y-auto">{result.message}</pre>
          <div className="grid grid-cols-2 gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(result.message)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="col-span-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-[#25D366] text-white font-medium text-sm hover:brightness-95"
            >
              <MessageCircle className="w-5 h-5" /> Send on WhatsApp
            </a>
            <button onClick={() => copy('message')} className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full border border-stone-300 bg-white text-sm text-stone-700 hover:bg-stone-100">
              {copied === 'message' ? <CheckCircle className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />} Copy message
            </button>
            <button onClick={() => copy('link')} className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full border border-stone-300 bg-white text-sm text-stone-700 hover:bg-stone-100">
              {copied === 'link' ? <CheckCircle className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />} Copy link only
            </button>
          </div>
          <button onClick={next} className="w-full text-sm text-stone-500 hover:text-stone-800 pt-1">+ Next guest</button>
        </div>
      )}
    </div>
  );
}

/** The page couples use: wedvibes.vercel.app/<slug>/links */
export function GuestLinksPage({ slug }: { slug: string }) {
  const config = useInvitationConfig(slug);

  useEffect(() => {
    if (!config) return;
    applyTheme(config);
    document.title = `${config.bride.name} & ${config.groom.name} – Invite Guests`;
  }, [config]);

  const [a, b] = config
    ? (config.namesOrder === 'groom-first' ? [config.groom.name, config.bride.name] : [config.bride.name, config.groom.name])
    : ['', ''];

  return (
    <div className="min-h-screen py-10 px-4 flex items-start sm:items-center justify-center font-sans bg-[var(--color-brand-ivory)]">
      <div className="w-full max-w-md bg-white rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.08)] overflow-hidden">
        {config?.photos.hero && (
          <div className="h-36 relative">
            <img src={config.photos.hero} alt="" className="w-full h-full object-cover" style={{ objectPosition: 'center 20%' }} />
            <div className="absolute inset-0 bg-gradient-to-t from-white via-white/30 to-transparent" />
          </div>
        )}
        <div className="px-6 sm:px-8 pb-8 pt-4">
          <div className="text-center mb-7">
            <Heart className="w-5 h-5 mx-auto mb-3 text-[var(--color-brand-beige-deep)]" />
            {config && (
              <h1 className="text-4xl text-[var(--color-brand-mocha)] mb-1" style={{ fontFamily: 'var(--font-display)' }}>{a} & {b}</h1>
            )}
            <p className="text-[11px] uppercase tracking-[0.3em] text-stone-500">Invite your guests</p>
            <p className="text-sm text-stone-500 mt-3">Choose a title, type the guest's name and send them their own personal invitation.</p>
          </div>
          <GuestLinkGenerator slug={slug} />
        </div>
      </div>
    </div>
  );
}
