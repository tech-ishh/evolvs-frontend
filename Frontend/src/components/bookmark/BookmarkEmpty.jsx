import React from 'react';
import { Bookmark, ArrowRight } from 'lucide-react';
import './BookmarkEmpty.css';

export default function BookmarkEmpty({ onExplore }) {
  return (
    <section className="bme">
      <div className="bme-text">
        <span className="bme-kicker">
          <Bookmark size={14} fill="currentColor" aria-hidden="true" /> Your Bookmarks
        </span>
        <h1>Nothing saved <span>just yet</span></h1>
        <p>
          Tap the bookmark icon on any post and it will wait for you here,
          ready whenever you want to learn it again.
        </p>
        <button type="button" onClick={onExplore}>
          Explore posts <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>

      <svg className="bme-art" viewBox="0 0 320 260" aria-hidden="true">
        <ellipse cx="160" cy="232" rx="130" ry="14" fill="#efe6fd" />
        <g stroke="#2d1b4e" strokeWidth="2.5" strokeLinejoin="round">
          <rect x="38" y="62" width="150" height="150" rx="16" fill="#e6d6ff" transform="rotate(-9 113 137)" />
          <rect x="98" y="46" width="168" height="176" rx="18" fill="#fff" />
          <circle cx="128" cy="78" r="13" fill="#c4a1ff" />
          <rect x="118" y="108" width="128" height="66" rx="10" fill="#f5efff" />
          <path d="M126 166l32-34 24 24 20-18 36 28" fill="none" />
          <path d="M224 30h40v78l-20-17-20 17z" fill="#9d4bec" />
        </g>
        <g stroke="#c4a1ff" strokeWidth="5" strokeLinecap="round">
          <path d="M150 74h56M150 86h34M118 192h112M118 206h72" />
          <path d="M48 34v18M39 43h18M286 150v14M279 157h14" />
        </g>
      </svg>
    </section>
  );
}
