import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export default function VideoModal({ isOpen, onClose, videoSrc, title = 'See how Evolvs works' }) {
    useEffect(() => {
        if (!isOpen) return;

        const handleEsc = (e) => {
            if (e.key === 'Escape') onClose();
        };

        document.addEventListener('keydown', handleEsc);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', handleEsc);
            document.body.style.overflow = prevOverflow;
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return createPortal(
        <div
            className="vm-overlay"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label={title}
        >
            <div className="vm-card" onClick={(e) => e.stopPropagation()}>
                <div className="vm-header">
                    <span className="vm-title">
                        <span className="vm-dot" />
                        {title}
                    </span>
                    <button className="vm-close" onClick={onClose} aria-label="Close video">
                        <X size={18} strokeWidth={3} />
                    </button>
                </div>

                <div className="vm-frame">
                    <video
                        className="vm-video"
                        src={videoSrc}
                        controls
                        autoPlay
                        playsInline
                        controlsList="nodownload noplaybackrate noremoteplayback"
                        disablePictureInPicture
                        onContextMenu={(e) => e.preventDefault()}
                    />
                </div>
            </div>

            <style>{`
            .vm-video::-webkit-media-controls-overflow-button {
             display: none;
            }
        .vm-overlay {
          position: fixed;
          inset: 0;
          z-index: 99999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(30, 6, 56, 0.72);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          animation: vmFade 220ms ease both;
        }

        .vm-card {
          width: min(920px, 100%);
          background: #fff;
          border: 3px solid #09030f;
          border-radius: 28px;
          box-shadow: 8px 8px 0 #09030f;
          overflow: hidden;
          animation: vmPop 280ms cubic-bezier(0.2, 0.9, 0.3, 1.2) both;
        }

        .vm-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 14px 12px 20px;
          border-bottom: 3px solid #09030f;
          background: #fff;
        }

        .vm-title {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          font-weight: 800;
          font-size: 1rem;
          color: #09030f;
          letter-spacing: -0.01em;
        }

        .vm-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #9b4be8;
          box-shadow: 0 0 0 4px #ecdcfb;
        }

        .vm-close {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border-radius: 12px;
          border: 2px solid #09030f;
          background: #ecdcfb;
          color: #09030f;
          cursor: pointer;
          transition: transform 150ms ease, background 150ms ease;
        }

        .vm-close:hover {
          background: #9b4be8;
          color: #fff;
          transform: rotate(90deg);
        }

        .vm-frame {
          background: #09030f;
          aspect-ratio: 16 / 9;
          max-height: 70vh;
          width: 100%;
        }

        .vm-video {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
          background: #09030f;
        }

        @keyframes vmFade {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes vmPop {
          from { opacity: 0; transform: translateY(18px) scale(0.96); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @media (max-width: 520px) {
          .vm-card { border-radius: 20px; box-shadow: 5px 5px 0 #09030f; }
          .vm-title { font-size: 0.9rem; }
        }
      `}</style>
        </div>,
        document.body
    );
}