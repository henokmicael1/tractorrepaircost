import Link from "next/link";

export function SharePrompt({ href }: { href: string }) {
  return (
    <section className="rounded-3xl bg-forest px-5 py-6 text-white">
      <h2 className="font-display text-3xl leading-tight">Had this repair?</h2>
      <p className="mt-2 text-lg leading-snug text-white/90">Share what you paid. It helps the next owner.</p>
      <Link
        href={href}
        className="mt-4 inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-orange px-4 text-lg font-bold text-white"
      >
        Share what you paid
      </Link>
    </section>
  );
}
