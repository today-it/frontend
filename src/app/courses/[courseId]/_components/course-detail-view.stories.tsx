import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, within } from 'storybook/test';

import { LoginModalHost } from '@/app/_components/login-modal-host';
import { useLoginModalStore } from '@/app/_model/login-modal-store';
import { useSessionStore } from '@/app/_model/session-store';

import { courseDetailFixture } from '../_model/course-detail';
import {
  CourseDetailError,
  CourseDetailLoading,
  CourseDetailNotFound,
} from './course-detail-state';
import { CourseDetailView } from './course-detail-view';

const member = {
  memberId: '1',
  nickname: '닉네임',
  coupleConnected: false,
  roles: ['ROLE_USER'],
};

const meta = {
  title: 'App/Courses/CourseDetailView',
  component: CourseDetailView,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => {
      useLoginModalStore.setState({ isOpen: false });
      return (
        <>
          <Story />
          <LoginModalHost />
        </>
      );
    },
  ],
  args: { course: courseDetailFixture },
} satisfies Meta<typeof CourseDetailView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  decorators: [
    (Story) => {
      useSessionStore.setState({ member });
      return <Story />;
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent(
      '성수에서 천천히 걷는 오후',
    );
    const placeSection = canvas.getByRole('region', { name: '방문 순서' });
    await expect(within(placeSection).getAllByRole('listitem')).toHaveLength(5);
    await expect(within(placeSection).getByText('총 5곳 · 저장 기준 5시간 30분')).toBeVisible();

    await expect(canvas.getByRole('button', { name: '코스 스크랩' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect(canvas.getByRole('button', { name: '코스 좋아요' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect(canvas.queryByRole('button', { name: '코스 관리' })).not.toBeInTheDocument();
  },
};

export const Guest: Story = {
  decorators: [
    (Story) => {
      useSessionStore.setState({ member: undefined });
      return <Story />;
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: '코스 좋아요' }));
    await expect(useLoginModalStore.getState().isOpen).toBe(true);
  },
};

export const Writer: Story = {
  args: { course: { ...courseDetailFixture, isWriter: true, isPrivate: true } },
  decorators: [
    (Story) => {
      useSessionStore.setState({ member });
      return <Story />;
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText('비공개')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: '코스 관리' }));
    await expect(await screen.findByRole('menuitem', { name: '공개 범위 변경' })).toBeVisible();
    await expect(screen.getByRole('menuitem', { name: '삭제' })).toBeVisible();
  },
};

export const WithoutNotices: Story = {
  args: { course: { ...courseDetailFixture, notices: [], summary: null } },
};

export const Loading: Story = { render: () => <CourseDetailLoading /> };

export const ErrorState: Story = { render: () => <CourseDetailError onRetry={() => {}} /> };

export const NotFound: Story = { render: () => <CourseDetailNotFound /> };
