import { useCallback, useEffect, useRef, useState } from 'react';
import { subscribeToPreviewState } from '../api/previewState';

interface ApiResourceState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  setData: (data: T | null) => void;
}

export function useApiResource<T>(
  load: () => Promise<T>,
  dependencyKey?: string,
): ApiResourceState<T> {
  const loader = useRef(load);
  const requestId = useRef(0);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  loader.current = load;

  const reload = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await loader.current();
      if (requestId.current === currentRequestId) {
        setData(result);
      }
    } catch (requestError) {
      if (requestId.current === currentRequestId) {
        setError(requestError instanceof Error ? requestError.message : 'Something went wrong.');
      }
    } finally {
      if (requestId.current === currentRequestId) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void reload();
    return subscribeToPreviewState(() => void reload());
  }, [reload, dependencyKey]);

  return { data, loading, error, reload, setData };
}
