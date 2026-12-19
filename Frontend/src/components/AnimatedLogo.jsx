import React from 'react';

/**
 * AnimatedLogo: navbar ma centered logo.
 */
export default function AnimatedLogo({ className = '' }) {
  return (
    <>
      <a href="/" className={`logo ${className}`} aria-label="Evolvs home">
        <img src="/logo-remove.png" alt="Evolvs" />
      </a>

      <style>{`
        .logo {
          display: flex;
          align-items: center;
          justify-content: center;
          text-decoration: none;
          line-height: 0;
          cursor: pointer;
        }

        .logo img {
          width: 170px;          /* desktop */
          height: auto;
          display: block;
          transition: transform 200ms cubic-bezier(0.16, 1, 0.3, 1);
        }

        .logo:hover img {
          transform: scale(1.03);
        }

        /* Tablet */
        @media (max-width: 1024px) {
          .logo img { width: 140px; }
        }

        /* Mobile */
        @media (max-width: 768px) {
          .logo img { width: 115px; }
        }

        /* Small mobile */
        @media (max-width: 390px) {
          .logo img { width: 100px; }
        }
      `}</style>
    </>
  );
}