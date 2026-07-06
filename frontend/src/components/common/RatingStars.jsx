import { Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const SIZES = { sm: 14, md: 18, lg: 22 };

const RatingStars = ({ value = 0, onChange, readonly = false, size = 'md' }) => {
  const { t } = useTranslation();
  const px = SIZES[size] ?? SIZES.md;

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => !readonly && onChange?.(star)}
          className={`transition-transform ${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110 active:scale-95'}`}
          aria-label={readonly ? undefined : t('ratings.rateStars', { count: star })}
        >
          <Star
            size={px}
            aria-hidden="true"
            className={star <= value ? 'text-yellow-400' : 'text-secondary-200 dark:text-slate-600'}
            fill={star <= value ? 'currentColor' : 'none'}
          />
        </button>
      ))}
      {readonly && value > 0 && (
        <span className="ml-1 text-sm font-semibold text-secondary-600 dark:text-slate-400">
          {value.toFixed(1)}
        </span>
      )}
    </div>
  );
};

export default RatingStars;
