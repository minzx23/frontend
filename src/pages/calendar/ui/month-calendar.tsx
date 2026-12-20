import { toDateKey } from '@/shared/lib';
import { CalendarGrid } from '@/shared/ui';

import type { CalendarEventItem } from '../model/calendar-event';
import { DayCell } from './day-cell';

export interface MonthCalendarProps {
  month: Date;
  eventsByDate: Map<string, CalendarEventItem[]>;
  onEventClick?: (eventId: string) => void;
  onMoreClick?: (date: Date) => void;
}

export function MonthCalendar({
  month,
  eventsByDate,
  onEventClick,
  onMoreClick,
}: MonthCalendarProps) {
  return (
    <CalendarGrid
      month={month}
      renderCell={({ date, state }) => (
        <DayCell
          date={date}
          state={state}
          events={eventsByDate.get(toDateKey(date))}
          onEventClick={onEventClick}
          onMoreClick={onMoreClick}
        />
      )}
    />
  );
}
