import { useNavigate } from 'react-router';

import type { Todo } from '@/entities/todo';
import {
  type ActiveFocusSession,
  Dial,
  type DialProps,
  type FocusSetting,
  SetupCard,
  useRemainingSeconds,
  useStartFocusSession,
  useUpdateFocusSessionStatus,
} from '@/features/focus-session';
import { isApiError } from '@/shared/api';
import { Badge, Button, toast } from '@/shared/ui';

const DIAL_STATE: Record<ActiveFocusSession['status'], DialProps['state']> = {
  FOCUSING: 'focus',
  RESTING: 'break',
  PAUSED: 'paused',
  AWAITING_EXTENSION: 'done',
};

const STATUS_LABEL: Record<ActiveFocusSession['status'], string> = {
  FOCUSING: '집중 중',
  RESTING: '휴식 중',
  PAUSED: '일시정지',
  AWAITING_EXTENSION: '연장 대기',
};

function formatRemaining(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export type HomeFocusCardProps = {
  activeSession: ActiveFocusSession | null | undefined;
  today: Todo[];
  upcoming: Todo[];
  todosLoading: boolean;
};

export function HomeFocusCard({
  activeSession,
  today,
  upcoming,
  todosLoading,
}: HomeFocusCardProps) {
  const navigate = useNavigate();
  const startSession = useStartFocusSession();

  if (activeSession) return <ActiveSessionCard session={activeSession} />;

  if (activeSession === undefined) return <FocusCardSkeleton />;

  const handleStart = ({ focusMinutes, breakMinutes, cycles, todoId }: FocusSetting) =>
    startSession.mutate(
      { focusMinutes, breakMinutes, repeatCount: cycles, todoId },
      {
        onSuccess: () => navigate('/focus'),
        onError: (error) =>
          toast(
            isApiError(error) && error.code === 'FOCUS_SESSION_ALREADY_ACTIVE'
              ? '이미 진행 중인 집중이 있어요'
              : '집중을 시작하지 못했어요. 다시 시도해 주세요',
            { icon: 'info' },
          ),
      },
    );

  return (
    <SetupCard
      today={today.filter((todo) => !todo.completed)}
      upcoming={upcoming.filter((todo) => !todo.completed)}
      onAddTodo={() => navigate('/todo')}
      onStart={handleStart}
      pending={startSession.isPending}
      todosLoading={todosLoading}
    />
  );
}

function ActiveSessionCard({ session }: { session: ActiveFocusSession }) {
  const navigate = useNavigate();
  const remainingSeconds = useRemainingSeconds() ?? session.phaseRemainingSeconds;
  const updateStatus = useUpdateFocusSessionStatus();

  const handleStop = () =>
    updateStatus.mutate(
      { sessionId: session.sessionId, action: 'STOP' },
      {
        onSuccess: () => navigate(`/focus/${session.sessionId}/result`),
        onError: () => toast('집중을 종료하지 못했어요. 다시 시도해 주세요', { icon: 'info' }),
      },
    );

  return (
    <section
      aria-labelledby="home-active-session"
      className="flex items-center gap-48 rounded-3xl bg-bg-soft px-48 py-40"
    >
      <div className="size-[200px] shrink-0">
        <div className="origin-top-left scale-[0.625]">
          <Dial state={DIAL_STATE[session.status]} minutes={remainingSeconds / 60} />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-12">
        <Badge tone="tomato">
          {STATUS_LABEL[session.status]} · {formatRemaining(remainingSeconds)} 남음
        </Badge>
        <h2 id="home-active-session" className="text-heading-3 text-text-primary">
          이미 진행 중인 집중이 있어요
        </h2>
        <p className="text-body text-text-secondary">
          집중은 한 번에 하나씩만 진행할 수 있어요. 진행 중인 집중을 이어가거나, 종료한 뒤 새로
          시작해 주세요.
        </p>
        <p className="truncate text-label-bold text-text-primary">
          {session.currentCycle} / {session.totalCycles}회차
          {session.todoTitle && ` · ${session.todoTitle}`}
        </p>
        <div className="flex gap-12">
          <Button variant="primary" icon="play" onClick={() => navigate('/focus')}>
            집중 화면으로 돌아가기
          </Button>
          <Button
            variant="ghost"
            icon="stop"
            disabled={updateStatus.isPending}
            onClick={handleStop}
          >
            집중 종료
          </Button>
        </div>
      </div>
    </section>
  );
}

function FocusCardSkeleton() {
  return (
    <div role="status" className="h-[416px] rounded-3xl bg-bg-soft motion-safe:animate-pulse">
      <span className="sr-only">불러오는 중</span>
    </div>
  );
}
