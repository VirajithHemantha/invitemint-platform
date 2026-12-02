import { useState } from 'react';
import { CheckCircle, Copy, Link as LinkIcon, MessageCircle } from 'lucide-react';

const PREFIXES = ['', 'Mr.', 'Mrs.', 'Mr. & Mrs.', 'Ms.', 'Miss', 'Dr.', 'Prof.', 'Rev.', 'Family'];

export function guestLink(slug: string, prefix: string, name: string) {
  const params = new URLSearchParams();
  if (prefix) params.set('prefix', prefix);
  params.set('name', name.trim());
  return `${window.location.origin}/${slug}?${params}`;
}

/** Personal links: "We cordially invite Mr. & Mrs. Perera". Customers can use this themselves at /<slug>/links */
export function GuestLinkGenerator({ slug, compact = false }: { slug: string; compact?: boolean }) {
  const [prefix, setPrefix] = useState('Mr. & Mrs.');
  const [guestName, setGuestName] = useState('');
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState(false);

  const generate = () => {
    if (!guestName.trim()) return;
    setLink(guestLink(slug, prefix, guestName));
    setCopied(false);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const input = 'w-full px-4 py-3 rounded-lg border border-stone-300 focus:ring-2 focus:ring-stone-400 outline-none bg-white';
  return (
    <div className={compact ? 'space-y-3' : 'space-y-5'}>
      <div className="grid grid-cols-[130px_1fr] gap-3">
        <select value={prefix} onChange={(e) => setPrefix(e.target.value)} className={input}>
          {PREFIXES.map((p) => <option key={p} value={p}>{p || '(none)'}</option>)}
        </select>
        <input
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && generate()}
          placeholder="Guest name e.g. Perera"
          className={input}
        />
      </div>
      <button
        onClick={generate}
        disabled={!guestName.trim()}
        className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-stone-800 text-white text-sm tracking-[0.15em] uppercase hover:bg-stone-900 disabled:opacity-50"
      >
        <LinkIcon className="w-4 h-4" /> Generate Link
      </button>
      {link && (
        <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
          <div className="flex gap-2 items-center">
            <input readOnly value={link} className="flex-1 px-3 py-2 text-sm bg-white border border-stone-200 rounded-md" />
            <button onClick={copy} className="p-2 text-stone-700 hover:bg-stone-200 rounded-md" title="Copy">
              {copied ? <CheckCircle className="w-5 h-5 text-green-600" /> : <Copy className="w-5 h-5" />}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(link)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 text-green-700 hover:bg-green-50 rounded-md"
              title="Send on WhatsApp"
            >
              <MessageCircle className="w-5 h-5" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export function GuestLinksPage({ slug }: { slug: string }) {
  return (
    <div className="min-h-screen bg-stone-100 py-12 px-4 flex items-center justify-center font-sans">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
        <h1 className="text-2xl font-semibold text-stone-800 mb-1 text-center">Guest Link Generator</h1>
        <p className="text-stone-500 text-sm text-center mb-8">Create a personal invitation link for each guest</p>
        <GuestLinkGenerator slug={slug} />
      </div>
    </div>
  );
}
