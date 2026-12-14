"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div>
      <h1 className="font-display text-4xl leading-tight text-forest-dark">Something went wrong</h1>
      <p className="mt-3 text-lg">Please try that again.</p>
      <button type="button" onClick={reset} className="mt-5 inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-forest text-lg font-bold text-white">
        Try again
      </button>
    </div>
  );
}
