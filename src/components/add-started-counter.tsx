"use client";

import { useEffect } from "react";

const KEY = "trc_add_started";

/** Counts "add started" only when a person actually uses the form, once per browser session. */
export function AddStartedCounter() {
  useEffect(() => {
    const form = document.querySelector<HTMLFormElement>("main form, form");
    if (!form) return;
    let done = false;
    try {
      done = sessionStorage.getItem(KEY) === "1";
    } catch {
      done = false;
    }
    if (done) return;
    const onUse = (event: Event) => {
      if (!event.isTrusted) return;
      if (done) return;
      done = true;
      try {
        sessionStorage.setItem(KEY, "1");
      } catch {
        // Storage can be blocked; still count this interaction.
      }
      cleanup();
      void fetch("/api/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "add_started" }),
        keepalive: true,
      }).catch(() => undefined);
    };
    const cleanup = () => {
      form.removeEventListener("input", onUse, true);
      form.removeEventListener("change", onUse, true);
      form.removeEventListener("pointerdown", onUse, true);
      form.removeEventListener("keydown", onUse, true);
    };
    form.addEventListener("input", onUse, true);
    form.addEventListener("change", onUse, true);
    form.addEventListener("pointerdown", onUse, true);
    form.addEventListener("keydown", onUse, true);
    return cleanup;
  }, []);
  return null;
}
