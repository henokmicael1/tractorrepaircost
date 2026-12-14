"use client";

import Link from "next/link";
import { useState } from "react";
import { site } from "@/config";

export function InvoiceFields() {
  const [photoAttached, setPhotoAttached] = useState(false);
  return (
    <div>
      <label htmlFor="invoice" className="font-bold">
        Invoice photo, if you have one
      </label>
      <input
        id="invoice"
        name="invoice"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="mt-2 block w-full text-base file:mr-3 file:min-h-12 file:rounded-xl file:border-0 file:bg-moss file:px-4 file:font-bold file:text-forest-dark"
        onChange={(event) => setPhotoAttached((event.target.files?.length ?? 0) > 0)}
      />
      <p className="mt-2 text-sm text-muted">
        Optional, up to 4 MB. Feel free to cover your name, address, phone and serial number. Only our reviewer sees the photo, and it&apos;s deleted after review.
      </p>
      <label className="choice mt-3">
        <input type="checkbox" name="invoiceConsent" value="yes" required={photoAttached} />
        <span>This is my own invoice, and I agree to {site.name} using the price details from it.</span>
      </label>
      <p className="mt-2 text-sm">
        <Link className="font-bold text-forest underline" href="/privacy">
          Privacy
        </Link>
      </p>
    </div>
  );
}
