/**
 * EVOLV Home Page — Mock Data
 * All data is separated from UI for easy backend integration.
 * Replace these arrays with API responses when the backend is ready.
 */

import { avatarUrl } from './avatarUtils';
import { CURIOSITY_DOMAINS } from '../components/onboarding/onboardingData.js';


// ─── Interest / domain tabs ───────────────────────────────────────────────────
// Re-uses CURIOSITY_DOMAINS from the onboarding module as the single source of
// truth. Labels are title-cased (e.g. "TECHNOLOGY" → "Technology").
const toTitleCase = (str) =>
  str.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');

export const DOMAIN_TABS = [
  'For You',
  'Following',
  ...CURIOSITY_DOMAINS.map(d => toTitleCase(d.label)),
];

// Keep INTEREST_TABS as an alias so any other import keeps working.
export const INTEREST_TABS = DOMAIN_TABS;
