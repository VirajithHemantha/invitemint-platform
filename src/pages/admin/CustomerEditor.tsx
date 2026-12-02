import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Eye, Loader2, Monitor, Plus, RefreshCw, Save, Smartphone, Trash2 } from 'lucide-react';
import { adminGet, adminSave } from '../../lib/api';
import { deepMerge } from '../../lib/merge';
import { COLOR_PRESETS, DISPLAY_FONTS, SERIF_FONTS } from '../../lib/theme';
import { TIMELINE_ICON_LABELS } from '../../lib/icons';
import type { InvitationConfig, TimelineIcon } from '../../lib/types';
import { getTemplate, TEMPLATES } from '../../templates';
import type { PreviewMessage } from '../PreviewPage';
import { ColorInput, Field, ImageField, Section, TextArea, TextInput, Toggle, inputCls, setIn } from './fields';
import { SavedDialog } from './SavedDialog';

const MUSIC_TRACKS = [{ label: 'Wedding (soft piano)', url: '/music/wedding-1.mp3' }];

const SECTION_LABELS: [keyof InvitationConfig['sections'], string][] = [
  ['envelope', 'Envelope opening animation'],
  ['petals', 'Falling petals'],
  ['music', 'Background music'],
  ['couple', 'Couple section'],
  ['ceremony', 'Ceremony details'],
  ['location', 'Venue & map'],
  ['timeline', 'Wedding timeline'],
  ['countdown', 'Countdown'],
  ['rsvp', 'RSVP form'],
  ['wishes', 'Wishes form'],
  ['wishesList', 'Show wishes on the page'],
];

const TEXT_LABELS: [keyof InvitationConfig['texts'], string, number?][] = [
  ['envelopeEyebrow', 'Envelope – small top line'],
  ['envelopeLine', 'Envelope – invitation line'],
  ['heroTagline', 'Top – small heading'],
  ['heroInvite', 'Top – invitation sentence', 2],
  ['coupleEyebrow', 'Couple – small heading'],
  ['ceremonyEyebrow', 'Ceremony – small heading'],
  ['ceremonyHeading', 'Ceremony – heading'],
  ['ceremonyHeadingAccent', 'Ceremony – heading (coloured part)'],
  ['ceremonyIntro', 'Ceremony – paragraph', 3],
  ['venueQuote', 'Venue – quote', 2],
  ['countdownLabel', 'Countdown – heading'],
  ['rsvpIntro', 'RSVP – paragraph', 3],
  ['rsvpThanks', 'RSVP – thank you message', 2],
  ['wishesIntro', 'Wishes – paragraph', 2],
];

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

