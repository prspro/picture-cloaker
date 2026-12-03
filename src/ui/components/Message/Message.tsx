import clsx from 'clsx';
import type { ReactNode } from 'react';
import styles from './Message.module.sass';

export interface MessageProps {
  kind: 'info' | 'error';
  children: ReactNode;
}

/** Info or error banner. Errors are announced as alerts, info as status (contracts/ui.md). */
export function Message({ kind, children }: MessageProps) {
  return (
    <p role={kind === 'error' ? 'alert' : 'status'} className={clsx(styles.message, styles[kind])}>
      {children}
    </p>
  );
}
