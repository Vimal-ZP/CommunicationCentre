import { useQuery, useMutation, useQueryClient, UseQueryOptions, UseMutationOptions } from '@tanstack/react-query';
import { useSnackbar } from 'notistack';

export function useApiQuery<TData>(
  queryKey: string[],
  queryFn: () => Promise<TData>,
  options?: Omit<UseQueryOptions<TData, Error>, 'queryKey' | 'queryFn'>,
) {
  return useQuery<TData, Error>({
    queryKey,
    queryFn,
    retry: 1,
    staleTime: 30_000,
    ...options,
  });
}

export function useApiMutation<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: UseMutationOptions<TData, Error, TVariables> & {
    successMessage?: string;
    errorMessage?: string;
    invalidateKeys?: string[][];
  },
) {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();

  const { successMessage, errorMessage, invalidateKeys, ...mutationOptions } = options || {};

  return useMutation<TData, Error, TVariables>({
    mutationFn,
    onSuccess: (data, variables, context) => {
      if (successMessage) {
        enqueueSnackbar(successMessage, { variant: 'success' });
      }
      if (invalidateKeys) {
        invalidateKeys.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
      }
      mutationOptions?.onSuccess?.(data, variables, context);
    },
    onError: (error, variables, context) => {
      enqueueSnackbar(errorMessage || error.message || 'Operation failed', { variant: 'error' });
      mutationOptions?.onError?.(error, variables, context);
    },
    ...mutationOptions,
  });
}
