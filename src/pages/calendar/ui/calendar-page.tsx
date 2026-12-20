import { useNavigate, useSearchParams } from 'react-router';

import type { BackToState, PeriodUnit } from '@/shared/lib';
import { Banner, PeriodToolbar } from '@/shared/ui';

import { useCalendarTodos } from '../api/calendar-query';
import { groupEventsByDate } from '../model/calendar-event';
import { parseCalendarSearch, toCalendarSearch } from '../model/calendar-search';
import { DayTodoList } from './day-todo-list';
import { MonthCalendar } from './month-calendar';
import { WeekCalendar } from './week-calendar';

export function CalendarPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { unit, date } = parseCalendarSearch(searchParams);
  const { data: todos = [], isError, refetch } = useCalendarTodos(date, unit);
  const eventsByDate = groupEventsByDate(todos);

  // 단위만 바꿀 땐 날짜를 그대로 넘겨서 일·주·월이 같은 날짜를 기준으로 보이게 한다
  const handleUnitChange = (next: PeriodUnit) => setSearchParams(toCalendarSearch(next, date));
  const handleDateChange = (next: Date) => setSearchParams(toCalendarSearch(unit, next));

  const openTodo = (todoId: number | string) => {
    const state: BackToState = { backTo: `/calendar?${toCalendarSearch(unit, date).toString()}` };
    navigate(`/todo/${todoId}`, { state });
  };

  return (
    <section className="flex min-w-0 flex-col gap-24">
      <PeriodToolbar
        unit={unit}
        date={date}
        onUnitChange={handleUnitChange}
        onDateChange={handleDateChange}
      />

      {isError && unit !== 'day' && (
        <Banner
          tone="danger"
          action={
            <button
              type="button"
              className="shrink-0 cursor-pointer text-label-bold underline underline-offset-2"
              onClick={() => void refetch()}
            >
              다시 시도
            </button>
          }
        >
          일정을 불러오지 못했어요.
        </Banner>
      )}

      {unit === 'month' && (
        <MonthCalendar
          month={date}
          eventsByDate={eventsByDate}
          onEventClick={openTodo}
          onMoreClick={(day) => setSearchParams(toCalendarSearch('day', day))}
        />
      )}

      {unit === 'week' && (
        <WeekCalendar date={date} eventsByDate={eventsByDate} onEventClick={openTodo} />
      )}

      {unit === 'day' && <DayTodoList date={date} onOpen={openTodo} />}
    </section>
  );
}
