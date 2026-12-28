import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';

import { getTodayKey, type Todo } from '@/entities/todo';

import { TodoPicker } from './todo-picker';

const todo = (todoId: number, title: string, name: string, dueDate: string): Todo => ({
  todoId,
  title,
  priority: 'MEDIUM',
  name,
  dueDate,
  completed: false,
  estimatedMinutes: 25,
  reminderAt: null,
});

const today = [
  todo(1, '홈 화면 와이어프레임 다듬기', '디자인', '2026-11-24'),
  todo(2, '컴포넌트 상태 정리', '정리', '2026-11-24'),
];
// 파일을 불러온 뒤 자정이 지나도 '오늘 마감'으로 보이게, 렌더링할 때 오늘 날짜를 넣는다.
const dueToday = (item: Todo): Todo => ({ ...item, dueDate: getTodayKey() });
// 예정 To-do는 언제 열어도 지난 날짜가 되지 않게 오늘부터 이틀 뒤로 넣는다.
const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;
const dueUpcoming = (item: Todo): Todo => ({
  ...item,
  dueDate: getTodayKey(new Date(Date.now() + TWO_DAYS_MS)),
});
const upcoming = [todo(3, '토익 RC 파트 5 풀기', '영어', '2026-11-26')];

const meta = {
  title: 'Features/FocusSession/TodoPicker',
  component: TodoPicker,
  args: { selected: null, today, upcoming, onSelect: fn(), onAddTodo: fn() },
  render: function Render(args) {
    const [selected, setSelected] = useState(() => args.selected && dueToday(args.selected));
    return (
      <TodoPicker
        {...args}
        today={args.today.map(dueToday)}
        upcoming={args.upcoming.map(dueUpcoming)}
        selected={selected}
        onSelect={(next) => {
          setSelected(next);
          args.onSelect(next);
        }}
      />
    );
  },
  decorators: [
    (Story) => (
      <div className="h-[400px] bg-bg-soft p-40">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TodoPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Selected: Story = { args: { selected: today[0] } };

export const Open: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: '무엇에 몰입할까요?' }));
    await expect(await screen.findByRole('menu')).toBeInTheDocument();
  },
};

export const NoTodos: Story = {
  args: { today: [], upcoming: [] },
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: '무엇에 몰입할까요?' }));

    const items = await screen.findAllByRole('menuitem');
    await expect(items.map((item) => item.textContent?.trim())).toEqual([
      '새 To-do 추가',
      'To-do 없이 집중',
    ]);

    await userEvent.click(screen.getByRole('menuitem', { name: 'To-do 없이 집중' }));
    await expect(args.onSelect).toHaveBeenCalledWith(null);
  },
};

export const Loading: Story = {
  args: { today: [], upcoming: [], loading: true },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: '무엇에 몰입할까요?' }));

    const menu = await screen.findByRole('menu');
    await expect(within(menu).getByRole('status')).toHaveTextContent('불러오는 중');
    const items = within(menu).getAllByRole('menuitem');
    await expect(items.map((item) => item.textContent?.trim())).toEqual([
      '새 To-do 추가',
      'To-do 없이 집중',
    ]);
  },
};

export const KeyboardSelect: Story = {
  play: async ({ canvas, args }) => {
    const trigger = canvas.getByRole('button', { name: '무엇에 몰입할까요?' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await screen.findByRole('menu');
    await userEvent.keyboard('{Escape}');
    await expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await userEvent.keyboard('{Enter}');
    const menu = await screen.findByRole('menu');
    // 키보드로 열면 첫 항목에 포커스가 간다. 포커스가 잡힌 걸 확인한 뒤 고른다.
    const first = within(menu).getByRole('menuitem', { name: /홈 화면 와이어프레임/ });
    await waitFor(() => expect(first).toHaveFocus());
    await userEvent.keyboard('{Enter}');

    await expect(args.onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ todoId: today[0].todoId }),
    );
    await expect(canvas.getByText('To-do 연결됨 · 오늘 마감')).toBeInTheDocument();
  },
};
