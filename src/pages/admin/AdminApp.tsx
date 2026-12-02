import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ExternalLink, FileSpreadsheet, Loader2, LogOut, Pencil, Plus, Search } from 'lucide-react';
import { adminList, adminPassword, apiConfigured } from '../../lib/api';
import { parseWeddingDate } from '../../lib/date';
import type { CustomerRow } from '../../lib/types';
import { getTemplate } from '../../templates';
import { CustomerEditor } from './CustomerEditor';

function Login({ onLogin }: { onLogin: () => void }) {
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    adminPassword.set(pw);
    try {
      await adminList();
      onLogin();
    } catch (err) {
      adminPassword.clear();
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 flex items-center justify-center p-4 font-sans">
      <form onSubmit={submit} className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-sm space-y-4">
        <h1 className="text-xl font-semibold text-stone-800 text-center">Invitation Admin</h1>
        {!apiConfigured() && (
          <p className="text-sm bg-amber-50 text-amber-800 border border-amber-200 rounded-lg p-3">
            VITE_API_URL is not set. Add it in Vercel → Settings → Environment Variables and redeploy.
          </p>
        )}
        <input type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password" className="w-full px-4 py-3 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-400" />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={busy || !pw} className="w-full py-3 rounded-lg bg-stone-800 text-white font-medium disabled:opacity-60 inline-flex items-center justify-center gap-2">
          {busy && <Loader2 className="w-4 h-4 animate-spin" />} Log in
        </button>
      </form>
    </div>
  );
}

function CustomerList({ onEdit, onNew, onLogout }: { onEdit: (slug: string) => void; onNew: () => void; onLogout: () => void }) {
  const [customers, setCustomers] = useState<CustomerRow[] | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    adminList().then(setCustomers).catch((err: Error) => setError(err.message));
  }, []);

  const q = query.trim().toLowerCase();
  const shown = (customers ?? []).filter((c) => !q || `${c.slug} ${c.couple} ${c.customerEmail}`.toLowerCase().includes(q));

  return (
    <div className="min-h-screen bg-stone-100 font-sans">
      <header className="bg-white border-b border-stone-200">
        <div className="max-w-5xl mx-auto flex items-center gap-3 px-4 py-4">
          <h1 className="text-lg font-semibold text-stone-800 flex-1">Invitations</h1>
          <a href="/" target="_blank" className="text-sm text-stone-600 hover:text-stone-900 hidden sm:inline">Designs ↗</a>
          <button onClick={onNew} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-stone-800 text-white text-sm font-medium"><Plus className="w-4 h-4" /> New invitation</button>
          <button onClick={onLogout} className="p-2 rounded-lg hover:bg-stone-100" title="Log out"><LogOut className="w-5 h-5 text-stone-600" /></button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4">
        <div className="relative mb-4">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search couple, link or email" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-stone-400" />
        </div>

        {error && <p className="text-red-600 text-sm mb-4">{error}</p>}
        {!customers && !error && <div className="py-20 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-stone-400" /></div>}
        {customers && shown.length === 0 && (
          <div className="text-center py-20 text-stone-500">
            {customers.length === 0 ? 'No invitations yet. Click "New invitation" to create the first one.' : 'Nothing matches your search.'}
          </div>
        )}

        <div className="space-y-2">
          {shown.map((c) => {
            const d = c.dateTime ? parseWeddingDate(c.dateTime) : null;
            return (
              <div key={c.slug} className="bg-white rounded-xl border border-stone-200 p-4 flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[200px]">
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold text-stone-800">{c.couple || c.slug}</h2>
                    {c.status === 'disabled' && <span className="text-[10px] uppercase tracking-wider bg-stone-200 text-stone-600 px-2 py-0.5 rounded-full">Hidden</span>}
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">
                    /{c.slug} · {d ? `${d.monthName} ${d.day}, ${d.year}` : 'no date'} · {getTemplate(c.template)?.name ?? c.template}
                    {c.customerEmail && ` · ${c.customerEmail}`}
                  </p>
                </div>
                <div className="flex gap-1">
                  <a href={`/${c.slug}`} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg hover:bg-stone-100" title="Open invitation"><ExternalLink className="w-4 h-4" /></a>
                  {c.sheetUrl && <a href={c.sheetUrl} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg hover:bg-stone-100" title="RSVP sheet"><FileSpreadsheet className="w-4 h-4 text-green-700" /></a>}
                  <button onClick={() => onEdit(c.slug)} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-stone-300 text-sm hover:bg-stone-50"><Pencil className="w-3.5 h-3.5" /> Edit</button>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

export function AdminApp() {
  const [loggedIn, setLoggedIn] = useState(() => Boolean(adminPassword.get()));
  const [view, setView] = useState<{ kind: 'list' } | { kind: 'edit'; slug: string | null }>({ kind: 'list' });

  useEffect(() => { document.title = 'Invitation Admin'; }, []);

  if (!loggedIn) return <Login onLogin={() => setLoggedIn(true)} />;
  if (view.kind === 'edit') {
    return <CustomerEditor key={view.slug ?? 'new'} slug={view.slug} onBack={() => setView({ kind: 'list' })} />;
  }
  return (
    <CustomerList
      onEdit={(slug) => setView({ kind: 'edit', slug })}
      onNew={() => setView({ kind: 'edit', slug: null })}
      onLogout={() => { adminPassword.clear(); setLoggedIn(false); }}
    />
  );
}
