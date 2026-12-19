/**
 * Accessible loading indicator supporting both spinner and skeleton modes.
 */
export const Loader = ({
  label = 'Loading...',
  variant = 'spinner',
  size = 'md',
  rows = 3,
  className = '',
}) => {
  if (variant === 'skeleton') {
    return (
      <div
        role="status"
        aria-label={label}
        className={`space-y-3 animate-pulse ${className}`}
      >
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="h-12 rounded-xl bg-slate-200/80"
          />
        ))}
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  const sizeClasses = {
    sm: 'h-4 w-4 border-2',
    md: 'h-7 w-7 border-2',
    lg: 'h-10 w-10 border-[3px]',
  };

  return (
    <div
      role="status"
      aria-label={label}
      className={`inline-flex items-center justify-center gap-3 text-slate-600 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`inline-block rounded-full border-indigo-600 border-t-transparent animate-spin ${
          sizeClasses[size] || sizeClasses.md
        }`}
      />
      {label && <span className="text-sm font-medium">{label}</span>}
    </div>
  );
};
