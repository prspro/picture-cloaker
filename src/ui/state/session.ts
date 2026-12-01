import type { SourcePhoto } from '../../clean/types';
import type { MetadataReport } from '../../metadata/types';

/** data-model.md `Session.status`. */
export type SessionStatus = 'empty' | 'loading' | 'ready' | 'cleaning' | 'error';

/** data-model.md `Session.message`, with a kind so the UI can pick role="status" or "alert". */
export interface SessionMessage {
  kind: 'info' | 'error';
  text: string;
}

/** data-model.md `Session`. */
export interface SessionState {
  status: SessionStatus;
  photo: SourcePhoto | null;
  report: MetadataReport | null;
  message: SessionMessage | null;
}

export type SessionAction =
  | { type: 'open'; photo: SourcePhoto; message: SessionMessage | null }
  | { type: 'loaded'; photo: SourcePhoto; report: MetadataReport }
  | { type: 'failed'; message: SessionMessage }
  | { type: 'cleanStart'; photo: SourcePhoto }
  | { type: 'cleanDone'; photo: SourcePhoto }
  | { type: 'cleanFailed'; photo: SourcePhoto; message: SessionMessage };

export const initialSession: SessionState = {
  status: 'empty',
  photo: null,
  report: null,
  message: null,
};

/**
 * Transitions follow data-model.md → State transitions. Results that arrive for a photo that is
 * no longer the current one (the user opened another file meanwhile) are ignored.
 */
export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case 'open':
      // Allowed from any state; replaces the current photo.
      return { status: 'loading', photo: action.photo, report: null, message: action.message };

    case 'loaded':
      if (state.status !== 'loading' || state.photo !== action.photo) return state;
      return { ...state, status: 'ready', report: action.report };

    case 'failed':
      return { status: 'error', photo: null, report: null, message: action.message };

    case 'cleanStart':
      if (state.status !== 'ready' || state.photo !== action.photo) return state;
      // Clear an earlier cleaning error, keep other notes (e.g. the large-file warning).
      return {
        ...state,
        status: 'cleaning',
        message: state.message?.kind === 'error' ? null : state.message,
      };

    case 'cleanDone':
      if (state.status !== 'cleaning' || state.photo !== action.photo) return state;
      return { ...state, status: 'ready' };

    case 'cleanFailed':
      if (state.status !== 'cleaning' || state.photo !== action.photo) return state;
      return { ...state, status: 'ready', message: action.message };
  }
}
