import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { getResponsiveImageProps } from '../../utils/cloudinaryImage';

/**
 * Drop-in <img> replacement: lazy-loads, shows a shimmering skeleton until the
 * image decodes, and falls back to an icon if it fails to load.
 * `className` sizes/positions the wrapper (e.g. "h-40 w-full rounded-xl");
 * the image itself always fills it with object-cover unless overridden via `imgClassName`.
 * For Cloudinary-hosted images, automatically serves a responsive srcSet in
 * next-gen formats (WebP/AVIF via f_auto,q_auto); other URLs pass through unchanged.
 */
const LazyImage = ({ src, alt, className = '', imgClassName = '', iconSize = 24, sizes }) => {
  const [status, setStatus] = useState('loading');
  const { src: optimizedSrc, srcSet, sizes: imgSizes } = getResponsiveImageProps(src, sizes ? { sizes } : undefined);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {status === 'loading' && <div className="skeleton absolute inset-0" />}
      {status === 'error' ? (
        <div className="grid h-full w-full place-items-center bg-secondary-100 text-secondary-400 dark:bg-white/5 dark:text-slate-500">
          <ImageOff size={iconSize} aria-hidden="true" />
        </div>
      ) : (
        <img
          src={optimizedSrc}
          srcSet={srcSet}
          sizes={srcSet ? imgSizes : undefined}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
          className={`h-full w-full object-cover transition-opacity duration-300 ${status === 'loaded' ? 'opacity-100' : 'opacity-0'} ${imgClassName}`}
        />
      )}
    </div>
  );
};

export default LazyImage;
