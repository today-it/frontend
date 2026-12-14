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

import { formatCourseDuration } from '../../_model/course-response';
import { type CourseDetail, formatCourseLegLabel } from '../_model/course-detail';
import { useCourseInteractions } from '../_model/use-course-interactions';
import { type CourseLeg, useCourseLegs } from '../_model/use-course-legs';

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
  const legs = useCourseLegs(course.places, course.transport);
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
    <main className="mx-auto flex w-full max-w-[calc(var(--spacing-header-width)+48px)] flex-col gap-48 px-24 pt-48 pb-96">
      <div className="flex min-w-0 flex-col gap-16" data-slot="course-detail-header">
        <div className="flex flex-wrap items-start justify-between gap-16">
          <h1 className="min-w-0 text-heading-h1 break-keep text-text-primary">{course.title}</h1>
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
        <div className="flex items-center gap-12">
          <Avatar
            alt={`${course.authorName} 프로필 이미지`}
            size="sm"
            src={course.authorImageSrc ?? undefined}
          />
          <span className="text-body-b2 text-text-primary">{course.authorName}</span>
        </div>
        {summaryLine ? <p className="text-body-b3 text-text-secondary">{summaryLine}</p> : null}
        {course.isPrivate || course.concepts.length > 0 ? (
          <div className="flex flex-wrap gap-8">
            {course.isPrivate ? <Tag>비공개</Tag> : null}
            {course.concepts.map((concept) => (
              <Tag key={concept}>{concept}</Tag>
            ))}
          </div>
        ) : null}
      </div>

      {mapCenter ? (
        <KakaoMap
          className="h-[560px] w-full rounded-2xl"
          center={mapCenter}
          label={`${course.title} 지도`}
          markers={mapMarkers}
          showZoomControls
        />
      ) : null}

      <div className="grid min-w-0 items-start gap-32 xl:grid-cols-[minmax(0,1fr)_460px]">
        <div className="flex min-w-0 flex-col gap-32">
          <section aria-labelledby="course-summary" className="flex flex-col gap-24">
            <h2 className="text-heading-h2 text-text-primary" id="course-summary">
              코스 소개
            </h2>
            <p className="text-body-b1 whitespace-pre-line text-text-secondary">
              {course.summary ?? '등록된 코스 소개가 없어요.'}
            </p>
          </section>
          {course.notices.length > 0 ? (
            <>
              <Divider />
              <section aria-labelledby="course-notices" className="flex flex-col gap-24">
                <h2 className="text-heading-h2 text-text-primary" id="course-notices">
                  유의사항
                </h2>
                <ul className="flex flex-col gap-8">
                  {course.notices.map((notice, index) => (
                    <li className="text-body-b1 text-text-secondary" key={index}>
                      <span aria-hidden="true">· </span>
                      {notice}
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
            <span className="text-caption-c2 text-text-muted">{placesLine}</span>
          </div>
          <ol className="flex flex-col">
            {course.places.map((place, index) => (
              <li key={place.id}>
                {index > 0 ? <CourseRouteLeg leg={legs[index - 1]} /> : null}
                <Link
                  className="flex items-center gap-16 rounded-xl border border-border-default bg-surface-default p-16 outline-none hover:bg-state-hover focus-visible:ring-2 focus-visible:ring-border-active"
                  href={`/places/${place.placeId}`}
                >
                  <span
                    aria-hidden="true"
                    className="flex size-32 shrink-0 items-center justify-center rounded-full bg-surface-cta text-caption-c1 text-text-inverse"
                  >
                    {index + 1}
                  </span>
                  <span className="relative size-[80px] shrink-0 overflow-hidden rounded-lg bg-surface-placeholder">
                    {place.imageSrc ? (
                      <Image
                        alt=""
                        className="object-cover"
                        fill
                        sizes="80px"
                        src={place.imageSrc}
                      />
                    ) : null}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-4">
                    <span className="truncate text-body-b2 text-text-primary">{place.name}</span>
                    <span className="truncate text-caption-c2 text-text-muted">
                      {[place.category, place.district].filter(Boolean).join(' · ')}
                    </span>
                    {place.stayMinutes ? (
                      <span className="text-caption-c2 text-text-secondary">
                        체류 {place.stayMinutes}분
                      </span>
                    ) : null}
                  </span>
                  <Icon name="chevron-right" />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}

/** 방문 순서에서 앞 장소와 이어지는 구간 행입니다. 이동 시간은 조회를 마친 뒤 붙습니다. */
function CourseRouteLeg({ leg }: { leg?: CourseLeg }) {
  const label = leg ? formatCourseLegLabel(leg.transport, leg.durationSeconds) : null;

  return (
    <div className="flex h-40 items-center gap-16 pl-16" data-slot="course-detail-leg">
      <span aria-hidden="true" className="flex h-40 w-32 shrink-0 items-center justify-center">
        <span className="h-full w-2 bg-border-default" />
      </span>
      {label ? (
        <span className="rounded-xl bg-surface-subtle px-12 py-4 text-caption-c2 text-text-secondary">
          {label}
        </span>
      ) : null}
    </div>
  );
}
