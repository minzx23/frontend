import { Fragment } from 'react';

import type { Todo } from '@/entities/todo';
import { Card, Stat } from '@/shared/ui';

import { formatFocusSeconds, getTodoProgress } from '../model/home-summary';

export type HomeSummaryCardProps = {
  focusSeconds: number | undefined;
  pomodoros: number | undefined;
  todayTodos: Todo[] | undefined;
};

export function HomeSummaryCard({ focusSeconds, pomodoros, todayTodos }: HomeSummaryCardProps) {
  const progress = todayTodos ? getTodoProgress(todayTodos) : undefined;

  const stats = [
    {
      label: '오늘 집중 시간',
      value: focusSeconds === undefined ? null : formatFocusSeconds(focusSeconds),
    },
    {
      label: '뽀모도로 완료',
      value: pomodoros === undefined ? null : `${pomodoros}회`,
    },
    {
      label: '목표 달성률',
      value: progress?.percent == null ? null : `${progress.percent}%`,
      progress: progress?.percent ?? undefined,
      caption:
        progress &&
        (progress.total === 0
          ? '오늘 마감인 To-do가 없어요'
          : `오늘 To-do ${progress.total}개 중 ${progress.done}개 완료`),
    },
  ];

  return (
    <Card className="flex-row gap-32 px-40 py-32">
      {stats.map((stat, index) => (
        <Fragment key={stat.label}>
          {index > 0 && <div aria-hidden className="w-px self-stretch bg-border-subtle" />}
          <Stat
            label={stat.label}
            value={stat.value}
            caption={stat.caption}
            progress={stat.progress}
            className="min-w-0 flex-1"
          />
        </Fragment>
      ))}
    </Card>
  );
}
