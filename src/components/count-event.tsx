"use client";

import { useEffect } from "react";

export function CountEvent({
  name,
  query = "",
  found = false,
  repair = "",
  brand = "",
  bucket = "",
}: {
  name: "search" | "quote";
  query?: string;
  found?: boolean;
  repair?: string;
  brand?: string;
  bucket?: string;
}) {
  useEffect(() => {
    void fetch("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, query, found, repair, brand, bucket }),
    });
  }, [name, query, found, repair, brand, bucket]);
  return null;
}
