import { countPomodoros } from '@/entities/record';

import { useHomeDashboard } from '../api/home-query';
import { formatHomeDate } from '../model/home-summary';
import { HomeFocusCard } from './home-focus-card';
import { HomeHeatmapCard } from './home-heatmap-card';
import { HomeRecordCard } from './home-record-card';
import { HomeSummaryCard } from './home-summary-card';
import { HomeTodoCard } from './home-todo-card';

export function HomePage() {
  const { todayTodos, upcomingTodos, statistics, todaySessions, recentSessions, activeSession } =
    useHomeDashboard();

  const pomodoros = todaySessions.data ? countPomodoros(todaySessions.data.session) : undefined;

  return (
    <div className="mx-auto flex w-full max-w-content flex-col gap-32 pt-48 pb-[96px]">
      <div className="flex flex-col gap-4">
        <p className="text-label text-text-secondary">{formatHomeDate(new Date())}</p>
        <h1 className="text-heading-1 text-text-primary">오늘도, 나만의 속도로 집중해요</h1>
      </div>

      <HomeSummaryCard
        focusSeconds={statistics.data?.summary.focusSeconds}
        pomodoros={pomodoros}
        todayTodos={todayTodos.data?.todo}
      />

      <HomeFocusCard
        // 조회 실패 시에도 시작은 할 수 있게 null(없음)로 본다. 이미 진행 중이면 409 토스트가 뜬다.
        activeSession={activeSession.isError ? null : activeSession.data?.session}
        today={todayTodos.data?.todo ?? []}
        upcoming={upcomingTodos.data?.todo ?? []}
        todosLoading={todayTodos.isPending || upcomingTodos.isPending}
      />

      <div className="grid grid-cols-2 gap-24">
        <HomeTodoCard
          todos={todayTodos.data?.todo}
          isError={todayTodos.isError}
          onRetry={() => void todayTodos.refetch()}
        />
        <HomeRecordCard
          sessions={recentSessions.data?.pages[0]?.session}
          isError={recentSessions.isError}
          onRetry={() => void recentSessions.refetch()}
        />
      </div>

      <HomeHeatmapCard />
    </div>
  );
}
