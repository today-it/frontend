import type { CourseDetailResponse, CourseTransport } from '@/shared/api';

import { courseConcepts } from '../../_model/course-filters';
import { coursePlaceCategoryLabels, formatCourseDuration } from '../../_model/course-response';

/** 코스 상세 응답의 카테고리는 문자열이라 코스 홈의 라벨 표를 문자열 키로 읽습니다. */
const categoryLabels: Record<string, string> = coursePlaceCategoryLabels;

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
  transport: CourseTransport | null;
  concepts: string[];
  isWriter: boolean;
  isPrivate: boolean;
  liked: boolean;
  scrapped: boolean;
  notices: string[];
  places: CourseDetailPlace[];
}

/** 코스 이동수단별 경로 API 쿼리 값과 구간 칩에 쓰는 이름입니다. */
export const courseLegTransports = {
  WALKING: { query: 'walking', label: '도보' },
  PUBLIC_TRANSPORT: { query: 'transit', label: '대중교통' },
  CAR: { query: 'driving', label: '자동차' },
} as const satisfies Record<CourseTransport, { query: string; label: string }>;

/**
 * 장소 사이 구간 칩에 쓸 문구를 만듭니다.
 *
 * 이동수단은 코스를 만들 때 정한 값 하나를 모든 구간에 씁니다.
 * @param transport 코스 이동수단
 * @param durationSeconds 경로 API가 준 소요 시간
 * @returns 이동수단이나 소요 시간이 없으면 `null`
 */
export function formatCourseLegLabel(
  transport: CourseTransport | null,
  durationSeconds: number | null,
) {
  if (!transport || durationSeconds === null) return null;

  const minutes = Math.max(1, Math.round(durationSeconds / 60));

  return `${courseLegTransports[transport].label} ${formatCourseDuration(minutes)}`;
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

/**
 * 코스 상세 응답을 화면에서 쓰는 형태로 바꿉니다.
 *
 * @param course 코스 상세 응답
 * @param districts 좌표로 조회한 `구 동` 목록. 응답의 장소 순서를 따르며, 없는 자리는 주소에서 구만 꺼내 씁니다.
 */
export function mapCourseDetail(
  course: CourseDetailResponse,
  districts: (string | null)[] = [],
): CourseDetail {
  // 응답이 방문 순서대로 내려온다는 보장이 없어 order로 정렬하되, districts를 찾을 응답 순서를 함께 들고 갑니다.
  const orderedPlaces = course.places
    .map((place, index) => ({ place, responseIndex: index }))
    .sort((a, b) => a.place.order - b.place.order);

  return {
    id: course.courseId,
    title: course.title ?? '',
    summary: course.courseSummary?.trim() || null,
    authorName: course.authorDisplayName,
    authorImageSrc: course.authorProfileImageUrl,
    region: course.region
      ? [course.region.sidoName, course.region.sigunguName].filter(Boolean).join(' ')
      : null,
    publishedAt: formatDate(course.updatedAt ?? course.createdAt),
    transport: course.transport,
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
    places: orderedPlaces.map(({ place, responseIndex }) => ({
      id: place.coursePlaceId,
      placeId: place.placeId,
      name: place.name,
      category: categoryLabels[place.category] ?? place.category,
      district: districts[responseIndex] ?? getDistrict(place.address),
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
  transport: 'WALKING',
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
