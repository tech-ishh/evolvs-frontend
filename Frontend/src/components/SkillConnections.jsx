import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { connectionLineVariants } from './motionVariants';

export default function SkillConnections({ activeSkill = null, paused = false }) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');

  const lines = [
    { id: 'art', d: 'M 190 300 Q 325 240 455 275', delay: 0 },
    { id: 'fitness', d: 'M 330 310 Q 395 280 465 290', delay: 0.1 },
    { id: 'social', d: 'M 430 275 Q 450 265 470 275', delay: 0.05 },
    { id: 'audio', d: 'M 685 305 Q 620 270 555 285', delay: 0.15 },
    { id: 'photo', d: 'M 835 300 Q 700 240 560 275', delay: 0.2 },
    { id: 'art-fitness', d: 'M 195 320 Q 260 345 320 320', delay: 0.25, secondary: true },
    { id: 'audio-photo', d: 'M 700 320 Q 765 345 830 320', delay: 0.3, secondary: true },
  ];

  return (
    <g id="skill-connections-network" aria-hidden="true">
      <defs>
        <linearGradient id={`activeLineGrad-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#AA45F5" />
          <stop offset="50%" stopColor="#D8B4FE" />
          <stop offset="100%" stopColor="#9333EA" />
        </linearGradient>
      </defs>

      {lines.map((line) => {
        const isActive = !!activeSkill && (activeSkill === line.id || line.id.includes(activeSkill));

        return (
          <g key={line.id}>
            <motion.path
              d={line.d}
              fill="none"
              stroke={isActive ? `url(#activeLineGrad-${uid})` : '#C084FC'}
              strokeWidth={isActive ? 2.5 : line.secondary ? 1.4 : 1.8}
              strokeDasharray={isActive ? undefined : '5 6'}
              strokeOpacity={isActive ? 0.95 : line.secondary ? 0.35 : 0.55}
              strokeLinecap="round"
              variants={connectionLineVariants}
              custom={line.delay}
              initial="hidden"
              animate="visible"
            />

            {/* Safari-safe moving dot (SMIL). Zoom / mobile par band. */}
            {isActive && !paused && (
              <circle r="3.5" fill="#AA45F5">
                <animateMotion dur="2.2s" repeatCount="indefinite" path={line.d} />
              </circle>
            )}
          </g>
        );
      })}
    </g>
  );
}