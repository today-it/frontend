import type { CourseDetailResponse } from '@/shared/api';

import { courseConcepts } from '../../_model/course-filters';

export interface CourseDetailPlace {
  id: number;
  placeId: number;
  name: string;
  category: string;
  district: string;
  latitude: number;
  longitude: number;
  stayMinutes: number | null;
  imageSrc: string | null;
}

export interface CourseDetail {
  id: number;
  title: string;
  summary: string | null;
  authorName: string;
  authorImageSrc: string | null;
  region: string | null;
  publishedAt: string;
  durationMinutes: number | null;
  concepts: string[];
  isWriter: boolean;
  isPrivate: boolean;
  liked: boolean;
  scrapped: boolean;
  notices: string[];
  places: CourseDetailPlace[];
}

const placeCategoryLabels: Record<string, string> = {
  RESTAURANT: '음식점',
  CAFE_DESSERT: '카페·디저트',
  EXHIBITION_MUSEUM: '전시·박물관',
  PERFORMANCE: '공연',
  EXPERIENCE: '체험',
  PLAY_LEISURE: '놀이·레저',
  NATURE_WALK: '자연·산책',
  SHOPPING: '쇼핑',
  LANDMARK_VIEW: '명소·전망',
};

export function formatCourseDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return [hours > 0 ? `${hours}시간` : '', rest > 0 || hours === 0 ? `${rest}분` : '']
    .filter(Boolean)
    .join(' ');
}

function formatDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);

  return match ? `${match[1]}.${match[2]}.${match[3]}` : '';
}

function getDurationMinutes(startAt: string | null, endAt: string | null) {
  if (!startAt || !endAt) return null;

  const diff = new Date(endAt).getTime() - new Date(startAt).getTime();

  return Number.isFinite(diff) && diff > 0 ? Math.round(diff / 60000) : null;
}

function getDistrict(address: string) {
  return address.trim().split(/\s+/)[1] ?? '';
}

export function mapCourseDetail(course: CourseDetailResponse): CourseDetail {
  return {
    id: course.courseId,
    title: course.title ?? '',
    summary: course.courseSummary,
    authorName: course.authorDisplayName,
    authorImageSrc: course.authorProfileImageUrl,
    region: course.region
      ? [course.region.sidoName, course.region.sigunguName].filter(Boolean).join(' ')
      : null,
    publishedAt: formatDate(course.updatedAt ?? course.createdAt),
    durationMinutes: getDurationMinutes(course.startAt, course.endAt),
    concepts: course.themes.map(
      (theme) =>
        courseConcepts.find((concept) => concept.id.toUpperCase() === theme)?.label ?? theme,
    ),
    isWriter: course.isWriter,
    isPrivate: course.visibility === 'PRIVATE',
    liked: course.liked,
    scrapped: course.scrapped,
    notices: course.beforeVisit,
    places: course.places.map((place) => ({
      id: place.coursePlaceId,
      placeId: place.placeId,
      name: place.name,
      category: placeCategoryLabels[place.category] ?? place.category,
      district: getDistrict(place.address),
      latitude: place.latitude,
      longitude: place.longitude,
      stayMinutes: place.stayMinutes,
      imageSrc: place.imageUrl,
    })),
  };
}

/** 코스 상세 화면 개발 및 검수용 모의 데이터 */
export const courseDetailFixture: CourseDetail = {
  id: 1,
  title: '성수에서 천천히 걷는 오후',
  summary:
    '성수의 다양한 모습을 하나의 흐름으로 경험할 수 있도록 구성한 코스입니다.\n초반에는 트렌디하고 활기찬 분위기를 즐기고, 후반으로 갈수록 복잡한 도심에서 벗어나 자연 속에서 여유롭게 산책할 수 있도록 동선을 설계했습니다.',
  authorName: '닉네임',
  authorImageSrc: null,
  region: '서울 성동구',
  publishedAt: '2026.11.12',
  durationMinutes: 330,
  concepts: ['여유로움', '로맨틱'],
  isWriter: false,
  isPrivate: false,
  liked: false,
  scrapped: false,
  notices: [
    '주말 오후에는 카페거리가 붐비니 오전 방문을 권장합니다.',
    '대림창고는 전시 일정에 따라 입장 시간이 달라질 수 있습니다.',
    '서울숲은 우천 시 일부 구간 이용이 제한될 수 있습니다.',
  ],
  places: [
    {
      id: 1,
      placeId: 11,
      name: '성수동 카페거리',
      district: '성동구',
      latitude: 37.5447,
      longitude: 127.0557,
      category: '카페·디저트',
      stayMinutes: 60,
      imageSrc: null,
    },
    {
      id: 2,
      placeId: 12,
      name: '대림창고',
      district: '성동구',
      latitude: 37.5417,
      longitude: 127.0545,
      category: '전시·박물관',
      stayMinutes: 90,
      imageSrc: null,
    },
    {
      id: 3,
      placeId: 13,
      name: '성수연방',
      district: '성동구',
      latitude: 37.5425,
      longitude: 127.056,
      category: '쇼핑',
      stayMinutes: 60,
      imageSrc: null,
    },
    {
      id: 4,
      placeId: 14,
      name: '서울숲',
      district: '성동구',
      latitude: 37.5444,
      longitude: 127.0374,
      category: '자연·산책',
      stayMinutes: 90,
      imageSrc: null,
    },
    {
      id: 5,
      placeId: 15,
      name: '한강 뚝섬',
      district: '광진구',
      latitude: 37.5295,
      longitude: 127.0697,
      category: '자연·산책',
      stayMinutes: 30,
      imageSrc: null,
    },
  ],
};
