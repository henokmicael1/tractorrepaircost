"use client";

import Link from "next/link";
import { useState } from "react";
import { site } from "@/config";

async function shrinkPhoto(input: HTMLInputElement, file: File) {
  try {
    const bitmap = await createImageBitmap(file);
    const longest = Math.max(bitmap.width, bitmap.height);
    const scale = Math.min(1, 1600 / longest);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.72));
    if (!blob || blob.size > 1_200_000) return;
    const smaller = new File([blob], "invoice.jpg", { type: "image/jpeg" });
    const list = new DataTransfer();
    list.items.add(smaller);
    input.files = list.files;
  } catch {
    // A browser that cannot read the photo still submits the original file.
  }
}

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
        onChange={(event) => {
          const input = event.target;
          const file = input.files?.[0];
          setPhotoAttached(Boolean(file));
          if (file && file.size > 1_200_000) void shrinkPhoto(input, file);
        }}
      />
      <p className="mt-2 text-sm text-muted">
        Optional, up to 4 MB. Large photos are reduced so they can be stored. Feel free to cover your name, address, phone and serial number. Only our reviewer sees the photo, and it&apos;s deleted after review.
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
