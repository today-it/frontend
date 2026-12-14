'use client';

import { Menu } from '@base-ui/react/menu';
import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useRef } from 'react';

import {
  Avatar,
  Button,
  Divider,
  Icon,
  IconButton,
  KakaoMap,
  type KakaoMapPlaceMarker,
  Tag,
  ToastProvider,
  useToast,
} from '@/shared/ui';

import { type CourseDetail, formatCourseDuration } from '../_model/course-detail';
import { useCourseInteractions } from '../_model/use-course-interactions';

export interface CourseDetailViewProps {
  course: CourseDetail;
}

export function CourseDetailView(props: CourseDetailViewProps) {
  return (
    <ToastProvider>
      <CourseDetailContent {...props} />
    </ToastProvider>
  );
}

function CourseDetailContent({ course }: CourseDetailViewProps) {
  const toast = useToast();
  const actionsRef = useRef<HTMLDivElement>(null);
  const copying = useRef(false);
  const { liked, scrapped, isScrapPending, isLikePending, toggleScrap, requestLike } =
    useCourseInteractions({
      courseId: course.id,
      initialLiked: course.liked,
      initialScrapped: course.scrapped,
      onNotice: showNotice,
    });

  const durationLabel = course.durationMinutes
    ? formatCourseDuration(course.durationMinutes)
    : null;

  const mapMarkers = useMemo<KakaoMapPlaceMarker[]>(
    () =>
      course.places.map((place) => ({
        id: place.id,
        title: place.name,
        latitude: place.latitude,
        longitude: place.longitude,
        variant: 'pill',
      })),
    [course.places],
  );
  const mapCenter = mapMarkers[0] ?? null;
  const summaryLine = [
    course.region,
    course.publishedAt,
    durationLabel ? `총 예상 ${durationLabel} (저장 기준)` : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const placesLine = [
    `총 ${course.places.length}곳`,
    durationLabel ? `저장 기준 ${durationLabel}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  function showNotice(title: string) {
    toast.add({
      id: 'course-detail-notice',
      title,
      positionerProps: {
        anchor: actionsRef.current,
        side: 'bottom',
        align: 'end',
        sideOffset: 12,
        positionMethod: 'fixed',
        collisionPadding: 20,
        collisionAvoidance: { side: 'none', align: 'shift' },
      },
    });
  }

  async function copyLink() {
    if (copying.current) return;
    copying.current = true;

    try {
      await navigator.clipboard.writeText(window.location.href);
      showNotice('링크를 복사했어요');
    } catch {
      showNotice('링크를 복사하지 못했어요');
    } finally {
      copying.current = false;
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-[1488px] flex-col gap-40 px-24 pt-48 pb-96">
      <header className="flex min-w-0 flex-col gap-12" data-slot="course-detail-header">
        <div className="flex flex-wrap items-start justify-between gap-16">
          <h1 className="min-w-0 text-heading-h2 break-keep text-text-primary">{course.title}</h1>
          <div className="flex items-center gap-12" ref={actionsRef}>
            <Button icon="navigation" size="md" variant="cta">
              길찾기
            </Button>
            <IconButton icon="share" label="코스 공유" onClick={copyLink} variant="round" />
            <IconButton
              aria-pressed={scrapped}
              disabled={isScrapPending}
              icon={scrapped ? 'bookmark-filled' : 'bookmark'}
              label="코스 스크랩"
              onClick={toggleScrap}
              variant="round"
            />
            <IconButton
              aria-pressed={liked}
              className={liked ? 'text-icon-liked' : undefined}
              disabled={isLikePending}
              icon={liked ? 'favorite-filled' : 'favorite'}
              label="코스 좋아요"
              onClick={requestLike}
              variant="round"
            />
            {course.isWriter ? (
              <Menu.Root>
                <Menu.Trigger
                  render={<IconButton icon="more" label="코스 관리" variant="round" />}
                />
                <Menu.Portal>
                  <Menu.Positioner align="end" side="bottom" sideOffset={8}>
                    <Menu.Popup className="flex min-w-[160px] flex-col rounded-lg bg-surface-default py-8 shadow-dropdown outline-none">
                      <Menu.Item className="cursor-pointer px-16 py-8 text-body-b3 text-text-primary outline-none data-[highlighted]:bg-state-hover">
                        공개 범위 변경
                      </Menu.Item>
                      <Menu.Item className="cursor-pointer px-16 py-8 text-body-b3 text-text-error outline-none data-[highlighted]:bg-state-hover">
                        삭제
                      </Menu.Item>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.Root>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-8">
          <Avatar
            alt={`${course.authorName} 프로필 이미지`}
            size="sm"
            src={course.authorImageSrc ?? undefined}
          />
          <span className="text-body-b3 text-text-secondary">{course.authorName}</span>
        </div>
        {summaryLine ? <p className="text-caption-c1 text-text-tertiary">{summaryLine}</p> : null}
        {course.isPrivate || course.concepts.length > 0 ? (
          <div className="flex flex-wrap gap-8">
            {course.isPrivate ? <Tag>비공개</Tag> : null}
            {course.concepts.map((concept) => (
              <Tag key={concept}>{concept}</Tag>
            ))}
          </div>
        ) : null}
      </header>

      {mapCenter ? (
        <KakaoMap
          className="h-[440px] w-full rounded-2xl"
          center={mapCenter}
          label={`${course.title} 지도`}
          markers={mapMarkers}
          showZoomControls
        />
      ) : null}

      <div className="grid min-w-0 items-start gap-40 xl:grid-cols-[minmax(0,1fr)_460px]">
        <div className="flex min-w-0 flex-col gap-24">
          <section aria-labelledby="course-summary" className="flex flex-col gap-16">
            <h2 className="text-heading-h3 text-text-primary" id="course-summary">
              코스 소개
            </h2>
            <p className="text-body-b3 whitespace-pre-line text-text-secondary">
              {course.summary ?? '등록된 코스 소개가 없어요.'}
            </p>
          </section>
          {course.notices.length > 0 ? (
            <>
              <Divider />
              <section aria-labelledby="course-notices" className="flex flex-col gap-16">
                <h2 className="text-heading-h3 text-text-primary" id="course-notices">
                  유의사항
                </h2>
                <ul className="flex flex-col gap-8">
                  {course.notices.map((notice) => (
                    <li className="text-body-b3 text-text-secondary" key={notice}>
                      · {notice}
                    </li>
                  ))}
                </ul>
              </section>
            </>
          ) : null}
        </div>

        <section aria-labelledby="course-places" className="flex min-w-0 flex-col gap-16">
          <div className="flex items-baseline justify-between gap-12">
            <h2 className="text-heading-h3 text-text-primary" id="course-places">
              방문 순서
            </h2>
            <span className="text-caption-c2 text-text-tertiary">{placesLine}</span>
          </div>
          <ol className="flex flex-col gap-12">
            {course.places.map((place, index) => (
              <li key={place.id}>
                <Link
                  className="flex items-center gap-16 rounded-2xl border border-border-default bg-surface-default p-12 outline-none hover:bg-state-hover focus-visible:ring-2 focus-visible:ring-border-active"
                  href={`/places/${place.placeId}`}
                >
                  <span
                    aria-hidden="true"
                    className="flex size-28 shrink-0 items-center justify-center rounded-full bg-surface-cta text-caption-c2 text-text-inverse"
                  >
                    {index + 1}
                  </span>
                  <span className="relative size-64 shrink-0 overflow-hidden rounded-lg bg-surface-subtle">
                    {place.imageSrc ? (
                      <Image
                        alt=""
                        className="object-cover"
                        fill
                        sizes="64px"
                        src={place.imageSrc}
                      />
                    ) : null}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-2">
                    <span className="truncate text-body-b3 font-semibold text-text-primary">
                      {place.name}
                    </span>
                    <span className="truncate text-caption-c2 text-text-tertiary">
                      {[place.category, place.district].filter(Boolean).join(' · ')}
                    </span>
                    {place.stayMinutes ? (
                      <span className="text-caption-c2 text-text-tertiary">
                        체류 {place.stayMinutes}분
                      </span>
                    ) : null}
                  </span>
                  <Icon name="chevron-right" size={20} />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}
