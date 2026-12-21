import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { EASE_SMOOTH } from '../motionVariants';
import IdentityDetails from './IdentityDetails';
import { getStep1Errors } from './validation';
import Avatar from '../shared/Avatar.jsx';
import PhotoCropModal from './PhotoCropModal';
import { AGE_RANGES, GENDERS, COUNTRIES, GOAL_MAX, ROLES, ROLE_OTHER, validateUsername } from './onboardingData';

const USERNAME_MIN = 3;
const USERNAME_MAX = 20;

function InlineError({ show, message }) {
  if (!show || !message) return null;
  return (
    <motion.span
      className="ob-inline-error"
      initial={{ opacity: 0, y: -3 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: EASE_SMOOTH }}
    >
      <span className="ob-error-mark" aria-hidden="true">
        !
      </span>
      {message}
    </motion.span>
  );
}

/**
 * Searchable country combobox — type to filter, click or Enter to pick.
 * Never renders a page-filling list: results scroll inside a 240px panel.
 */
function CountrySelect({ value, onChange, invalid }) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const wrapRef = useRef(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter((c) => c.toLowerCase().includes(q));
  }, [query]);

  // Close when the user clicks anywhere outside the combobox.
  useEffect(() => {
    if (!open) return undefined;
    const onDocDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, [open]);

  const commit = (country) => {
    onChange(country);
    setQuery(country);
    setOpen(false);
  };

  const handleChange = (text) => {
    setQuery(text);
    setHighlight(0);
    setOpen(true);
    // Typing invalidates a previous selection unless it still matches exactly.
    if (value && text !== value) onChange('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setHighlight((h) => Math.min(h + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      if (open && results[highlight]) {
        e.preventDefault();
        commit(results[highlight]);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="country-select" ref={wrapRef}>
      <input
        type="text"
        className={`ob-input country-input ${invalid ? 'invalid' : ''}`}
        placeholder="Select your country"
        value={query}
        onChange={(e) => handleChange(e.target.value)}
        onFocus={() => {
          setHighlight(0);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        role="combobox"
        aria-expanded={open}
        aria-controls="ob-country-list"
        aria-autocomplete="list"
        autoComplete="off"
      />

      {open && (
        <ul className="country-list" id="ob-country-list" role="listbox">
          {results.length === 0 ? (
            <li className="country-empty">No country matches “{query.trim()}”.</li>
          ) : (
            results.map((country, i) => {
              const selected = country === value;
              return (
                <li key={country}>
                  <button
                    type="button"
                    className={`country-option ${i === highlight ? 'highlight' : ''} ${selected ? 'selected' : ''
                      }`}
                    onMouseEnter={() => setHighlight(i)}
                    onClick={() => commit(country)}
                    role="option"
                    aria-selected={selected}
                  >
                    <span>{country}</span>
                    {selected && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}

export default function StepIdentity({ draft, setDraft, showErrors }) {
  const inputRef = useRef(null);

  const [touched, setTouched] = useState({});
  const [photoError, setPhotoError] = useState('');
  const [cropSrc, setCropSrc] = useState(null);
  const errors = getStep1Errors(draft);
  const touch = (key) => setTouched((t) => ({ ...t, [key]: true }));
  // Field chhodya pachi (blur) ke Continue dabavya pachi error dekhase
  const showErr = (key) => (showErrors || touched[key]) && errors[key];

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets you pick the same photo again
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose an image file (JPG, PNG or WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Image is too large. Maximum size is 5 MB.');
      return;
    }

    setPhotoError('');
    const reader = new FileReader();
    reader.onload = () => setCropSrc(reader.result);
    reader.onerror = () => setPhotoError('Could not read this image. Please try another.');
    reader.readAsDataURL(file); // this was missing
  };
  const handleCropDone = ({ dataUrl, file }) => {
    setDraft((d) => ({ ...d, profilePhoto: dataUrl, profilePhotoFile: file, photoRemoved: false }));
    setCropSrc(null);
  };

  const removePhoto = () => {
    setPhotoError('');
    setDraft((d) => ({ ...d, profilePhoto: null, profilePhotoFile: null, photoRemoved: true }));
  };

  const pickRole = (role) => {
    setDraft((d) =>
      d.role === role
        ? d
        : {
          ...d,
          role,
          customRole: role === ROLE_OTHER ? d.customRole : '',
          identityCategories: [],
          identityDetails: {},
          college: null,
          school: null,
        },
    );
  };

  // Live checklist for the username field
  const usernameValue = draft.username || '';
  const usernameTouched = usernameValue.length > 0;

  const usernameChecks = [
    {
      id: 'length',
      label: `${USERNAME_MIN}–${USERNAME_MAX} characters`,
      ok: usernameValue.length >= USERNAME_MIN && usernameValue.length <= USERNAME_MAX,
    },
    {
      id: 'chars',
      label: 'Only lowercase letters, numbers and underscores',
      ok: usernameValue.length > 0 && /^[a-z0-9_]+$/.test(usernameValue),
    },
    {
      id: 'start',
      label: 'Starts with a lowercase letter',
      ok: /^[a-z]/.test(usernameValue),
    },
  ];

  return (
    <div className="step-body">
      <span className="step-index">STEP 01 — IDENTITY</span>
      <h2 className="step-heading">Who are you?</h2>
      <p className="step-sub">Start with the basics. You can change these anytime.</p>

      <div className="step-form">
        <div className="identity-row">
          <div className="photo-col">
            <button
              type="button"
              className={`photo-circle ${draft.profilePhoto ? 'has-photo' : ''}`}
              onClick={() => inputRef.current?.click()}
              aria-label={draft.profilePhoto ? 'Change profile photo' : 'Add profile photo'}
            >
              {draft.profilePhoto ? (
                <Avatar src={draft.profilePhoto} name={draft.name} />
              ) : (
                <span className="photo-plus">
                  + Add photo
                  <br />
                  (optional)
                </span>
              )}
            </button>

            {draft.profilePhoto && (
              <button type="button" className="photo-remove" onClick={removePhoto}>
                Remove
              </button>
            )}
            {photoError && (
              <span className="ob-inline-error" role="alert">{photoError}</span>
            )}
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="sr-only-input"
            onChange={handlePhoto}
            tabIndex={-1}
            aria-hidden="true"
          />

          <div className="identity-fields">
            <label className="ob-field">
              <span className="ob-field-label">FULL NAME</span>
              <input
                type="text"
                className={`ob-input ${showErr('name') ? 'invalid' : ''}`}
                placeholder="e.g. Priya Sharma"
                value={draft.name}
                maxLength={50}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                onBlur={() => touch('name')}
                aria-invalid={!!showErr('name')}
              />
              <InlineError show={!!showErr('name')} message={errors.name} />
            </label>

            <label className="ob-field">
              <span className="ob-field-label">USERNAME</span>
              <input
                type="text"
                className={`ob-input ${showErr('username') ? 'invalid' : ''}`}
                placeholder="e.g. priya_sharma21"
                value={draft.username}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                onBlur={() => touch('username')}
                aria-invalid={!!showErr('username')}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    username: e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9_]/g, '')
                      .slice(0, USERNAME_MAX),
                  }))
                }
              />
              <InlineError show={!!showErr('username')} message={errors.username} />
            </label>
            <p className="ob-hint">
              Your username is how people will find you. Example: <strong>priya_sharma21</strong>
            </p>

            <ul className="username-rules" aria-live="polite">
              {usernameChecks.map((c) => (
                <li
                  key={c.id}
                  className={`username-rule ${!usernameTouched ? '' : c.ok ? 'ok' : 'bad'}`}
                >
                  <span className="username-rule-icon" aria-hidden="true">
                    {!usernameTouched ? '•' : c.ok ? '✓' : '✕'}
                  </span>
                  {c.label}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* ─── WHAT DESCRIBES YOU RIGHT NOW? ─── */}
        <div className="ob-field role-field">
          <span className="ob-field-label">WHAT DESCRIBES YOU RIGHT NOW?</span>
          <div className="ob-chip-row" role="group" aria-label="What describes you right now">
            {ROLES.map((role) => {
              const selected = draft.role === role;
              return (
                <motion.button
                  key={role}
                  type="button"
                  className={`ob-chip ${selected ? 'selected' : ''}`}
                  onClick={() => pickRole(role)}
                  aria-pressed={selected}
                  whileTap={{ scale: 0.98 }}
                >
                  <span className="chip-check" aria-hidden="true">
                    {selected && <Check size={11} strokeWidth={3} />}
                  </span>
                  {role}
                </motion.button>
              );
            })}
          </div>

          {draft.role === ROLE_OTHER && (
            <motion.div
              className="role-other"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: EASE_SMOOTH }}
            >
              <input
                type="text"
                className={`ob-input ${showErrors && errors.customRole ? 'invalid' : ''}`}
                placeholder="Tell us what describes you..."
                value={draft.customRole}
                onChange={(e) => setDraft((d) => ({ ...d, customRole: e.target.value }))}
              />
            </motion.div>
          )}

          <InlineError show={!!(showErrors && errors.role)} message={errors.role} />
          <InlineError show={!!(showErrors && errors.customRole)} message={errors.customRole} />
        </div>
        {/* ─── SUBCATEGORIES + DETAILS (new) ─── */}
        <IdentityDetails draft={draft} setDraft={setDraft} />
        <div className="identity-row-secondary">
          <div className="identity-col">
            <div className="ob-field">
              <span className="ob-field-label">COUNTRY</span>
              <CountrySelect
                value={draft.country}
                onChange={(country) => setDraft((d) => ({ ...d, country }))}
                invalid={!!(showErrors && errors.country)}
              />
              <InlineError show={!!(showErrors && errors.country)} message={errors.country} />
            </div>

            <div className="ob-field gender-field">
              <span className="ob-field-label">
                GENDER<span className="ob-field-optional">OPTIONAL</span>
              </span>
              <div className="ob-chip-row" role="group" aria-label="Gender">
                {GENDERS.map((g) => {
                  const selected = draft.gender === g.value;
                  return (
                    <motion.button
                      key={g.value}
                      type="button"
                      className={`ob-chip ${selected ? 'selected' : ''}`}
                      onClick={() =>
                        setDraft((d) => ({ ...d, gender: d.gender === g.value ? '' : g.value }))
                      }
                      aria-pressed={selected}
                      whileTap={{ scale: 0.98 }}
                    >
                      <span className="chip-check" aria-hidden="true">
                        {selected && <Check size={11} strokeWidth={3} />}
                      </span>
                      {g.label}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="ob-field">
            <span className="ob-field-label">AGE RANGE</span>
            <div className="ob-chip-row" role="group" aria-label="Age range">
              {AGE_RANGES.map((r) => (
                <motion.button
                  key={r}
                  type="button"
                  className={`ob-chip ${draft.ageRange === r ? 'selected' : ''}`}
                  onClick={() => setDraft((d) => ({ ...d, ageRange: r }))}
                  aria-pressed={draft.ageRange === r}
                  whileTap={{ scale: 0.98 }}
                >
                  {r}
                </motion.button>
              ))}
            </div>
            <InlineError show={!!(showErrors && errors.ageRange)} message={errors.ageRange} />
          </div>
        </div>

        {/* ─── BIO (moved from Step 04) ─── */}
        <div className="goal-block">
          <label className="ob-field">
            <span className="ob-field-label">
              BIO<span className="ob-field-optional">OPTIONAL</span>
            </span>
            <span className="ob-hint">Tell us about yourself</span>
            <textarea
              className="ob-input ob-textarea"
              placeholder="e.g. Design student who loves UI, photography and learning AI."
              rows={3}
              maxLength={GOAL_MAX}
              value={draft.bio ?? draft.focusGoal ?? ''}
              onChange={(e) => {
                const value = e.target.value;
                setDraft((d) => ({ ...d, bio: value, focusGoal: value }));
              }}
            />
            <span className="char-count">
              {(draft.bio ?? draft.focusGoal ?? '').length} / {GOAL_MAX}
            </span>
          </label>
        </div>
      </div>
      {cropSrc && (
        <PhotoCropModal src={cropSrc} onCancel={() => setCropSrc(null)} onDone={handleCropDone} />
      )}
    </div>
  );
}
