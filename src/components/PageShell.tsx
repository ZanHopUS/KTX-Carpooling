export function PageShell({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6"><header><h1 className="text-2xl font-extrabold text-slate-900">{title}</h1>{description && <p className="mt-2 text-sm text-slate-600">{description}</p>}</header>{children}</div>;
}
export function Card({ children }: { children: React.ReactNode }) { return <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-4">{children}</section>; }
export function Empty({ children }: { children: React.ReactNode }) { return <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-600">{children}</p>; }
