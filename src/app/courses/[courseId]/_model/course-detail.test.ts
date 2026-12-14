import { describe, expect, it } from 'vitest';

import type { CourseDetailResponse } from '@/shared/api';

import { formatCourseDuration, mapCourseDetail } from './course-detail';

const response: CourseDetailResponse = {
  courseId: 2,
  title: '종로 문화 산책 코스',
  courseSummary: '전시와 산책을 함께 즐기는 문화 코스입니다.',
  authorDisplayName: '더미사용자',
  authorProfileImageUrl: null,
  startAt: '2026-10-04T04:00:00',
  endAt: '2026-10-04T08:00:00',
  transport: 'WALKING',
  status: 'ACTIVE',
  visibility: 'PUBLIC',
  region: { sidoCode: '11', sidoName: '서울특별시', sigunguCode: '110', sigunguName: '종로구' },
  themes: ['ROMANTIC'],
  isWriter: false,
  liked: false,
  scrapped: true,
  beforeVisit: ['입장 전 예약이 필요합니다.'],
  places: [
    {
      coursePlaceId: 20,
      placeId: 6,
      name: '서울 전시 공간',
      category: 'EXHIBITION_MUSEUM',
      address: '서울특별시 종로구 율곡로 30',
      latitude: 37.577,
      longitude: 126.981,
      imageUrl: null,
      order: 0,
      stayMinutes: 90,
    },
  ],
  createdAt: '2026-10-26T12:14:04.502429',
  updatedAt: null,
};

describe('formatCourseDuration', () => {
  it('시간과 분을 함께 표시한다', () => {
    expect(formatCourseDuration(330)).toBe('5시간 30분');
  });

  it('분이 0이면 시간만 표시한다', () => {
    expect(formatCourseDuration(240)).toBe('4시간');
  });

  it('한 시간 미만이면 분만 표시한다', () => {
    expect(formatCourseDuration(45)).toBe('45분');
  });
});

describe('mapCourseDetail', () => {
  it('화면에서 쓰는 코스 정보로 바꾼다', () => {
    const course = mapCourseDetail(response);

    expect(course).toMatchObject({
      id: 2,
      title: '종로 문화 산책 코스',
      region: '서울특별시 종로구',
      publishedAt: '2026.10.26',
      durationMinutes: 240,
      concepts: ['로맨틱'],
      isPrivate: false,
      scrapped: true,
    });
    expect(course.places[0]).toMatchObject({
      category: '전시·박물관',
      district: '종로구',
      stayMinutes: 90,
    });
  });

  it('지역과 시작·종료 시각이 없으면 비운다', () => {
    const course = mapCourseDetail({ ...response, region: null, startAt: null, endAt: null });

    expect(course.region).toBeNull();
    expect(course.durationMinutes).toBeNull();
  });

  it('수정된 적이 있으면 공개일로 수정 일시를 쓴다', () => {
    const course = mapCourseDetail({ ...response, updatedAt: '2026-11-12T09:00:00' });

    expect(course.publishedAt).toBe('2026.11.12');
  });

  it('비공개 코스를 표시한다', () => {
    const course = mapCourseDetail({ ...response, visibility: 'PRIVATE' });

    expect(course.isPrivate).toBe(true);
  });
});
