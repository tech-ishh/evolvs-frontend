import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { EASE_SMOOTH } from '../motionVariants';
import {
    COLLEGE_CATEGORY,
    COLLEGE_LIST,
    IDENTITY_TREE,
    SCHOOL_CATEGORY,
    SCHOOL_LIST,
} from './identityData';

const MAX_RESULTS = 50;

const OTHER_OPTION = { id: '', name: 'Other' };

/** Searchable dropdown used for both colleges and schools. */
function NamePicker({ value, onChange, list, placeholder, noun, listId }) {
    const [query, setQuery] = useState(value?.name ?? '');
    const [open, setOpen] = useState(false);
    const [highlight, setHighlight] = useState(0);
    const wrapRef = useRef(null);

    const q = query.trim().toLowerCase();

    const { results, total } = useMemo(() => {
        const matches = q ? list.filter((c) => c.search.includes(q)) : list;
        return { results: matches.slice(0, MAX_RESULTS), total: matches.length };
    }, [q, list]);

    const otherIndex = results.length; // "Other" is the last option
    const isOtherSelected = value?.name === 'Other' && !value?.id;

    useEffect(() => {
        if (!open) return undefined;
        const onDown = (e) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, [open]);

    const commit = (item) => {
        onChange(item);
        setQuery(item.name);
        setOpen(false);
    };

    const handleChange = (text) => {
        setQuery(text);
        setHighlight(0);
        setOpen(true);
        if (value && text !== value.name) onChange(null);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
            setHighlight((h) => Math.min(h + 1, otherIndex));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlight((h) => Math.max(h - 1, 0));
        } else if (e.key === 'Enter') {
            if (!open) return;
            e.preventDefault();
            commit(highlight === otherIndex ? OTHER_OPTION : results[highlight]);
        } else if (e.key === 'Escape') {
            setOpen(false);
        }
    };

    return (
        <div>
            <div className="country-select" ref={wrapRef}>
                <input
                    type="text"
                    className="ob-input country-input"
                    placeholder={placeholder}
                    value={query}
                    onChange={(e) => handleChange(e.target.value)}
                    onFocus={() => {
                        setHighlight(0);
                        setOpen(true);
                    }}
                    onKeyDown={handleKeyDown}
                    role="combobox"
                    aria-expanded={open}
                    aria-controls={listId}
                    aria-autocomplete="list"
                    autoComplete="off"
                />

                {open && (
                    <ul className="country-list" id={listId} role="listbox">
                        {results.map((c, i) => {
                            const selected = value?.name === c.name && (value?.id ?? '') === c.id;
                            return (
                                <li key={c.key}>
                                    <button
                                        type="button"
                                        className={`country-option ${i === highlight ? 'highlight' : ''} ${selected ? 'selected' : ''}`}
                                        onMouseEnter={() => setHighlight(i)}
                                        onClick={() => commit(c)}
                                        role="option"
                                        aria-selected={selected}
                                    >
                                        <span>{c.name}</span>
                                        {selected && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                                    </button>
                                </li>
                            );
                        })}

                        {results.length === 0 && (
                            <li className="country-empty">
                                No {noun} matches “{query.trim()}”. Choose “Other” below.
                            </li>
                        )}

                        {total > MAX_RESULTS && (
                            <li className="country-empty">
                                Showing {MAX_RESULTS} of {total}. Keep typing to narrow down.
                            </li>
                        )}

                        <li className="college-other-row">
                            <button
                                type="button"
                                className={`country-option ${highlight === otherIndex ? 'highlight' : ''} ${isOtherSelected ? 'selected' : ''}`}
                                onMouseEnter={() => setHighlight(otherIndex)}
                                onClick={() => commit(OTHER_OPTION)}
                                role="option"
                                aria-selected={isOtherSelected}
                            >
                                <span>Other (my {noun} isn’t listed)</span>
                                {isOtherSelected && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                            </button>
                        </li>
                    </ul>
                )}
            </div>

            {value && (
                <div className="selection-chips idn-selected">
                    <span className="selection-chip">
                        {value.name}
                        <button
                            type="button"
                            className="selection-chip-x"
                            onClick={() => {
                                onChange(null);
                                setQuery('');
                            }}
                            aria-label={`Remove ${noun}`}
                        >
                            <X size={11} strokeWidth={3} />
                        </button>
                    </span>
                </div>
            )}
        </div>
    );
}

/**
 * Role → subcategories (Level 2) → details (Level 3).
 * Rendered under the role chips in Step 1.
 */
export default function IdentityDetails({ draft, setDraft }) {
    const tree = IDENTITY_TREE[draft.role];
    if (!tree) return null;

    const categories = Object.keys(tree);
    const selectedCats = draft.identityCategories ?? [];
    const details = draft.identityDetails ?? {};

    const toggleCategory = (cat) => {
        setDraft((d) => {
            const current = d.identityCategories ?? [];

            // Clicking the selected one again un-selects it
            if (current.includes(cat)) {
                return { ...d, identityCategories: [], identityDetails: {}, college: null, school: null };
            }

            // Picking a different one replaces the old pick and clears its details
            return { ...d, identityCategories: [cat], identityDetails: {}, college: null, school: null };
        });
    };

    const toggleDetail = (cat, item) => {
        setDraft((d) => {
            const all = d.identityDetails ?? {};
            const list = all[cat] ?? [];
            const next = list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
            return { ...d, identityDetails: { ...all, [cat]: next } };
        });
    };

    const setCollege = (college) => setDraft((d) => ({ ...d, college }));
    const setSchool = (school) => setDraft((d) => ({ ...d, school }));

    return (
        <>
            <motion.div
                className="ob-field idn-block"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: EASE_SMOOTH }}
            >
                <span className="ob-field-label">
                    WHERE DO YOU FIT AS A {draft.role.toUpperCase()}?
                    <span className="ob-field-optional">OPTIONAL</span>
                </span>
                <div className="ob-chip-row" role="group" aria-label="Subcategories">
                    {categories.map((cat) => {
                        const selected = selectedCats.includes(cat);
                        return (
                            <motion.button
                                key={cat}
                                type="button"
                                className={`ob-chip ob-chip-sm ${selected ? 'selected' : ''}`}
                                onClick={() => toggleCategory(cat)}
                                aria-pressed={selected}
                                whileTap={{ scale: 0.98 }}
                            >
                                <span className="chip-check" aria-hidden="true">
                                    {selected && <Check size={11} strokeWidth={3} />}
                                </span>
                                {cat}
                            </motion.button>
                        );
                    })}
                </div>
            </motion.div>

            {categories
                .filter((cat) => selectedCats.includes(cat))
                .map((cat) => {
                    const isStudent = draft.role === 'Student';
                    const isCollege = isStudent && cat === COLLEGE_CATEGORY;
                    const isSchool = isStudent && cat === SCHOOL_CATEGORY;
                    const picked = details[cat] ?? [];

                    let label = cat.toUpperCase();
                    if (isCollege) label = 'SELECT YOUR COLLEGE';
                    if (isSchool) label = 'SELECT YOUR SCHOOL';

                    return (
                        <motion.div
                            key={cat}
                            className="idn-detail"
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.22, ease: EASE_SMOOTH }}
                        >
                            <span className="ob-field-label">{label}</span>

                            {isCollege ? (
                                <div style={{ marginTop: 10 }}>
                                    <NamePicker
                                        value={draft.college}
                                        onChange={setCollege}
                                        list={COLLEGE_LIST}
                                        placeholder="Search your college..."
                                        noun="college"
                                        listId="ob-college-list"
                                    />
                                </div>
                            ) : isSchool ? (
                                <div style={{ marginTop: 10 }}>
                                    <NamePicker
                                        value={draft.school}
                                        onChange={setSchool}
                                        list={SCHOOL_LIST}
                                        placeholder="Search your school..."
                                        noun="school"
                                        listId="ob-school-list"
                                    />
                                </div>
                            ) : (
                                <div className="ob-chip-row" style={{ marginTop: 10 }}>
                                    {tree[cat].map((item) => {
                                        const selected = picked.includes(item);
                                        return (
                                            <motion.button
                                                key={item}
                                                type="button"
                                                className={`ob-chip ob-chip-sm ${selected ? 'selected' : ''}`}
                                                onClick={() => toggleDetail(cat, item)}
                                                aria-pressed={selected}
                                                whileTap={{ scale: 0.98 }}
                                            >
                                                <span className="chip-check" aria-hidden="true">
                                                    {selected && <Check size={11} strokeWidth={3} />}
                                                </span>
                                                {item}
                                            </motion.button>
                                        );
                                    })}
                                </div>
                            )}
                        </motion.div>
                    );
                })}
        </>
    );
}