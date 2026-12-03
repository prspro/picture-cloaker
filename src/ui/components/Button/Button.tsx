import clsx from 'clsx';
import type { ButtonHTMLAttributes } from 'react';
import styles from './Button.module.sass';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary';
}

/** Shared button. Defaults to `type="button"` so it never submits a form by accident. */
export function Button({ variant = 'default', className, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={clsx(styles.button, variant === 'primary' && styles.primary, className)}
      {...rest}
    />
  );
}
