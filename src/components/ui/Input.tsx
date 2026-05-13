import { forwardRef, InputHTMLAttributes, ReactNode } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  endIcon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, endIcon, id, className = '', ...props }, ref) => {
    const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={inputId} className="text-sm font-medium text-gray-700">
          {label}
        </label>

        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            className={[
              'w-full rounded-lg border px-3 py-2.5 text-sm text-gray-900 outline-none transition-colors',
              'placeholder:text-gray-400',
              'focus:border-brand focus:ring-2 focus:ring-brand/20',
              error
                ? 'border-red-400 bg-red-50'
                : 'border-gray-200 bg-white hover:border-gray-300',
              endIcon ? 'pr-10' : '',
              className,
            ].join(' ')}
            {...props}
          />
          {endIcon && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
              {endIcon}
            </span>
          )}
        </div>

        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    );
  },
);

Input.displayName = 'Input';
