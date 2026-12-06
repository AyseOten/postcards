'use client';

import { track as vercelTrack, type BeforeSendEvent } from '@vercel/analytics';
import { Analytics } from '@vercel/analytics/next';
import { setAnalyticsSink } from '../lib/analytics';

// The one place the provider is connected (SPEC.md §5.9). Events carry kinds and counts only.
setAnalyticsSink(({ name, ...properties }) => vercelTrack(name, properties));

/**
 * Drops the query string before anything is sent: compare links carry a nickname and country
 * codes (SPEC.md §5.12), and those must not reach the analytics provider.
 */
export function withoutQuery(event: BeforeSendEvent): BeforeSendEvent {
  return { ...event, url: event.url.split(/[?#]/)[0] ?? event.url };
}

/** Vercel Web Analytics: cookieless page views and the custom events from track(). */
export function VercelAnalytics() {
  return <Analytics beforeSend={withoutQuery} />;
}
