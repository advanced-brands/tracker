export type PreviewDataState = 'data' | 'loading' | 'empty' | 'error';

const STORAGE_KEY = 'previewState';
const stateListeners = new Set<() => void>();
const supportedStates: PreviewDataState[] = ['data', 'loading', 'empty', 'error'];

function isPreviewDataState(value: string | null): value is PreviewDataState {
  return value !== null && supportedStates.includes(value as PreviewDataState);
}

function initialState(): PreviewDataState {
  if (!import.meta.env.DEV) {
    return 'data';
  }

  const queryState = new URLSearchParams(window.location.search).get('previewState');
  if (isPreviewDataState(queryState)) {
    localStorage.setItem(STORAGE_KEY, queryState);
    return queryState;
  }

  const storedState = localStorage.getItem(STORAGE_KEY);
  return isPreviewDataState(storedState) ? storedState : 'data';
}

let currentState = initialState();

export function getPreviewDataState(): PreviewDataState {
  return import.meta.env.DEV ? currentState : 'data';
}

export function setPreviewDataState(nextState: PreviewDataState): void {
  if (!import.meta.env.DEV) {
    return;
  }
  currentState = nextState;
  localStorage.setItem(STORAGE_KEY, nextState);
  stateListeners.forEach((listener) => listener());
}

export function subscribeToPreviewState(listener: () => void): () => void {
  stateListeners.add(listener);
  return () => stateListeners.delete(listener);
}

export async function applyPreviewState<T>(
  populatedValue: T,
  emptyValue: T,
): Promise<T> {
  const state = getPreviewDataState();
  if (state === 'error') {
    throw new Error('The recovery service could not be reached. Try again in a moment.');
  }
  if (state === 'loading') {
    await new Promise<void>((resolve) => window.setTimeout(resolve, 1300));
  } else {
    await new Promise<void>((resolve) => window.setTimeout(resolve, 160));
  }
  return state === 'empty' ? emptyValue : populatedValue;
}
