'use client';

import { Button, ButtonLink, Icon, Skeleton } from '@/shared/ui';

export function CourseDetailError({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="flex min-h-[calc(100svh-325px)] w-full flex-1 items-center justify-center px-24 py-96">
      <section
        aria-label="코스 조회 오류"
        className="flex flex-col items-center gap-24 text-center"
        role="alert"
      >
        <Icon className="text-icon-error" name="info" size={28} tone="inherit" />
        <div className="flex flex-col gap-8">
          <h1 className="text-heading-h3 text-text-primary">문제가 생겼어요</h1>
          <p className="text-body-b2 text-text-tertiary">잠시 후 다시 시도해 주세요</p>
        </div>
        <Button onClick={onRetry} size="md">
          다시 시도
        </Button>
      </section>
    </main>
  );
}

export function CourseDetailNotFound() {
  return (
    <main className="flex min-h-[calc(100svh-325px)] w-full flex-1 flex-col items-center justify-center gap-24 px-24 py-96 text-center">
      <Icon name="info" size={28} />
      <div className="flex flex-col gap-8">
        <h1 className="text-heading-h3 text-text-primary">볼 수 없는 코스예요</h1>
        <p className="text-body-b2 text-text-tertiary">삭제되었거나 공개되지 않은 코스예요</p>
      </div>
      <ButtonLink href="/courses" size="md">
        홈으로
      </ButtonLink>
    </main>
  );
}

export function CourseDetailLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="코스 정보 불러오는 중"
      className="mx-auto flex w-full max-w-[1488px] flex-col gap-40 px-24 pt-48 pb-96"
    >
      <span className="sr-only" role="status">
        코스 정보를 불러오고 있어요
      </span>
      <div aria-hidden="true" className="flex flex-col gap-24">
        <Skeleton className="h-36 w-[360px] max-w-full rounded-lg bg-surface-subtle" />
        <Skeleton className="h-24 w-[280px] max-w-full rounded-lg bg-surface-subtle" />
        <Skeleton className="h-[440px] rounded-2xl bg-surface-subtle" />
        <div className="grid gap-40 xl:grid-cols-[minmax(0,1fr)_460px]">
          <div className="flex flex-col gap-16">
            <Skeleton className="h-24 w-[120px] rounded-lg bg-surface-subtle" />
            <Skeleton className="h-24 rounded-lg bg-surface-subtle" />
            <Skeleton className="h-24 w-[80%] rounded-lg bg-surface-subtle" />
          </div>
          <div className="flex flex-col gap-12">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton className="h-[92px] rounded-2xl bg-surface-subtle" key={index} />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
