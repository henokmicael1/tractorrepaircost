export function ProseToc({ items }: { items: { href: string; label: string }[] }) {
  return (
    <nav aria-label="On this page" className="mb-6 lg:sticky lg:top-6">
      <p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">On this page</p>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-[14px] lg:grid">
        {items.map((item) => (
          <li key={item.href}><a className="inline-flex min-h-11 items-center text-n-700 no-underline hover:underline" href={item.href}>{item.label}</a></li>
        ))}
      </ul>
    </nav>
  );
}
