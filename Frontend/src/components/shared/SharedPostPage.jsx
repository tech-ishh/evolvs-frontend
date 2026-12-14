import React, { useEffect, useState } from 'react';
import { FileText, Heart, Sparkles, CheckCircle2 } from 'lucide-react';
import { homePostService } from '../../services/homePostService.js';
import { authService } from '../../services/authService.js';
import { navigate } from '../../utils/navigate.js';

const fmt = (n = 0) => {
  const v = Number(n) || 0;
  return v >= 1000 ? `${(v / 1000).toFixed(1).replace('.0', '')}K` : String(v);
};

const CSS = `
.sh-page{min-height:100vh;background:#f4f3fa;padding:16px;display:flex;justify-content:center;align-items:flex-start;font-family:inherit;color:#17102b}
.sh-card{width:100%;max-width:520px;background:#fff;border:1px solid #e8e4f0;border-radius:18px;overflow:hidden;margin-top:12px}
.sh-head{display:flex;align-items:center;gap:10px;padding:14px 16px}
.sh-avatar{width:42px;height:42px;border-radius:50%;object-fit:cover;background:#aa45f5;flex-shrink:0}
.sh-avatar-fb{display:inline-flex;align-items:center;justify-content:center;color:#fff;font-weight:700}
.sh-who{display:flex;flex-direction:column;line-height:1.25;min-width:0}
.sh-who strong{font-size:15px}
.sh-who span{font-size:12px;color:#8b7aa3}
.sh-media{display:block;width:100%;max-height:75vh;object-fit:contain;background:#000}
.sh-img{background:#f4f3fa}
.sh-doc{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:36px 20px;background:linear-gradient(180deg,#faf7ff,#f1e9ff)}
.sh-doc-icon{width:76px;height:76px;border-radius:20px;background:#fff;color:#aa45f5;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(170,69,245,.18)}
.sh-doc h3{margin:6px 0 0;font-size:16px;word-break:break-word}
.sh-doc a{margin-top:6px;padding:10px 18px;border-radius:10px;background:#aa45f5;color:#fff;font-weight:600;font-size:14px;text-decoration:none}
.sh-body{padding:14px 16px 4px}
.sh-title{margin:0 0 6px;font-size:18px}
.sh-caption{margin:0;font-size:15px;line-height:1.55;word-break:break-word;white-space:pre-wrap}
.sh-skills{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px 0}
.sh-skills span{font-size:12px;font-weight:600;color:#aa45f5;background:rgba(170,69,245,.1);padding:4px 10px;border-radius:999px}
.sh-stats{display:flex;gap:18px;padding:14px 16px;font-size:14px;font-weight:600;color:#4a4260}
.sh-stats span{display:inline-flex;align-items:center;gap:6px}
.sh-cta{display:flex;gap:10px;padding:4px 16px 18px}
.sh-btn{flex:1;padding:12px;border-radius:12px;border:1.5px solid #e0daee;background:#fff;color:#17102b;font-weight:700;font-size:14px;cursor:pointer}
.sh-btn.primary{background:#aa45f5;border-color:#aa45f5;color:#fff}
.sh-state{margin:80px auto;text-align:center;color:#6b6480;font-size:15px}
.sh-state .sh-btn{max-width:220px;margin:14px auto 0;display:block}
`;

export default function SharedPostPage({ token }) {
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const loggedIn = Boolean(authService.getCurrentUser());

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setPost(null);
    homePostService
      .getSharedPost(token)
      .then((d) => { if (!cancelled) setPost(d); })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [token]);

  useEffect(() => {
    if (post) document.title = `${post.user?.name || 'EVOLV member'} on EVOLV`;
  }, [post]);

  if (loading) {
    return (
      <div className="sh-page"><style>{CSS}</style>
        <div className="sh-state">Loading post…</div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="sh-page"><style>{CSS}</style>
        <div className="sh-state">
          <p>{error || 'This post is not available.'}</p>
          <button className="sh-btn primary" onClick={() => navigate('/')}>Go to EVOLV</button>
        </div>
      </div>
    );
  }

  const user = post.user || {};
  const name = user.name || 'EVOLV member';
  const media = Array.isArray(post.media) ? post.media[0] : null;
  const type = String(media?.mediaType || post.postType || '').toUpperCase();
  const skills = (post.skills || []).map((s) => s.skillName ?? s.name).filter(Boolean);
  const counts = post.reactionCounts || {};
  const when = post.publishedAt ? new Date(post.publishedAt).toLocaleDateString() : '';
  const docName = media?.metadata?.originalName || post.caption || 'Document';

  return (
    <div className="sh-page">
      <style>{CSS}</style>
      <article className="sh-card">
        <div className="sh-head">
          {user.avatarUrl ? (
            <img className="sh-avatar" src={user.avatarUrl} alt={name} />
          ) : (
            <span className="sh-avatar sh-avatar-fb">{name[0]?.toUpperCase()}</span>
          )}
          <div className="sh-who">
            <strong>{name}</strong>
            {when && <span>{when}</span>}
          </div>
        </div>

        {media?.mediaUrl && type.includes('VIDEO') ? (
          <video className="sh-media" src={media.mediaUrl} poster={media.thumbnailUrl || undefined} controls playsInline />
        ) : media?.mediaUrl && type.includes('DOCUMENT') ? (
          <div className="sh-doc">
            <span className="sh-doc-icon"><FileText size={38} /></span>
            <h3>{docName}</h3>
            <a href={media.mediaUrl} target="_blank" rel="noopener noreferrer">Open document</a>
          </div>
        ) : media?.mediaUrl ? (
          <img className="sh-media sh-img" src={media.mediaUrl} alt={post.caption || 'Post'} />
        ) : null}

        {(post.title || post.caption || post.content) && (
          <div className="sh-body">
            {post.title && <h2 className="sh-title">{post.title}</h2>}
            {post.caption && <p className="sh-caption">{post.caption}</p>}
            {post.content && <p className="sh-caption">{post.content}</p>}
          </div>
        )}

        {skills.length > 0 && (
          <div className="sh-skills">{skills.map((s) => <span key={s}>{s}</span>)}</div>
        )}

        <div className="sh-stats">
          <span><Heart size={16} /> {fmt(counts.APPRECIATE)}</span>
          <span><Sparkles size={16} /> {fmt(counts.HELPFUL)}</span>
          <span><CheckCircle2 size={16} /> {fmt(post.learningCount)}</span>
        </div>

        <div className="sh-cta">
          {loggedIn ? (
            <button className="sh-btn primary" onClick={() => navigate('/home')}>Open EVOLV</button>
          ) : (
            <>
              <button className="sh-btn primary" onClick={() => navigate('/signup')}>Join EVOLV</button>
              <button className="sh-btn" onClick={() => navigate('/login')}>Log in</button>
            </>
          )}
        </div>
      </article>
    </div>
  );
}