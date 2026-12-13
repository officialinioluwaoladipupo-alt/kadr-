"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The bot gate. It renders nothing when NEXT_PUBLIC_TURNSTILE_SITE_KEY is
 * empty, so local work needs no keys. The token rides in a hidden field
 * named `turnstileToken`. Put the field inside the form it protects.
 */

const SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface TurnstileApi {
  render: (target: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
}

function api(): TurnstileApi | undefined {
  return (window as unknown as { turnstile?: TurnstileApi }).turnstile;
}

export function Turnstile() {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const holder = useRef<HTMLDivElement>(null);
  const [token, setToken] = useState("");
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (!siteKey) return;
    const host = window.location.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host.endsWith(".run.app") ||
      host.endsWith(".agent37.app") ||
      host.endsWith(".freebuff.site")
    ) {
      setUnavailable(true);
      return;
    }

    const node = holder.current;
    if (!node) return;

    let widget: string | undefined;
    let cancelled = false;

    function draw() {
      if (cancelled || widget) return;
      const turnstile = api();
      if (!turnstile) return;
      widget = turnstile.render(node as HTMLElement, {
        sitekey: siteKey,
        theme: "dark",
        callback: (value: string) => setToken(value),
        "expired-callback": () => setToken(""),
        "error-callback": () => {
          setToken("");
          setUnavailable(true);
        },
      });
    }

    const cleanup = () => {
      cancelled = true;
      if (widget) api()?.remove(widget);
      widget = undefined;
    };

    if (api()) {
      draw();
      return cleanup;
    }

    const id = "cf-turnstile-script";
    let script = document.getElementById(id) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = id;
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", draw);
    return () => {
      script?.removeEventListener("load", draw);
      cleanup();
    };
  }, [siteKey]);

  if (!siteKey || unavailable) return null;

  return (
    <>
      <div ref={holder} className="min-h-[65px]" />
      <input type="hidden" name="turnstileToken" value={token} />
    </>
  );
}
