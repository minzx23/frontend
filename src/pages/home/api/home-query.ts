import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { focusStatisticsQueryKeys, useFocusStatistics } from '@/entities/stats';
import { useTodos } from '@/entities/todo';
import { useActiveFocusSession } from '@/features/focus-session';

// 홈 전용 API가 없어 오늘 To-do, 오늘 집중 통계, 활성 세션을 따로 받아 묶는다.
export function useHomeDashboard() {
  const todos = useTodos({ status: 'TODAY' });
  const statistics = useFocusStatistics({ period: 'DAY' });
  const activeSession = useActiveFocusSession();

  const sessionId = activeSession.data?.session?.sessionId ?? null;
  useRefreshStatisticsWhenSessionEnds(sessionId);

  return {
    todos: todos.data?.todo ?? [],
    todoTotal: todos.data?.totalElements ?? 0,
    todayFocusSeconds: statistics.data?.summary.focusSeconds,
    activeSession: activeSession.data?.session ?? null,
    // 섹션마다 따로 로딩·오류를 보여 줄 수 있게 쿼리도 그대로 넘긴다
    queries: { todos, statistics, activeSession },
  };
}

// 홈에 머무는 동안 세션이 끝나면 오늘 통계를 다시 받는다.
function useRefreshStatisticsWhenSessionEnds(sessionId: string | null) {
  const queryClient = useQueryClient();
  const previousSessionId = useRef(sessionId);

  useEffect(() => {
    const ended = previousSessionId.current !== null && previousSessionId.current !== sessionId;
    previousSessionId.current = sessionId;
    if (ended) void queryClient.invalidateQueries({ queryKey: focusStatisticsQueryKeys.all });
  }, [sessionId, queryClient]);
}
