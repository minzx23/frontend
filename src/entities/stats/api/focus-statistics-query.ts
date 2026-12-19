import { useQuery } from '@tanstack/react-query';

import { apiClient, isApiError, useAuthSession } from '@/shared/api';
import {
  addDays,
  DAYS_IN_WEEK,
  parseDateKey,
  startOfWeek,
  toDateKey,
  WEEKDAY_LABELS,
} from '@/shared/lib';

import type {
  FocusStatistics,
  FocusStatisticsChartPoint,
  FocusStatisticsParams,
} from '../model/focus-statistics';

export const focusStatisticsQueryKeys = {
  all: ['statistics', 'focus'] as const,
  detail: (params: FocusStatisticsParams) => [...focusStatisticsQueryKeys.all, params] as const,
};

async function requestFocusStatistics(params: FocusStatisticsParams) {
  const response = await apiClient.get<FocusStatistics>('/statistics/focus', { params });
  return response.data;
}

function sumSeconds(points: FocusStatisticsChartPoint[]) {
  return points.reduce((total, point) => total + point.focusSeconds, 0);
}

// 서버 WEEK는 월~일이라 디자인의 일~토 주에 맞춰 이어 붙인다.
async function getSundayWeekFocusStatistics(date?: string): Promise<FocusStatistics> {
  const baseDate = date === undefined ? new Date() : parseDateKey(date);
  // 잘못된 날짜는 DAY·MONTH처럼 서버의 400 INVALID_REQUEST를 그대로 받게 넘긴다
  if (!baseDate) return requestFocusStatistics({ period: 'WEEK', date });

  const sunday = startOfWeek(baseDate);
  const [weekEndingSunday, weekFromMonday, previousSunday] = await Promise.all([
    requestFocusStatistics({ period: 'WEEK', date: toDateKey(sunday) }),
    requestFocusStatistics({ period: 'WEEK', date: toDateKey(addDays(sunday, 1)) }),
    requestFocusStatistics({ period: 'DAY', date: toDateKey(addDays(sunday, -DAYS_IN_WEEK)) }),
  ]);

  const points = [
    weekEndingSunday.chart.points[DAYS_IN_WEEK - 1],
    ...weekFromMonday.chart.points.slice(0, DAYS_IN_WEEK - 1),
  ].map((point, index) => ({ ...point, label: WEEKDAY_LABELS[index] }));

  const focusSeconds = sumSeconds(points);
  const previousFocusSeconds =
    previousSunday.summary.focusSeconds +
    sumSeconds(weekEndingSunday.chart.points.slice(0, DAYS_IN_WEEK - 1));
  const cumulativeFocusSeconds =
    weekFromMonday.summary.cumulativeFocusSeconds -
    weekFromMonday.chart.points[DAYS_IN_WEEK - 1].focusSeconds;

  return {
    period: 'WEEK',
    range: { startDate: points[0].key, endDate: points[DAYS_IN_WEEK - 1].key },
    hasRecords: focusSeconds > 0,
    summary: {
      focusSeconds,
      dailyAverageSeconds: Math.floor(focusSeconds / DAYS_IN_WEEK),
      cumulativeFocusSeconds,
    },
    comparison: { previousFocusSeconds, differenceSeconds: focusSeconds - previousFocusSeconds },
    chart: { granularity: 'DAY', points },
  };
}

function getFocusStatistics(params: FocusStatisticsParams) {
  return params.period === 'WEEK'
    ? getSundayWeekFocusStatistics(params.date)
    : requestFocusStatistics(params);
}

export function useFocusStatistics(params: FocusStatisticsParams) {
  const authenticated = useAuthSession((state) => state.status === 'authenticated');
  return useQuery({
    queryKey: focusStatisticsQueryKeys.detail(params),
    queryFn: () => getFocusStatistics(params),
    enabled: authenticated,
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2].period === params.period ? previous : undefined,
    retry: (count, error) => !(isApiError(error) && error.status < 500) && count < 3,
  });
}
