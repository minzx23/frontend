import { formatFocusMinutes } from '@/entities/record';
import type { FocusStatistics, FocusStatisticsPeriod } from '@/entities/stats';
import { parseDateKey, type PeriodUnit, startOfDay } from '@/shared/lib';

import type { FocusBarDatum } from '../ui/focus-bar-chart';

export const STATS_PERIOD: Record<PeriodUnit, FocusStatisticsPeriod> = {
  day: 'DAY',
  week: 'WEEK',
  month: 'MONTH',
};

export const CHART_TITLE: Record<PeriodUnit, string> = {
  day: '시간대별 집중 시간',
  week: '요일별 집중 시간',
  month: '날짜별 집중 시간',
};

export const BAR_WIDTH: Record<PeriodUnit, number> = { day: 16, week: 40, month: 14 };

const PREVIOUS_LABEL: Record<PeriodUnit, string> = { day: '어제', week: '지난주', month: '지난달' };

const SAME_AS_PREVIOUS: Record<PeriodUnit, string> = {
  day: '어제와 같아요',
  week: '지난주와 같아요',
  month: '지난달과 같아요',
};

export const toMinutes = (seconds: number) => Math.floor(seconds / 60);
export const formatSeconds = (seconds: number) => formatFocusMinutes(toMinutes(seconds));

export function formatComparison(unit: PeriodUnit, differenceSeconds: number) {
  const minutes = toMinutes(Math.abs(differenceSeconds));
  if (minutes === 0) return SAME_AS_PREVIOUS[unit];
  return `${PREVIOUS_LABEL[unit]}보다 ${differenceSeconds > 0 ? '+' : '-'}${formatFocusMinutes(minutes)}`;
}

// 하루 평균의 기준 일수. 주는 항상 7일, 이번 달은 오늘까지 센다.
// 예: 이번 주 7일 기준 / 7일 기준 / 오늘까지 24일 기준 / 30일 기준
export function formatAverageBasis(
  unit: PeriodUnit,
  range: FocusStatistics['range'],
  today = new Date(),
) {
  const start = parseDateKey(range.startDate);
  const end = parseDateKey(range.endDate);
  if (!start || !end) return undefined;
  const todayStart = startOfDay(today);
  const ongoing = start <= todayStart && todayStart <= end;
  const countDays = (last: Date) => Math.round((last.getTime() - start.getTime()) / 86_400_000) + 1;

  if (unit === 'week') return ongoing ? '이번 주 7일 기준' : '7일 기준';
  return ongoing ? `오늘까지 ${countDays(todayStart)}일 기준` : `${countDays(end)}일 기준`;
}

const DAY_AXIS_HOURS = [0, 6, 12, 18, 23];
const MONTH_AXIS_DAYS = [1, 5, 10, 15, 20, 25, 30];

export function toBarData(unit: PeriodUnit, points: FocusStatistics['chart']['points']) {
  return points.map((point, index): FocusBarDatum => {
    const currentSuffix = unit === 'day' ? ' · 지금' : ' · 오늘';
    let axis: string | undefined;
    if (unit === 'week') axis = point.label;
    if (unit === 'day' && DAY_AXIS_HOURS.includes(index)) axis = `${index}시`;
    if (unit === 'month' && MONTH_AXIS_DAYS.includes(index + 1)) axis = String(index + 1);
    if (point.isCurrent) {
      const base =
        unit === 'day' ? `${index}시` : unit === 'month' ? String(index + 1) : point.label;
      axis = `${base}${currentSuffix}`;
    }
    return {
      key: point.key,
      label: point.label,
      axisLabel: axis,
      minutes: toMinutes(point.focusSeconds),
      current: point.isCurrent,
    };
  });
}
