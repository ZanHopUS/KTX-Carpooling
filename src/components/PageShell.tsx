export function PageShell({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return <div className="page-shell mx-auto max-w-5xl space-y-6 px-4 sm:px-6"><header className="page-heading"><span className="eyebrow">KTX CARPOOLING / KHÔNG GIAN CỦA BẠN</span><h1>{title}</h1>{description && <p>{description}</p>}</header>{children}</div>;
}
export function Card({ children }: { children: React.ReactNode }) { return <section className="surface-card space-y-4">{children}</section>; }
export function Empty({ children }: { children: React.ReactNode }) { return <div className="empty-state"><span aria-hidden="true" className="empty-state-mark">↗</span><p>{children}</p></div>; }
