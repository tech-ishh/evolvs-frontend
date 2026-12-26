import React from 'react';
import {
  Palette, Activity, Sparkles, Mic, Camera, Atom, Code2, Bot,
  Terminal, ShieldCheck,
} from 'lucide-react';

const ROWS = [
  [
    ['Art & Design', Palette],
    ['Physics', Atom],
    ['JavaScript', Code2],
    ['Photography', Camera],
    ['AI/ML', Bot],
  ],
  [
    ['Fitness & Health', Activity],
    ['Python', Terminal],
    ['Psychology', Sparkles],
    ['Philosophy', Mic],
    ['Cybersecurity', ShieldCheck],
  ],
];

export default function MobileSkillMarquee() {
  return (
    <div className="sm-wrap">
      <p className="sm-title">Explore skills</p>

      {ROWS.map((row, i) => (
        <div className="sm-row" key={i}>
          <div className={`sm-track ${i % 2 ? 'sm-reverse' : ''}`}>
            {/* list is repeated twice for a seamless loop */}
            {[0, 1].map((copy) => (
              <ul className="sm-group" key={copy} aria-hidden={copy === 1}>
                {row.map(([name, Icon]) => (
                  <li className="sm-chip" key={name}>
                    <Icon size={16} aria-hidden="true" />
                    <span>{name}</span>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      ))}

      <style>{`
        .sm-wrap { width: 100%; }
        .sm-title {
          margin: 0 0 8px;
          text-align: center;
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.85);
        }
        .sm-row {
          overflow: hidden;
          padding: 5px 0;
          -webkit-mask-image: linear-gradient(to right, transparent, #000 14%, #000 86%, transparent);
          mask-image: linear-gradient(to right, transparent, #000 14%, #000 86%, transparent);
        }
        .sm-track {
          display: flex;
          width: max-content;
          animation: sm-scroll 32s linear infinite;
        }
        .sm-reverse { animation-direction: reverse; }
        .sm-group {
          display: flex;
          gap: 10px;
          margin: 0;
          padding: 0 10px 0 0;
          list-style: none;
        }
        .sm-chip {
          display: flex;
          align-items: center;
          gap: 7px;
          height: 40px;
          padding: 0 16px;
          border-radius: 999px;
          background: #fff;
          color: #1A0A2E;
          font-size: 14px;
          font-weight: 600;
          white-space: nowrap;
        }
        .sm-chip svg { color: #8B2FD8; }
        @keyframes sm-scroll {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
        @media (prefers-reduced-motion: reduce) {
          .sm-row { overflow-x: auto; }
          .sm-track { animation: none; }
        }
      `}</style>
    </div>
  );
}