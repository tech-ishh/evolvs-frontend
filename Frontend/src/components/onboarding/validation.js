import { validateUsername, ROLE_OTHER } from './onboardingData';

export const NAME_MIN = 2;
export const NAME_MAX = 50;

export function validateName(value) {
  const v = (value || '').trim();
  if (!v) return 'Please tell us your name.';
  if (v.length < NAME_MIN) return `Name must be at least ${NAME_MIN} characters.`;
  if (v.length > NAME_MAX) return `Name can be at most ${NAME_MAX} characters.`;
  if (!/^\p{L}[\p{L}\s.'-]*$/u.test(v)) {
    return 'Name can contain only letters, spaces, dots and hyphens.';
  }
  return '';
}

/** Step 1 na badha errors. Khali object = badhu barabar. */
export function getStep1Errors(draft) {
  const errors = {};

  const nameErr = validateName(draft.name);
  if (nameErr) errors.name = nameErr;

  if (!draft.username.trim()) {
    errors.username = 'Pick a username so people can find you.';
  } else {
    const uErr = validateUsername(draft.username);
    if (uErr) errors.username = uErr;
  }

  if (!draft.role) errors.role = 'Pick the one that fits best.';
  if (draft.role === ROLE_OTHER && !draft.customRole.trim()) {
    errors.customRole = 'Tell us what describes you.';
  }

  if (!draft.country.trim()) errors.country = 'Select your country.';

  if (!draft.country.trim()) errors.country = 'Select your country.';
  if (!draft.ageRange) errors.ageRange = 'Select your age range.';

  return errors;
}