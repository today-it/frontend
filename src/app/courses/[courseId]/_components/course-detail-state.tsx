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
        <Icon className="text-icon-error" name="info" size={36} tone="inherit" />
        <div className="flex flex-col gap-8">
          <h1 className="text-heading-h3 text-text-primary">문제가 생겼어요</h1>
          <p className="text-body-b2 text-text-muted">잠시 후 다시 시도해 주세요</p>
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
      <Icon name="info" size={36} />
      <div className="flex flex-col gap-8">
        <h1 className="text-heading-h3 text-text-primary">볼 수 없는 코스예요</h1>
        <p className="text-body-b2 text-text-muted">삭제되었거나 공개되지 않은 코스예요</p>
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
      className="mx-auto flex w-full max-w-[calc(var(--spacing-header-width)+48px)] flex-col gap-40 px-24 pt-48 pb-96"
    >
      <span className="sr-only" role="status">
        코스 정보를 불러오고 있어요
      </span>
      <div aria-hidden="true" className="flex flex-col gap-40">
        <div className="flex flex-col gap-24">
          <Skeleton className="h-40 w-[420px] max-w-full rounded-lg bg-surface-subtle" />
          <Skeleton className="h-24 w-[560px] max-w-full rounded-lg bg-surface-subtle" />
        </div>
        <Skeleton className="h-[560px] rounded-2xl bg-surface-subtle" />
        <div className="grid gap-32 xl:grid-cols-[minmax(0,1fr)_460px]">
          <div className="flex flex-col gap-24">
            <Skeleton className="h-32 w-[240px] max-w-full rounded-lg bg-surface-subtle" />
            <Skeleton className="h-24 rounded-lg bg-surface-subtle" />
            <Skeleton className="h-24 w-[91%] rounded-lg bg-surface-subtle" />
            <Skeleton className="h-24 w-[95%] rounded-lg bg-surface-subtle" />
          </div>
          <div className="flex flex-col gap-24">
            <Skeleton className="h-32 w-[200px] max-w-full rounded-lg bg-surface-subtle" />
            <div className="flex flex-col gap-40">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton className="h-[114px] rounded-2xl bg-surface-subtle" key={index} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
