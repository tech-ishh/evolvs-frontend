import React, { useEffect, useRef, useState } from 'react';
import {
  Layers, Plus, ChevronLeft, ChevronRight, Check, X, Trash2, Pencil,
} from 'lucide-react';
import { seriesService } from '../../services/seriesService.js';
import './SeriesPicker.css';

/**
 * value:    null | { seriesId, seriesName, partNumber }
 * onChange: (value | null) => void
 */
export default function SeriesPicker({ value, onChange, onPick, defaultOpen = false, hideTrigger = false, onClose }) {
  const [open, setOpen] = useState(defaultOpen);
  const [seriesList, setSeriesList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [activeSeries, setActiveSeries] = useState(null);

  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);

  // edit / remove post inside series
  const [editingId, setEditingId] = useState(null);
  const [editCaption, setEditCaption] = useState('');
  const [busy, setBusy] = useState(false);

  const boxRef = useRef(null);

  const loadSeries = async () => {
    const list = await seriesService.getMySeries();
    setSeriesList(list);
    // open series ne fresh data sathe sync rakho
    setActiveSeries((cur) => (cur ? list.find((s) => s.id === cur.id) || null : cur));
    return list;
  };

  // Panel khule tyare series load
  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError('');
      try {
        await loadSeries();
      } catch (err) {
        if (!cancelled) setError(err.message || 'Could not load your series.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Outside click / Escape
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) closePanel();
    };
    const onKey = (e) => { if (e.key === 'Escape') closePanel(); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const closePanel = () => {
    setOpen(false);
    setActiveSeries(null);
    setCreating(false);
    setNewName('');
    setEditingId(null);
    setEditCaption('');
    setError('');
    onClose?.();
  };

  const togglePanel = () => {
    if (open) {
      closePanel();
    } else {
      const current = value ? seriesList.find((s) => s.id === value.seriesId) : null;
      setActiveSeries(current || null);
      setOpen(true);
    }
  };

  // ── Create series ──
  const handleCreate = async () => {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const created = await seriesService.createSeries(newName);
      setSeriesList((prev) => [created, ...prev]);
      setCreating(false);
      setNewName('');
      setActiveSeries(created);
    } catch (err) {
      setError(err.message || 'Could not create the series.');
    } finally {
      setSaving(false);
    }
  };

  // ── Delete series ──
  const handleDeleteSeries = async (s) => {
    if (busy) return;
    if (!window.confirm(`Delete series "${s.name}"? Its posts will stay, only the series is removed.`)) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      await seriesService.deleteSeries(s.id);
      setSeriesList((prev) => prev.filter((x) => x.id !== s.id));
      if (value?.seriesId === s.id) onChange?.(null);
      if (activeSeries?.id === s.id) setActiveSeries(null);
    } catch (err) {
      setError(err.message || 'Could not delete the series.');
    } finally {
      setBusy(false);
    }
  };

  // ── Update caption of post inside series ──
  const startEdit = (part) => {
    setEditingId(part.postId);
    setEditCaption(part.caption || '');
    setError('');
  };

  const handleSaveCaption = async (part) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await seriesService.updatePostInSeries(activeSeries.id, part.postId, editCaption);
      await loadSeries();
      setEditingId(null);
      setEditCaption('');
    } catch (err) {
      setError(err.message || 'Could not update the post.');
    } finally {
      setBusy(false);
    }
  };

  // ── Remove post from series ──
  const handleRemovePart = async (part) => {
    if (busy) return;
    if (!window.confirm(`Remove Part ${part.number} from this series?`)) return;
    setBusy(true);
    setError('');
    try {
      await seriesService.removePostFromSeries(activeSeries.id, part.postId);
      await loadSeries();
      // part numbers badli jay, etle selected next part reset
      if (value?.seriesId === activeSeries.id) onChange?.(null);
    } catch (err) {
      setError(err.message || 'Could not remove the post.');
    } finally {
      setBusy(false);
    }
  };

  const selectPart = (series, partNumber) => {
    if (onPick) {
      onPick(series, partNumber);   // existing post add karva mate
      return;
    }
    onChange?.({ seriesId: series.id, seriesName: series.name, partNumber });
    closePanel();
  };

  // ── Parts view helpers ──
  const parts = activeSeries ? activeSeries.parts : [];
  const nextNumber = parts.length + 1;
  const isChosenHere = value && activeSeries && value.seriesId === activeSeries.id;

  return (
    <div className="sp-wrap" ref={boxRef}>
      {!hideTrigger && (
        <div className={`sp-trigger-row ${value ? 'has-value' : ''}`}>
          <button
            type="button"
            className={`hp-composer-type-btn sp-trigger ${value ? 'active' : ''}`}
            onClick={togglePanel}
            aria-haspopup="dialog"
            aria-expanded={open}
            style={{ fontSize: '14px' }}
          >
            <Layers size={22} aria-hidden="true" />
            {value ? (
              <span className="sp-trigger-label">
                {value.seriesName} <span className="sp-trigger-part">Part {value.partNumber}</span>
              </span>
            ) : (
              'All Series'
            )}
          </button>

          {value && (
            <button
              type="button"
              className="sp-clear"
              onClick={() => onChange?.(null)}
              aria-label="Remove series from this post"
            >
              <X size={14} />
            </button>
          )}
        </div>
      )}
      {open && (
        <div className="sp-panel" role="dialog" aria-label="Choose a series">
          {/* ───────── LIST VIEW ───────── */}
          {!activeSeries && (
            <>
              <div className="sp-head">
                <h3 className="sp-title">Your series</h3>
                <button type="button" className="sp-icon-btn" onClick={closePanel} aria-label="Close">
                  <X size={16} />
                </button>
              </div>

              {loading ? (
                <p className="sp-note">Loading your series...</p>
              ) : (
                <>
                  {seriesList.length === 0 && !creating && (
                    <p className="sp-note">No series yet. Create one to post videos in parts.</p>
                  )}

                  {seriesList.length > 0 && (
                    <ul className="sp-list">
                      {seriesList.map((s) => (
                        <li key={s.id} className="sp-list-item">
                          <button
                            type="button"
                            className={`sp-series-row ${value?.seriesId === s.id ? 'selected' : ''}`}
                            onClick={() => setActiveSeries(s)}
                          >
                            <span className="sp-series-name">{s.name}</span>
                            <span className="sp-series-count">
                              {s.parts.length} {s.parts.length === 1 ? 'part' : 'parts'}
                            </span>
                            <ChevronRight size={16} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="sp-icon-btn sp-danger"
                            onClick={() => handleDeleteSeries(s)}
                            disabled={busy}
                            aria-label={`Delete series ${s.name}`}
                            title="Delete series"
                          >
                            <Trash2 size={15} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {creating ? (
                    <div className="sp-create">
                      <input
                        type="text"
                        className="sp-input"
                        placeholder="Series name, e.g. React basics"
                        value={newName}
                        maxLength={60}
                        autoFocus
                        onChange={(e) => { setNewName(e.target.value); setError(''); }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') { e.preventDefault(); handleCreate(); }
                        }}
                      />
                      <div className="sp-create-actions">
                        <button
                          type="button"
                          className="sp-btn-ghost"
                          onClick={() => { setCreating(false); setNewName(''); setError(''); }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="sp-btn-primary"
                          onClick={handleCreate}
                          disabled={saving || !newName.trim()}
                        >
                          {saving ? 'Creating...' : 'Create series'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button type="button" className="sp-new-btn" onClick={() => setCreating(true)}>
                      <Plus size={16} aria-hidden="true" /> New series
                    </button>
                  )}
                </>
              )}
            </>
          )}

          {/* ───────── PARTS VIEW ───────── */}
          {activeSeries && (
            <>
              <div className="sp-head">
                <button
                  type="button"
                  className="sp-icon-btn"
                  onClick={() => { setActiveSeries(null); setEditingId(null); setError(''); }}
                  aria-label="Back to all series"
                >
                  <ChevronLeft size={18} />
                </button>
                <h3 className="sp-title sp-title-grow">{activeSeries.name}</h3>
                <button type="button" className="sp-icon-btn" onClick={closePanel} aria-label="Close">
                  <X size={16} />
                </button>
              </div>

              <p className="sp-note">
                {parts.length
                  ? 'Posted parts are marked. Tap + to post the next part.'
                  : 'Tap + to post Part 1.'}
              </p>

              <div className="sp-parts">
                {parts.map((p) => (
                  <span key={p.postId} className="sp-part posted" title="Already posted">
                    <Check size={12} aria-hidden="true" /> {p.number}
                  </span>
                ))}

                {isChosenHere ? (
                  <button
                    type="button"
                    className="sp-part selected"
                    onClick={() => onChange?.(null)}
                    aria-label={`Part ${value.partNumber} selected. Tap to unselect`}
                  >
                    {value.partNumber}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="sp-part add"
                    onClick={() => selectPart(activeSeries, nextNumber)}
                    aria-label={`Add part ${nextNumber}`}
                    title={`Add part ${nextNumber}`}
                  >
                    <Plus size={14} aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Posts inside this series: update / remove */}
              {parts.length > 0 && (
                <ul className="sp-post-list">
                  {parts.map((p) => (
                    <li key={p.postId} className="sp-post-row">
                      <span className="sp-post-num">Part {p.number}</span>

                      {editingId === p.postId ? (
                        <>
                          <input
                            type="text"
                            className="sp-input"
                            value={editCaption}
                            onChange={(e) => setEditCaption(e.target.value)}
                            maxLength={2200}
                            autoFocus
                          />
                          <div className="sp-create-actions">
                            <button
                              type="button"
                              className="sp-btn-ghost"
                              onClick={() => setEditingId(null)}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              className="sp-btn-primary"
                              onClick={() => handleSaveCaption(p)}
                              disabled={busy || !editCaption.trim()}
                            >
                              {busy ? 'Saving...' : 'Save'}
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <span className="sp-post-caption">{p.caption || '(no caption)'}</span>
                          <button
                            type="button"
                            className="sp-icon-btn"
                            onClick={() => startEdit(p)}
                            aria-label={`Edit caption of part ${p.number}`}
                            title="Edit caption"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="sp-icon-btn sp-danger"
                            onClick={() => handleRemovePart(p)}
                            disabled={busy}
                            aria-label={`Remove part ${p.number}`}
                            title="Remove from series"
                          >
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {error && <p className="sp-error" role="alert">{error}</p>}
        </div>
      )}
    </div>
  );
} 