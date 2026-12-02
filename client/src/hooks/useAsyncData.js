import { useCallback, useEffect, useRef, useState } from 'react';

export function useAsyncData(fetcher, initialValue = null, deps = []) {
  const fetcherRef = useRef(fetcher);
  const initialRef = useRef(initialValue);
  fetcherRef.current = fetcher;

  const [data, setData] = useState(initialValue);
  const [apiAvailable, setApiAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetcherRef.current();
      const isEnvelope =
        result &&
        typeof result === 'object' &&
        !Array.isArray(result) &&
        ('data' in result || 'available' in result) &&
        ('statusCode' in result || 'available' in result || 'success' in result);
      setApiAvailable(result?.available !== false);
      setData(isEnvelope ? result.data ?? initialRef.current : result ?? initialRef.current);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to load records from server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, ...deps]);

  return { data, apiAvailable, loading, error, reload: load };
}
