import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'destructive';

const styles: Record<Variant, string> = {
  primary: 'bg-primary text-paper hover:bg-primary-hover',
  secondary: 'border border-ink/30 text-ink bg-paper hover:bg-surface-1',
  destructive: 'bg-destructive text-paper',
};

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-9 items-center justify-center rounded-control px-4 text-sm ${styles[variant]} ${className}`}
      {...rest}
    />
  );
}

export function IconButton({
  label,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type={type}
      aria-label={label}
      className={`inline-flex size-9 items-center justify-center rounded-control text-ink hover:bg-surface-1 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
