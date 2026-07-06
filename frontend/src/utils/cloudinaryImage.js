const UPLOAD_MARKER = '/image/upload/';
const DEFAULT_WIDTHS = [320, 640, 960];
const DEFAULT_SIZES = '(max-width: 768px) 100vw, 400px';

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/api\/?$/, '');

// Cloudinary URLs are already absolute; local-disk URLs (e.g. /uploads/donations/x.jpg)
// are relative to the backend, not the frontend dev server, so prefix them with API_ORIGIN.
export const resolveImageUrl = (url) => (typeof url === 'string' && url.startsWith('http') ? url : `${API_ORIGIN}${url || ''}`);

const isCloudinaryUrl = (url) => typeof url === 'string' && url.includes('res.cloudinary.com') && url.includes(UPLOAD_MARKER);

// Inserts a Cloudinary transformation segment right after `/image/upload/`.
const withTransform = (url, transform) => {
  const idx = url.indexOf(UPLOAD_MARKER) + UPLOAD_MARKER.length;
  return `${url.slice(0, idx)}${transform}/${url.slice(idx)}`;
};

// f_auto + q_auto let Cloudinary pick the best format (WebP/AVIF) and quality
// for the requesting browser; non-Cloudinary URLs are resolved to an absolute
// backend URL and returned unchanged otherwise.
export const getOptimizedSrc = (url, width) => {
  const resolved = resolveImageUrl(url);
  if (!isCloudinaryUrl(resolved)) return resolved;
  return withTransform(resolved, `f_auto,q_auto${width ? `,w_${width}` : ''}`);
};

// Builds src/srcSet/sizes for a responsive <img>. No-op (besides URL resolution)
// for non-Cloudinary URLs (e.g. local /uploads/ disk storage).
export const getResponsiveImageProps = (url, { widths = DEFAULT_WIDTHS, sizes = DEFAULT_SIZES } = {}) => {
  const resolved = resolveImageUrl(url);
  if (!isCloudinaryUrl(resolved)) return { src: resolved };
  return {
    src: getOptimizedSrc(resolved, widths[widths.length - 1]),
    srcSet: widths.map((w) => `${getOptimizedSrc(resolved, w)} ${w}w`).join(', '),
    sizes,
  };
};
