import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';

import { getCourseDetail, isApiError } from '@/shared/api';
import { ButtonLink } from '@/shared/ui';

import { CoursesTopHeader } from '../_components/courses-top-header';
import { findCourseFixture } from '../_model/courses.fixtures';
import { getPlaceDistricts } from './_api/place-district';
import { CourseDetailHeader } from './_components/course-detail-header';
import { CourseDetailView } from './_components/course-detail-view';
import { mapCourseDetail } from './_model/course-detail';

export const metadata: Metadata = {
  title: '코스 상세 | ToDayIt',
  description: '코스 소개와 유의사항, 방문 순서를 확인하세요.',
};

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;

  // 코스 홈이 아직 임시 데이터를 쓰므로 숫자가 아닌 id는 기존 준비 중 화면을 유지합니다.
  if (!/^\d+$/.test(courseId) || !Number.isSafeInteger(Number(courseId))) {
    const fixture = findCourseFixture(courseId);
    if (!fixture) notFound();

    return (
      <>
        <CoursesTopHeader />
        <main
          className="mx-auto flex w-full max-w-[calc(var(--spacing-header-width)+48px)] flex-1 flex-col items-center gap-24 px-24 pt-48 pb-96 text-center"
          data-slot="course-detail-placeholder"
        >
          <h1 className="text-heading-h2 text-text-primary">{fixture.title}</h1>
          <p className="text-body-b2 text-text-muted">코스 상세 화면은 준비 중이에요.</p>
          <ButtonLink href="/courses" size="md">
            코스 홈으로
          </ButtonLink>
        </main>
      </>
    );
  }

  const accessToken = (await cookies()).get('accessToken')?.value;
  const detail = await getCourseDetail(Number(courseId), { accessToken }).catch(
    (error: unknown) => {
      if (isApiError(error, 404)) notFound();
      throw error;
    },
  );
  // 삭제됐거나 작성자가 아닌 사람이 보는 비공개 코스는 열람할 수 없습니다.
  if (detail.status === 'DELETED' || (detail.visibility === 'PRIVATE' && !detail.isWriter)) {
    notFound();
  }

  const districts = await getPlaceDistricts(detail.places);
  const course = mapCourseDetail(detail, districts);

  return (
    <>
      <CourseDetailHeader />
      <CourseDetailView course={course} key={course.id} />
    </>
  );
}
