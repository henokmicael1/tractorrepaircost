import Link from "next/link";

export default function NotFound() {
  return (
    <div>
      <h1 className="font-serif text-4xl leading-tight text-forest-dark">That page is not here</h1>
      <p className="mt-3 text-lg">That repair does not have enough prices yet, or the link is off.</p>
      <Link href="/" className="mt-5 inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-forest text-lg font-bold text-white">
        Search repairs
      </Link>
    </div>
  );
}
