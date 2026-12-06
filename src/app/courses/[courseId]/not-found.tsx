import { CourseDetailHeader } from './_components/course-detail-header';
import { CourseDetailNotFound } from './_components/course-detail-state';

export default function NotFound() {
  return (
    <>
      <CourseDetailHeader />
      <CourseDetailNotFound />
    </>
  );
}
