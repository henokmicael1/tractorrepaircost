import type { Metadata } from "next";
import Link from "next/link";
import { repairContent } from "../../../../content/repairs";

export const metadata: Metadata = { title: "Thank you", robots: { index: false, follow: false } };

export default async function ThanksPage({ searchParams }: { searchParams: Promise<{ repair?: string; photo?: string }> }) {
  const { repair = "", photo } = await searchParams;
  const name = repairContent.find((item) => item.slug === repair)?.name ?? "this repair";
  const href = repair ? `/repairs/${repair}` : "/repairs";
  return (
    <div className="max-w-prose">
      <h1 className="font-display text-[32px] font-bold leading-[38px]">Thank you. That helps the next owner.</h1>
      <p className="mt-4 text-[18px] leading-7">A person will check it, usually within 2 days. Then it shows on the {name.toLowerCase()} page.</p>
      {photo === "1" ? <p className="mt-3 text-[18px] leading-7">Your invoice photo is waiting to be checked for the Verified badge. We delete the photo when the review is done.</p> : null}
      <Link href={href} className="mt-6 flex min-h-[52px] items-center justify-center rounded-[12px] bg-rust text-[18px] font-semibold text-white no-underline sm:inline-flex sm:px-5">Back to {name.toLowerCase()}</Link>
      <p className="mt-4"><Link className="text-field underline" href="/add">Add another price</Link></p>
    </div>
  );
}
