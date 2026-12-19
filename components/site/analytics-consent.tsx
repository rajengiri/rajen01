"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";

const consentKey = "digitalrajen-analytics-consent";
const measurementId = "G-KGX591SSQD";

type Choice = "accepted" | "rejected" | null;

export function AnalyticsConsent() {
  const [choice, setChoice] = useState<Choice>(null);
  const [ready, setReady] = useState(false);
  const tagLoaded = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(consentKey);
        if (saved === "accepted" || saved === "rejected") {
          if (saved === "accepted") tagLoaded.current = true;
          setChoice(saved);
        }
      } catch {
        // A blocked storage API simply leaves analytics off until this visit's choice.
      }
      setReady(true);
    }, 0);

    const openSettings = () => setChoice(null);
    window.addEventListener("digitalrajen:analytics-settings", openSettings);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("digitalrajen:analytics-settings", openSettings);
    };
  }, []);

  function choose(value: Exclude<Choice, null>) {
    try {
      window.localStorage.setItem(consentKey, value);
    } catch {
      // Consent still applies for this page if storage is unavailable.
    }
    if (value === "rejected") {
      Reflect.set(window, `ga-disable-${measurementId}`, true);
      if (tagLoaded.current) {
        window.location.reload();
        return;
      }
    } else {
      Reflect.set(window, `ga-disable-${measurementId}`, false);
      tagLoaded.current = true;
    }
    setChoice(value);
  }

  if (!ready) return null;

  return <>
    {choice === "accepted" && <>
      <Script id="digitalrajen-google-tag-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date());`}
      </Script>
      <Script src="https://www.googletagmanager.com/gtm.js?id=GTM-P279ZDZ4" strategy="afterInteractive" />
    </>}
    {choice === null && <div className="analytics-consent" role="dialog" aria-label="Analytics choice" aria-describedby="analytics-consent-description">
      <p id="analytics-consent-description">May we use Google Analytics to understand visits and improve this website? It loads only if you agree. You can change your choice in the footer. <a href="/privacy">Privacy Policy</a></p>
      <div className="analytics-consent-actions"><button type="button" onClick={() => choose("rejected")}>Decline</button><button type="button" onClick={() => choose("accepted")}>Allow analytics</button></div>
    </div>}
  </>;
}

export function AnalyticsSettingsButton() {
  return <button type="button" className="analytics-settings-button" onClick={() => window.dispatchEvent(new Event("digitalrajen:analytics-settings"))}>Analytics settings</button>;
}
