const DONE_KEY = 'evolv-onboarding-done';

export const markOnboardingDone = () => {
  try { sessionStorage.setItem(DONE_KEY, String(Date.now())); } catch { /* ignore */ }
};

// true for 10 minutes after a successful submit
export const justCompletedOnboarding = () => {
  try {
    const t = Number(sessionStorage.getItem(DONE_KEY));
    return Boolean(t) && Date.now() - t < 10 * 60 * 1000;
  } catch { return false; }
};

export const clearOnboardingDone = () => {
  try { sessionStorage.removeItem(DONE_KEY); } catch { /* ignore */ }
};