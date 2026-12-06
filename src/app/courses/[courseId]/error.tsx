'use client';

import { CourseDetailHeader } from './_components/course-detail-header';
import { CourseDetailError } from './_components/course-detail-state';

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <>
      <CourseDetailHeader />
      <CourseDetailError onRetry={reset} />
    </>
  );
}
