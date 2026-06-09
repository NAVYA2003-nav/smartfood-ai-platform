export const SkeletonLine = ({ className = '' }) => <div className={`skeleton h-4 w-full ${className}`} />;

export const SkeletonCircle = ({ size = 'h-12 w-12' }) => <div className={`skeleton rounded-full ${size}`} />;

export const SkeletonCard = ({ className = '' }) => (
  <div className={`glass-card space-y-4 p-6 ${className}`}>
    <div className="flex items-center gap-3">
      <SkeletonCircle />
      <div className="flex-1 space-y-2">
        <SkeletonLine className="w-1/2" />
        <SkeletonLine className="w-1/3" />
      </div>
    </div>
    <SkeletonLine />
    <SkeletonLine className="w-5/6" />
    <SkeletonLine className="w-2/3" />
  </div>
);

export const SkeletonStatGrid = ({ count = 4 }) => (
  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="glass-card space-y-3 p-5">
        <SkeletonLine className="w-2/3" />
        <div className="skeleton h-8 w-1/2" />
      </div>
    ))}
  </div>
);

export default SkeletonCard;
