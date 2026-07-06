import { useEffect, useRef } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const MAX_FILES = 5;
const MAX_SIZE = 5 * 1024 * 1024;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Plain <input type="file"> + object-URL previews — keeps deps minimal (no react-dropzone).
 * `files` = File[]; calls `onChange` with the next File[].
 */
const ImageUploader = ({ files, onChange, error }) => {
  const { t } = useTranslation();
  const inputRef = useRef(null);
  const previewsRef = useRef([]);

  const previews = files.map((file) => URL.createObjectURL(file));

  useEffect(() => {
    previewsRef.current = previews;
    return () => previewsRef.current.forEach((url) => URL.revokeObjectURL(url));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files]);

  const addFiles = (incoming) => {
    const valid = Array.from(incoming).filter((file) => ACCEPTED.includes(file.type) && file.size <= MAX_SIZE);
    onChange([...files, ...valid].slice(0, MAX_FILES));
  };

  const removeAt = (index) => onChange(files.filter((_, i) => i !== index));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {previews.map((src, index) => (
          <div key={src} className="group relative h-24 w-24 overflow-hidden rounded-xl border border-secondary-200 dark:border-white/10">
            <img src={src} alt={t('uploader.previewAlt', { index: index + 1 })} loading="lazy" decoding="async" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => removeAt(index)}
              aria-label={t('uploader.removeImage')}
              className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-secondary-900/70 text-white opacity-0 transition-opacity group-hover:opacity-100"
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>
        ))}

        {files.length < MAX_FILES && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="grid h-24 w-24 place-items-center rounded-xl border-2 border-dashed border-secondary-300 text-secondary-400 transition-colors hover:border-primary hover:text-primary dark:border-white/15 dark:text-slate-500"
          >
            <span className="flex flex-col items-center gap-1 text-xs font-semibold">
              <ImagePlus size={20} aria-hidden="true" />
              {t('uploader.addPhoto')}
            </span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(',')}
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) addFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <p className="text-xs text-secondary-400 dark:text-slate-500">
        {t('uploader.photoLimitHint', { max: MAX_FILES })}
      </p>
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
};

export default ImageUploader;
