import { useQuery } from '@tanstack/react-query';

import { apiClient, isApiError, useAuthSession } from '@/shared/api';

import { FocusSessionListParams, FocusSessionListResponse } from '../model/record';
import { focusSessionQueryKeys } from './focus-session-list-query';

async function getAllFocusSessions(
  params: FocusSessionListParams,
): Promise<FocusSessionListResponse> {
  const session: FocusSessionListResponse['session'] = [];
  for (let page = 0; ; page += 1) {
    const response = await apiClient.get<FocusSessionListResponse>('/focus-sessions/sessionList', {
      params: { ...params, page },
    });
    session.push(...response.data.session);
    const { size, totalElements } = response.data;
    if (response.data.session.length === 0 || (page + 1) * size >= totalElements) {
      return { ...response.data, session };
    }
  }
}

export function useAllFocusSessions(params: FocusSessionListParams, { enabled = true } = {}) {
  const authenticated = useAuthSession((state) => state.status === 'authenticated');
  return useQuery({
    queryKey: [...focusSessionQueryKeys.list(params), 'all'],
    queryFn: () => getAllFocusSessions(params),
    enabled: authenticated && enabled,
    retry: (count, error) => !(isApiError(error) && error.status < 500) && count < 3,
  });
}
