import * as React from 'react';

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
}

export const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(({ value = 0, className = '', ...props }, ref) => {
  const normalized = Math.max(0, Math.min(100, value));
  return (
    <div ref={ref} className={`relative h-2 w-full overflow-hidden rounded bg-gray-200 ${className}`} {...props}>
      <div className="h-full bg-blue-500 transition-all" style={{ width: `${normalized}%` }} />
    </div>
  );
});

Progress.displayName = 'Progress';

export default Progress;


