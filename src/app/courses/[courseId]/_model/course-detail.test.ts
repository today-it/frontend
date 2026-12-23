import { describe, expect, it } from 'vitest';

import type { CourseDetailResponse } from '@/shared/api';

import { mapCourseDetail } from './course-detail';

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

  it('좌표로 조회한 지역 이름이 있으면 그 값을 쓴다', () => {
    const course = mapCourseDetail(response, ['종로구 안국동']);

    expect(course.places[0].district).toBe('종로구 안국동');
  });

  it('좌표로 조회한 지역 이름이 없으면 주소에서 구를 꺼낸다', () => {
    const course = mapCourseDetail(response, [null]);

    expect(course.places[0].district).toBe('종로구');
  });

  it('응답 순서와 무관하게 order대로 장소를 정렬한다', () => {
    const [first] = response.places;
    const course = mapCourseDetail({
      ...response,
      places: [
        { ...first, coursePlaceId: 22, name: '세 번째', order: 2 },
        { ...first, coursePlaceId: 21, name: '첫 번째', order: 0 },
        { ...first, coursePlaceId: 23, name: '두 번째', order: 1 },
      ],
    });

    expect(course.places.map((place) => place.name)).toEqual(['첫 번째', '두 번째', '세 번째']);
  });

  it('정렬한 뒤에도 좌표로 조회한 지역 이름을 제자리에 붙인다', () => {
    const [first] = response.places;
    const course = mapCourseDetail(
      {
        ...response,
        places: [
          { ...first, coursePlaceId: 22, name: '나중', order: 1 },
          { ...first, coursePlaceId: 21, name: '먼저', order: 0 },
        ],
      },
      ['종로구 가회동', '종로구 삼청동'],
    );

    expect(course.places.map((place) => [place.name, place.district])).toEqual([
      ['먼저', '종로구 삼청동'],
      ['나중', '종로구 가회동'],
    ]);
  });

  it('코스 소개가 빈 문자열이면 비워 둔다', () => {
    expect(mapCourseDetail({ ...response, courseSummary: '   ' }).summary).toBeNull();
  });

  it('비공개 코스를 표시한다', () => {
    const course = mapCourseDetail({ ...response, visibility: 'PRIVATE' });

    expect(course.isPrivate).toBe(true);
  });
});