export function CustomerEditor({ slug, onBack }: { slug: string | null; onBack: () => void }) {
  const isNew = slug === null;
  const [config, setConfig] = useState<InvitationConfig>(() => ({ ...structuredClone(TEMPLATES[0].defaults), slug: '' }));
  const [customerEmail, setCustomerEmail] = useState('');
  const [sheetUrl, setSheetUrl] = useState('');
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState<{ slug: string; sheetUrl: string; warning?: string } | null>(null);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [dirty, setDirty] = useState(false);
  const [device, setDevice] = useState<'phone' | 'desktop'>('phone');
  const [skipEnvelope, setSkipEnvelope] = useState(true);
  const [showPreviewMobile, setShowPreviewMobile] = useState(false);
  const originalSlug = useRef(slug ?? '');
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const previewReady = useRef(false);

  const template = getTemplate(config.template) ?? TEMPLATES[0];
  const defaults = template.defaults;

  // Load an existing customer
  useEffect(() => {
    if (isNew) return;
    adminGet(slug)
      .then(({ config: saved, private: priv }) => {
        const t = getTemplate(saved.template) ?? TEMPLATES[0];
        setConfig(deepMerge(t.defaults, saved));
        setCustomerEmail(priv.customerEmail);
        setSheetUrl(priv.sheetUrl ?? '');
      })
      .catch((err: Error) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [isNew, slug]);

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const update = (path: string, value: unknown) => {
    setConfig((c) => {
      let next = setIn(c, path, value);
      // New customer: build the link name from the couple's names until it's edited by hand
      if (isNew && !slugTouched && (path === 'bride.name' || path === 'groom.name')) {
        const [a, b] = next.namesOrder === 'groom-first' ? [next.groom.name, next.bride.name] : [next.bride.name, next.groom.name];
        next = { ...next, slug: slugify([a, b].filter(Boolean).join(' ')) };
      }
      return next;
    });
    setDirty(true);
  };

  const changeTemplate = (id: string) => {
    const t = getTemplate(id);
    if (!t) return;
    // Keep the couple's details, take the new design's colours/texts/photos
    setConfig((c) => ({
      ...structuredClone(t.defaults),
      slug: c.slug, status: c.status, namesOrder: c.namesOrder, groom: c.groom, bride: c.bride,
      dateTime: c.dateTime, venue: c.venue, reception: c.reception, timeline: c.timeline, rsvp: c.rsvp, template: id,
    }));
    setDirty(true);
  };

  // Live preview
  const sendPreview = useMemo(() => (replay = false) => {
    const msg: PreviewMessage = { type: 'invitemint-preview', config: { ...config, slug: config.slug || 'preview' }, skipEnvelope, replay };
    iframeRef.current?.contentWindow?.postMessage(msg, window.location.origin);
  }, [config, skipEnvelope]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === 'invitemint-preview-ready') {
        previewReady.current = true;
        sendPreview();
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [sendPreview]);

  useEffect(() => {
    if (!previewReady.current) return;
    const t = setTimeout(() => sendPreview(), 250);
    return () => clearTimeout(t);
  }, [sendPreview]);

  const save = async () => {
    setSaveError('');
    if (!config.slug) return setSaveError('Please enter a link name');
    if (!config.bride.name || !config.groom.name) return setSaveError("Please enter the bride's and groom's names");
    setSaving(true);
    try {
      const res = await adminSave(config, customerEmail, isNew && !originalSlug.current, originalSlug.current || undefined);
      originalSlug.current = res.slug;
      setSheetUrl(res.sheetUrl);
      setSaved({ slug: res.slug, sheetUrl: res.sheetUrl, warning: res.warning });
      setDirty(false);
      setSlugTouched(true);
    } catch (err) {
      setSaveError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const back = () => {
    if (dirty && !window.confirm('You have unsaved changes. Leave without saving?')) return;
    onBack();
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-stone-500" /></div>;
  }
  if (loadError) {
    return (
      <div className="p-10 text-center">
        <p className="text-red-600 mb-4">{loadError}</p>
        <button onClick={onBack} className="underline">Back</button>
      </div>
    );
  }

  const photo = (key: keyof InvitationConfig['photos'], label: string) => (
    <ImageField
      label={label}
      slug={config.slug}
      value={config.photos[key] === defaults.photos[key] ? '' : config.photos[key]}
      defaultValue={defaults.photos[key]}
      onChange={(v) => update(`photos.${key}`, v || defaults.photos[key])}
    />
  );

  const moveTimeline = (i: number, dir: -1 | 1) => {
    const list = [...config.timeline];
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    update('timeline', list);
  };

  return (
    <div className="min-h-screen bg-stone-100">
      {/* Top bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-stone-200">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={back} className="p-2 rounded-lg hover:bg-stone-100" title="Back"><ArrowLeft className="w-5 h-5" /></button>
          <div className="flex-1 min-w-0">
            <h1 className="font-semibold text-stone-800 truncate">
              {config.bride.name || config.groom.name ? `${config.bride.name} & ${config.groom.name}` : 'New invitation'}
            </h1>
            <p className="text-xs text-stone-500 truncate">{config.slug ? `/${config.slug}` : 'link name not set'}{dirty ? ' • unsaved changes' : ''}</p>
          </div>
          <button onClick={() => setShowPreviewMobile(!showPreviewMobile)} className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 text-sm">
            <Eye className="w-4 h-4" /> {showPreviewMobile ? 'Form' : 'Preview'}
          </button>
          <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-stone-800 text-white text-sm font-medium hover:bg-stone-900 disabled:opacity-60">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isNew && !originalSlug.current ? 'Create' : 'Save'}
          </button>
        </div>
        {saveError && <div className="px-4 py-2 bg-red-50 text-red-700 text-sm border-t border-red-100">{saveError}</div>}
      </header>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[560px_minmax(0,1fr)]">
        {/* ---------- FORM ---------- */}
        <div className={`p-4 space-y-4 ${showPreviewMobile ? 'hidden lg:block' : ''}`}>
          <Section title="1. Design & link">
            <Field label="Design (template)">
              <select value={config.template} onChange={(e) => changeTemplate(e.target.value)} className={inputCls}>
                {TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </Field>
            <Field label="Link name" hint={`Invitation link: ${window.location.origin}/${config.slug || 'link-name'}`}>
              <TextInput value={config.slug} onChange={(v) => { setSlugTouched(true); update('slug', slugify(v)); }} placeholder="isuri-duvindu" />
            </Field>
            <Field label="Customer email" hint="Their RSVP & Wishes Google Sheet is shared with this email automatically">
              <TextInput type="email" value={customerEmail} onChange={(v) => { setCustomerEmail(v); setDirty(true); }} placeholder="customer@gmail.com" />
            </Field>
            {sheetUrl && (
              <a href={sheetUrl} target="_blank" rel="noopener noreferrer" className="inline-block text-sm text-green-700 underline">Open RSVP & Wishes sheet ↗</a>
            )}
            <Toggle checked={config.status === 'active'} onChange={(v) => update('status', v ? 'active' : 'disabled')} label="Invitation is live (turn off to hide it)" />
          </Section>

          <Section title="2. Couple">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Bride's name"><TextInput value={config.bride.name} onChange={(v) => update('bride.name', v)} /></Field>
              <Field label="Groom's name"><TextInput value={config.groom.name} onChange={(v) => update('groom.name', v)} /></Field>
              <Field label="Bride's parents line"><TextInput value={config.bride.parents} onChange={(v) => update('bride.parents', v)} /></Field>
              <Field label="Groom's parents line"><TextInput value={config.groom.parents} onChange={(v) => update('groom.parents', v)} /></Field>
            </div>
            <Field label="Name order">
              <select value={config.namesOrder} onChange={(e) => update('namesOrder', e.target.value)} className={inputCls}>
                <option value="bride-first">Bride & Groom</option>
                <option value="groom-first">Groom & Bride</option>
              </select>
            </Field>
          </Section>

          <Section title="3. Date & venue">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Wedding date & time (Sri Lanka time)">
                <input type="datetime-local" value={config.dateTime} onChange={(e) => update('dateTime', e.target.value)} className={inputCls} />
              </Field>
              <Field label="Ceremony name"><TextInput value={config.ceremonyTitle} onChange={(v) => update('ceremonyTitle', v)} placeholder="Wedding Ceremony / Poruwa Ceremony" /></Field>
              <Field label="Venue"><TextInput value={config.venue.name} onChange={(v) => update('venue.name', v)} /></Field>
              <Field label="City"><TextInput value={config.venue.city} onChange={(v) => update('venue.city', v)} /></Field>
            </div>
            <Field label="Google Maps link" hint="Google Maps → Share → Copy link">
              <TextInput value={config.venue.mapLink} onChange={(v) => update('venue.mapLink', v)} placeholder="https://maps.app.goo.gl/..." />
            </Field>
            <Field label="Map search text" hint="What the embedded map searches for, e.g. 'Hilton Colombo'">
              <TextInput value={config.venue.mapQuery} onChange={(v) => update('venue.mapQuery', v)} />
            </Field>
          </Section>

          <Section title="4. Reception" defaultOpen={false}>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Title"><TextInput value={config.reception.title} onChange={(v) => update('reception.title', v)} /></Field>
              <Field label="Time text"><TextInput value={config.reception.time} onChange={(v) => update('reception.time', v)} /></Field>
            </div>
            <Field label="Description" hint="You can use {venue} and {city}"><TextArea value={config.reception.description} onChange={(v) => update('reception.description', v)} /></Field>
          </Section>

          <Section title="5. Timeline" hint="Programme of the day" defaultOpen={false}>
            {config.timeline.map((item, i) => (
              <div key={i} className="p-3 rounded-lg bg-stone-50 border border-stone-200 space-y-2">
                <div className="grid grid-cols-[100px_1fr] gap-2">
                  <TextInput value={item.time} onChange={(v) => update(`timeline.${i}.time`, v)} placeholder="09:00 AM" />
                  <TextInput value={item.title} onChange={(v) => update(`timeline.${i}.title`, v)} placeholder="Poruwa Ceremony" />
                </div>
                <TextInput value={item.desc} onChange={(v) => update(`timeline.${i}.desc`, v)} placeholder="Short description" />
                <div className="flex items-center gap-2">
                  <select value={item.icon} onChange={(e) => update(`timeline.${i}.icon`, e.target.value as TimelineIcon)} className={`${inputCls} flex-1`}>
                    {Object.entries(TIMELINE_ICON_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                  </select>
                  <button type="button" onClick={() => moveTimeline(i, -1)} className="p-2 rounded hover:bg-stone-200" title="Move up"><ArrowUp className="w-4 h-4" /></button>
                  <button type="button" onClick={() => moveTimeline(i, 1)} className="p-2 rounded hover:bg-stone-200" title="Move down"><ArrowDown className="w-4 h-4" /></button>
                  <button type="button" onClick={() => update('timeline', config.timeline.filter((_, j) => j !== i))} className="p-2 rounded hover:bg-red-100 text-red-600" title="Remove"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => update('timeline', [...config.timeline, { time: '', title: '', desc: '', icon: 'heart' }])} className="inline-flex items-center gap-1.5 text-sm text-stone-700 hover:text-stone-900">
              <Plus className="w-4 h-4" /> Add event
            </button>
          </Section>

          <Section title="6. Photos" hint="Big phone photos are resized automatically" defaultOpen={false}>
            {photo('hero', 'Top background photo')}
            {photo('couple', 'Couple photo (tall/portrait)')}
            {photo('venue', 'Ceremony / venue photo')}
          </Section>

          <Section title="7. Colours & fonts" defaultOpen={false}>
            <div className="flex flex-wrap gap-2">
              {COLOR_PRESETS.map((p) => (
                <button key={p.name} type="button" onClick={() => update('colors', p.colors)} className="flex items-center gap-2 px-2.5 py-1.5 rounded-full border border-stone-200 hover:border-stone-400 text-xs bg-white">
                  <span className="flex">
                    {[p.colors.primary, p.colors.secondary, p.colors.gold].map((c) => <span key={c} className="w-3.5 h-3.5 rounded-full -ml-1 first:ml-0 border border-white" style={{ background: c }} />)}
                  </span>
                  {p.name}
                </button>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <ColorInput label="Main colour" value={config.colors.primary} onChange={(v) => update('colors.primary', v)} />
              <ColorInput label="Second colour" value={config.colors.secondary} onChange={(v) => update('colors.secondary', v)} />
              <ColorInput label="Gold / ornaments" value={config.colors.gold} onChange={(v) => update('colors.gold', v)} />
              <ColorInput label="Background" value={config.colors.background} onChange={(v) => update('colors.background', v)} />
              <ColorInput label="Text" value={config.colors.text} onChange={(v) => update('colors.text', v)} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Names font (script)">
                <select value={config.fonts.display} onChange={(e) => update('fonts.display', e.target.value)} className={inputCls}>
                  {DISPLAY_FONTS.map((f) => <option key={f}>{f}</option>)}
                </select>
              </Field>
              <Field label="Text font">
                <select value={config.fonts.serif} onChange={(e) => update('fonts.serif', e.target.value)} className={inputCls}>
                  {SERIF_FONTS.map((f) => <option key={f}>{f}</option>)}
                </select>
              </Field>
            </div>
          </Section>

          <Section title="8. Sections, RSVP & music" defaultOpen={false}>
            <div className="grid sm:grid-cols-2 gap-x-4">
              {SECTION_LABELS.map(([key, label]) => (
                <Toggle key={key} checked={config.sections[key]} onChange={(v) => update(`sections.${key}`, v)} label={label} />
              ))}
            </div>
            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <Field label="Max guests per RSVP">
                <input type="number" min={1} max={20} value={config.rsvp.maxGuests} onChange={(e) => update('rsvp.maxGuests', Number(e.target.value))} className={inputCls} />
              </Field>
              <Field label="Reply by (optional)">
                <input type="date" value={config.rsvp.deadline} onChange={(e) => update('rsvp.deadline', e.target.value)} className={inputCls} />
              </Field>
            </div>
            <Toggle checked={config.rsvp.askDietary} onChange={(v) => update('rsvp.askDietary', v)} label="Ask for dietary notes" />
            <Field label="Music" hint="Pick a track or paste a direct .mp3 link">
              <select
                value={MUSIC_TRACKS.some((t) => t.url === config.music) ? config.music : 'custom'}
                onChange={(e) => e.target.value !== 'custom' && update('music', e.target.value)}
                className={`${inputCls} mb-2`}
              >
                {MUSIC_TRACKS.map((t) => <option key={t.url} value={t.url}>{t.label}</option>)}
                <option value="custom">Custom link…</option>
              </select>
              <TextInput value={config.music} onChange={(v) => update('music', v)} />
            </Field>
          </Section>

          <Section title="9. Wording" hint="Every sentence on the invitation. {venue} {city} {bride} {groom} are filled in automatically." defaultOpen={false}>
            {TEXT_LABELS.map(([key, label, rows]) =>
              rows ? (
                <Field key={key} label={label}><TextArea rows={rows} value={config.texts[key]} onChange={(v) => update(`texts.${key}`, v)} /></Field>
              ) : (
                <Field key={key} label={label}><TextInput value={config.texts[key]} onChange={(v) => update(`texts.${key}`, v)} /></Field>
              ),
            )}
            <button type="button" onClick={() => update('texts', structuredClone(defaults.texts))} className="text-xs text-stone-500 underline">Reset all wording to the design's default</button>
          </Section>

          <Section title="10. Custom CSS (advanced)" hint="For special one-off requests from this customer" defaultOpen={false}>
            <textarea
              value={config.customCss}
              onChange={(e) => update('customCss', e.target.value)}
              rows={6}
              spellCheck={false}
              placeholder={'/* example */\n.invitation h1 { letter-spacing: 2px; }'}
              className={`${inputCls} font-mono text-xs`}
            />
          </Section>
          <div className="h-10" />
        </div>

        {/* ---------- PREVIEW ---------- */}
        <div className={`lg:sticky lg:top-[65px] lg:h-[calc(100vh-65px)] p-4 flex-col items-center ${showPreviewMobile ? 'flex' : 'hidden lg:flex'}`}>
          <div className="flex items-center gap-2 mb-3 flex-wrap justify-center">
            <div className="inline-flex rounded-lg bg-white border border-stone-200 p-0.5">
              <button onClick={() => setDevice('phone')} className={`px-3 py-1.5 rounded-md text-xs inline-flex items-center gap-1 ${device === 'phone' ? 'bg-stone-800 text-white' : ''}`}><Smartphone className="w-3.5 h-3.5" /> Phone</button>
              <button onClick={() => setDevice('desktop')} className={`px-3 py-1.5 rounded-md text-xs inline-flex items-center gap-1 ${device === 'desktop' ? 'bg-stone-800 text-white' : ''}`}><Monitor className="w-3.5 h-3.5" /> Desktop</button>
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs text-stone-600 bg-white border border-stone-200 rounded-lg px-2.5 py-1.5">
              <input type="checkbox" checked={!skipEnvelope} onChange={(e) => setSkipEnvelope(!e.target.checked)} /> Show envelope
            </label>
            {!skipEnvelope && (
              <button onClick={() => sendPreview(true)} className="inline-flex items-center gap-1 text-xs text-stone-600 bg-white border border-stone-200 rounded-lg px-2.5 py-1.5">
                <RefreshCw className="w-3.5 h-3.5" /> Replay
              </button>
            )}
          </div>
          <div className={`flex-1 w-full flex justify-center min-h-[600px] ${device === 'phone' ? '' : 'px-0'}`}>
            <iframe
              ref={iframeRef}
              src="/preview"
              title="Preview"
              className={`bg-white shadow-xl border border-stone-300 ${device === 'phone' ? 'w-[390px] max-w-full rounded-[2rem] border-[6px] border-stone-800' : 'w-full rounded-lg'}`}
              style={{ height: '100%', minHeight: 600 }}
            />
          </div>
          <p className="text-[11px] text-stone-400 mt-2">Preview – RSVPs and wishes sent here are not saved</p>
        </div>
      </div>

      {saved && <SavedDialog {...saved} couple={`${config.bride.name} & ${config.groom.name}`} onClose={() => setSaved(null)} />}
    </div>
  );
}
