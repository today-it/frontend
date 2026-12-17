import { CourseDetailHeader } from './_components/course-detail-header';
import { CourseDetailLoading } from './_components/course-detail-state';

export default function Loading() {
  return (
    <>
      <CourseDetailHeader />
      <CourseDetailLoading />
    </>
  );
}
