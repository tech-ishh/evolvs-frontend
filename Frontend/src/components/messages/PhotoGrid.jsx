import React, { useState } from 'react';

const isPhoto = (m) => m?.attachment?.kind === 'image';
const GAP_MS = 2 * 60 * 1000;

// joins photos sent back-to-back by the same person into one grid message
export function groupPhotos(messages) {
  const out = [];
  let prev = null;

  messages.forEach((m) => {
    const last = out[out.length - 1];
    const joins =
      last && isPhoto(prev) && isPhoto(m) && !m.text &&
      prev.sender === m.sender &&
      new Date(m.createdAt) - new Date(prev.createdAt) < GAP_MS &&
      new Date(m.createdAt).toDateString() === new Date(prev.createdAt).toDateString();

    if (joins) {
      out[out.length - 1] = {
        ...m,                       // latest time and tick status
        id: last.id,
        createdAt: last.createdAt,
        text: last.text,
        photos: [...(last.photos || [last.attachment]), m.attachment],
      };
    } else {
      out.push(m);
    }
    prev = m;
  });

  return out;
}

export default function PhotoGrid({ photos, caption }) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? photos : photos.slice(0, 4);
  const more = photos.length - shown.length;

  return (
    <div className="mp-photos">
      <div className={`mp-grid${shown.length === 3 ? ' three' : ''}`}>
        {shown.map((p, i) => (
          more > 0 && i === 3 ? (
            <button key={p.url} type="button" className="mp-tile" onClick={() => setShowAll(true)}>
              <img src={p.url} alt="" />
              <span className="mp-more">{more} More</span>
            </button>
          ) : (
            <a key={p.url} href={p.url} target="_blank" rel="noreferrer" className="mp-tile">
              <img src={p.url} alt={p.name || 'photo'} />
            </a>
          )
        ))}
      </div>
      {caption && <div className="mp-caption">{caption}</div>}
    </div>
  );
}
