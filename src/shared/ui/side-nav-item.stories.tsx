import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { SideNavItem } from './side-nav-item';

const meta = {
  title: 'Components/SideNavItem',
  component: SideNavItem,
  parameters: {},
  args: {
    icon: 'today',
    label: '오늘',
    count: 4,
    active: false,
    onClick: fn(),
  },
  argTypes: {
    icon: { control: 'select' },
  },
  decorators: [
    (Story) => (
      <div className="w-[232px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SideNavItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ canvasElement, args }) => {
    const item = within(canvasElement).getByRole('button', { name: /오늘/ });
    await expect(item).not.toHaveAttribute('aria-current');
    await userEvent.click(item);
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const Active: Story = {
  args: { active: true },
  play: async ({ canvasElement }) => {
    const item = within(canvasElement).getByRole('button', { name: /오늘/ });
    await expect(item).toHaveAttribute('aria-current', 'page');
  },
};

export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const item = within(canvasElement).getByRole('button', { name: /오늘/ });
    await userEvent.tab();
    await expect(item).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const WithoutCount: Story = {
  args: { icon: 'calendar', label: '캘린더', count: undefined },
};

export const WithoutIcon: Story = {
  args: { icon: undefined, label: '디자인', count: 4 },
};

export const LongLabel: Story = {
  args: { icon: undefined, label: '아주 긴 카테고리 이름이 들어가면 말줄임 처리돼요', count: 128 },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement, args }) => {
    const item = within(canvasElement).getByRole('button', { name: /오늘/ });
    await expect(item).toBeDisabled();
    // pointer-events: none이라 그냥 누르면 userEvent가 오류를 낸다. 검사를 끄고 눌러도 반응이 없는지 본다.
    await userEvent.click(item, { pointerEventsCheck: 0 });
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};
