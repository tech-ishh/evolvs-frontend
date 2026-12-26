import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Palette, Activity, Sparkles, Mic, Camera } from 'lucide-react';
import SkillNetwork from './SkillNetwork';
import SkillConnections from './SkillConnections';
import SkillCategory from './SkillCategory';
import SkillSynergyCard from './SkillSynergyCard';
import SocialReaction from './SocialReaction';
import FollowerCounter from './FollowerCounter';
import { useParallaxMouse } from './useParallaxMouse';

const SKILL_ITEMS = [
  { id: 'art', title: 'Art & Design', subtitle: 'Learn • Share • Grow', icon: <Palette size={16} />, desktopPos: { left: '3%', top: '23%' } },
  { id: 'fitness', title: 'Fitness & Health', subtitle: 'Learn • Share • Grow', icon: <Activity size={16} />, desktopPos: { left: '20%', top: '10%' } },
  { id: 'social', title: 'Psychology', subtitle: 'Learn • Share • Grow', icon: <Sparkles size={16} />, desktopPos: { left: '50%', top: '2%', transform: 'translateX(-50%)' } },
  { id: 'audio', title: 'Philosophy', subtitle: 'Learn • Share • Grow', icon: <Mic size={16} />, desktopPos: { right: '20%', top: '10%' } },
  { id: 'photo', title: 'Photography', subtitle: 'Learn • Share • Grow', icon: <Camera size={16} />, desktopPos: { right: '3%', top: '23%' } },
];

const DISCOVERY_CYCLE = ['art', 'photo', 'audio', 'fitness', 'social'];

/* iOS pinch-zoom detector: zoom vakhte heavy animations pause kare */
function useIsZoomed() {
  const [zoomed, setZoomed] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    let t;
    const check = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const z = vv.scale > 1.05;
        setZoomed((p) => (p === z ? p : z));
        document.documentElement.classList.toggle('is-zoomed', z);
      }, 150);
    };
    vv.addEventListener('resize', check);
    return () => {
      clearTimeout(t);
      vv.removeEventListener('resize', check);
    };
  }, []);
  return zoomed;
}

