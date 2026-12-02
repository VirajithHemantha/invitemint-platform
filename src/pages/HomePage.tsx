import { TEMPLATES } from '../templates';

/** The root page lists every design – send /demo/<id> links to customers as samples. */
export function HomePage() {
  return (
    <div className="min-h-screen bg-[#FAF9F6] py-16 px-6 font-sans">
      <div className="max-w-3xl mx-auto text-center">
        <h1 className="text-6xl text-[#3B1C22] mb-3" style={{ fontFamily: '"Great Vibes", cursive' }}>Wedding Invitations</h1>
        <p className="text-stone-500 uppercase tracking-[0.3em] text-xs mb-14">Choose a design</p>
        <div className="grid sm:grid-cols-2 gap-6 text-left">
          {TEMPLATES.map((t) => (
            <a
              key={t.id}
              href={`/demo/${t.id}`}
              className="block bg-white rounded-2xl p-6 shadow-sm border border-stone-200 hover:shadow-lg hover:-translate-y-0.5 transition-all"
            >
              <div className="h-2 w-16 rounded-full mb-5" style={{ background: `linear-gradient(90deg, ${t.defaults.colors.primary}, ${t.defaults.colors.secondary}, ${t.defaults.colors.gold})` }} />
              <h2 className="text-xl font-semibold text-stone-800 mb-1">{t.name}</h2>
              <p className="text-sm text-stone-500">{t.description}</p>
              <span className="inline-block mt-4 text-xs uppercase tracking-widest text-stone-700">View demo →</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
