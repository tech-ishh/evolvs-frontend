const add = (url, t) =>
  typeof url === 'string' && url.includes('/upload/') && !url.includes('/raw/')
    ? url.replace('/upload/', `/upload/${t}/`)
    : url;

export const imageSrc = (url, w = 720) => add(url, `f_auto,q_auto,c_limit,w_${w}`);

export const videoSrc = (url) => {
  const out = add(url, 'f_mp4,vc_h264,q_auto,c_limit,w_720');
  return out === url ? url : out.replace(/\.(mov|webm)(?=$|\?|#)/i, '.mp4');
};

export const videoPoster = (url, w = 720) => {
  if (!url?.includes('/upload/')) return undefined;
  return add(url.split('#')[0], `so_0,f_jpg,q_auto,c_limit,w_${w}`)
    .replace(/\.(mp4|mov|webm)(?=$|\?)/i, '.jpg');
};

// Background data ne existing posts ma umere
export const mergeById = (prev, next) => {
  const map = new Map(next.map((p) => [String(p.id), p]));
  return prev.map((p) => ({ ...p, ...map.get(String(p.id)) }));
};