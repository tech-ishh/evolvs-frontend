import { useEffect, useState } from 'react';
import { Palette, Code2, Camera, Mic, Brain, PenLine, Activity } from 'lucide-react';
import './SkillLoader.css';

const ICONS = [Palette, Code2, Camera, Mic, Brain, PenLine, Activity];

export default function SkillLoader({
  label = 'Loading...',
  size = 'md',          // 'sm' | 'md' | 'lg'
  fullPage = false,
  delay = 200,          // ms; avoids a flash when data loads very fast
}) {
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(delay === 0);

  useEffect(() => {
    if (delay === 0) return undefined;
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  useEffect(() => {
    const t = setInterval(() => setActive((i) => (i + 1) % ICONS.length), 450);
    return () => clearInterval(t);
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`sl sl-${size} ${fullPage ? 'sl-full' : ''}`}
      role="status"
      aria-live="polite"
    >
      <div className="sl-row" aria-hidden="true">
        {ICONS.map((Icon, i) => (
          <span key={i} className={`sl-icon ${i === active ? 'on' : ''}`}>
            <Icon size={size === 'sm' ? 16 : size === 'lg' ? 28 : 22} />
          </span>
        ))}
      </div>
      {label && <p className="sl-label">{label}</p>}
    </div>
  );
}