export default function HeroIllustration() {
  const containerRef = useRef(null);
  const isInView = useInView(containerRef, { once: true, amount: 0.2 });
  const parallax = useParallaxMouse(containerRef);
  const isZoomed = useIsZoomed();

  const DESIGN_W = 1020;
  const DESIGN_H = 530;
  const MOBILE_VISIBLE_W = 840; // smaller number = bigger animation
  const [isMobile, setIsMobile] = useState(false);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const mobile = window.matchMedia('(max-width: 640px)').matches;
        const next = mobile ? el.clientWidth / MOBILE_VISIBLE_W : 1;
        setIsMobile((p) => (p === mobile ? p : mobile));
        setScale((p) => (Math.abs(p - next) < 0.001 ? p : next));
      });
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  const [activeSkill, setActiveSkill] = useState(null);
  const [userHoveredSkill, setUserHoveredSkill] = useState(null);
  const hoverRef = useRef(null);
  hoverRef.current = userHoveredSkill;

  useEffect(() => {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isTouch = window.matchMedia && window.matchMedia('(hover: none)').matches;

    // Zoomed / touch / reduced-motion => discovery cycle band
    if (prefersReduced || isTouch || isZoomed) {
      setActiveSkill(null);
      return;
    }

    let cycleIndex = 0;
    let resetTimer;
    const interval = setInterval(() => {
      if (hoverRef.current) return;
      const next = DISCOVERY_CYCLE[cycleIndex % DISCOVERY_CYCLE.length];
      cycleIndex++;
      setActiveSkill(next);
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        if (!hoverRef.current) setActiveSkill(null);
      }, 3000);
    }, 7000);

    return () => {
      clearInterval(interval);
      clearTimeout(resetTimer);
    };
  }, [isZoomed]);

  const handleSkillHoverStart = (id) => {
    setUserHoveredSkill(id);
    setActiveSkill(id);
  };
  const handleSkillHoverEnd = () => {
    setUserHoveredSkill(null);
    setActiveSkill(null);
  };
  const lite = isMobile || isZoomed;

  const layerStyle = (layer) =>
    lite ? undefined : { transform: `translate3d(${layer.x}px, ${layer.y}px, 0)` };
  if (isMobile) {
    return (
      <motion.div
        ref={containerRef}
        className="hero-skill-system hero-mobile"
        role="region"
        aria-label="Skill Network"
      >
        <div className="m-skills">
          {SKILL_ITEMS.map((item) => (
            <SkillCategory
              key={item.id}
              id={item.id}
              title={item.title}
              icon={item.icon}
              isActive={activeSkill === item.id}
              onHoverStart={() => handleSkillHoverStart(item.id)}
              onHoverEnd={handleSkillHoverEnd}
            />
          ))}
        </div>

        <SkillSynergyCard />

        <div className="m-stats">
          <FollowerCounter />
          <SocialReaction />
        </div>

        <style>{`
          .hero-mobile {
            width: 100%;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 20px;
            padding-top: 8px;
          }

          .hero-mobile .m-skills {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 8px;
  width: 100%;
}

.hero-mobile .skill-category-badge {
  width: 100%;
  min-height: 48px;
  padding: 6px 8px;
  border-radius: 999px;
}

.hero-mobile .skill-badge-inner { gap: 6px; }

.hero-mobile .skill-icon-wrapper {
  width: 28px;
  height: 28px;
}

.hero-mobile .skill-badge-title {
  font-size: 14px;
  line-height: 1.2;
  white-space: normal; /* long names can use two lines */
}

/* 5th button: centered on its own row */
.hero-mobile .m-skills > :last-child:nth-child(odd) {
  grid-column: 1 / -1;
  justify-self: center;
  width: calc(50% - 4px);
}

          .hero-mobile .skill-synergy-card {
            width: 90%;
            max-width: 320px;
            padding: 18px;
            gap: 14px;
            border-radius: 24px;
          }
          .hero-mobile .synergy-header-title { font-size: 17px; }
          .hero-mobile .synergy-network-visual { padding: 12px; gap: 24px; }
          .hero-mobile .micro-node-name { font-size: 15px; }
          .hero-mobile .micro-node,
          .hero-mobile .synergy-tab-btn { height: 44px; }
          .hero-mobile .synergy-tab-btn { font-size: 15px; }
          .hero-mobile .center-sparkle-disc { width: 40px; height: 40px; }
          .hero-mobile .synergy-action-btn {
            font-size: 16px;
            padding: 13px;
            border-radius: 12px;
          }

          .hero-mobile .m-stats {
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            gap: 12px;
          }
        `}</style>
      </motion.div>
    );
  }
  return (
    <motion.div
      ref={containerRef}
      className="hero-skill-system"
      role="region"
      aria-label="Skill Network Ecosystem Visualization"
      initial="hidden"
      animate={isInView ? 'visible' : 'hidden'}
    >
      <div className="hero-stage-scaler" style={isMobile ? { height: DESIGN_H * scale } : undefined}>
        <div
          className="hero-desktop-stage"
          style={
            isMobile
              ? {
                width: DESIGN_W,
                height: DESIGN_H,
                aspectRatio: 'auto',
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
                left: '50%',
                marginLeft: -(DESIGN_W / 2) * scale,
              }
              : undefined
          }
        >
          <div
            className="stage-svg-wrapper"
            style={layerStyle(parallax.layer3)}
          >
            <svg
              className="hero-main-svg"
              viewBox="0 0 1020 540"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              <SkillNetwork activeSkill={activeSkill} />
              <SkillConnections activeSkill={activeSkill} paused={isZoomed || isMobile} />
            </svg>
          </div>

          <div
            className="stage-center-card-anchor"
            style={{
              transform: lite
                ? 'translate(-50%, -50%)'
                : `translate3d(calc(-50% + ${parallax.layer4.x}px), calc(-50% + ${parallax.layer4.y}px), 0)`,
            }}
          >
            <SkillSynergyCard
              onCardHover={(hovered) => {
                if (hovered && !userHoveredSkill) setActiveSkill('social');
                else if (!hovered && !userHoveredSkill) setActiveSkill(null);
              }}
            />
          </div>

          <div
            className="stage-labels-layer"
            style={layerStyle(parallax.layer2)}
          >
            {SKILL_ITEMS.map((item) => (
              <div
                key={item.id}
                className={`stage-label-anchor stage-label-${item.id}`}
                style={{ position: 'absolute', ...item.desktopPos, zIndex: 30 }}
              >
                <SkillCategory
                  id={item.id}
                  title={item.title}
                  subtitle={item.subtitle}
                  icon={item.icon}
                  isActive={activeSkill === item.id}
                  onHoverStart={() => handleSkillHoverStart(item.id)}
                  onHoverEnd={handleSkillHoverEnd}
                />
              </div>
            ))}
          </div>

          <div
            className="stage-social-layer"
            style={layerStyle(parallax.layer5)}
          >
            <div className="stage-reaction-anchor stage-reaction-left"><FollowerCounter /></div>
            <div className="stage-reaction-anchor stage-reaction-right"><SocialReaction /></div>
          </div>
        </div>
      </div>

      <style>{`
        .hero-skill-system { width: 100%; max-width: 1060px; margin: 0 auto; position: relative; }
        .hero-stage-scaler { width: 100%; position: relative; }
        .hero-desktop-stage { position: relative; width: 100%; aspect-ratio: 1020 / 530; display: block; }

        /* ❌ will-change: transform REMOVED (iOS zoom memory crash) */
        .stage-svg-wrapper { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
        .hero-main-svg { width: 100%; height: 100%; overflow: visible; display: block; }
        .stage-center-card-anchor { position: absolute; left: 54%; top: 50%; z-index: 25; pointer-events: auto; }
        .stage-labels-layer { position: absolute; inset: 0; pointer-events: none; z-index: 30; margin-bottom: 10px; }
        .stage-label-anchor { pointer-events: auto; }
        .stage-social-layer { position: absolute; inset: 0; pointer-events: none; z-index: 35; }
        .stage-reaction-anchor { position: absolute; pointer-events: auto; }
        .stage-reaction-left  { left: 4%;  bottom: 24%; }
        .stage-reaction-right { right: 4%; bottom: 24%; }

        /* Zoom vakhte badhi CSS infinite animations pause */
        .is-zoomed *, .is-zoomed *::before, .is-zoomed *::after {
          animation-play-state: paused !important;
        }

        @media (max-width: 1024px) and (min-width: 641px) {
          .stage-label-art     { left: 1% !important;  top: 20% !important; }
          .stage-label-fitness { left: 16% !important; top: 6% !important; }
          .stage-label-audio   { right: 16% !important; top: 6% !important; }
          .stage-label-photo   { right: 1% !important;  top: 20% !important; }
          .stage-reaction-left  { left: 2%;  bottom: 18%; }
          .stage-reaction-right { right: 2%; bottom: 18%; }
        }
  
        }
      `}</style>
    </motion.div>
  );
}