import posthog from 'posthog-js';

const POSTHOG_KEY = import.meta.env.VITE_POSTHOG_API_KEY;
const POSTHOG_HOST = 'https://us.i.posthog.com';

if (POSTHOG_KEY && !POSTHOG_KEY.includes('REPLACE_WITH_REAL_KEY')) {
  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    person_profiles: 'identified_only',
    capture_pageview: true,
    capture_pageleave: true,
    autocapture: false,
  });
} else {
  console.warn('[PostHog] No valid API key — tracking disabled. Set VITE_POSTHOG_API_KEY in client/.env');
}

export default posthog;
