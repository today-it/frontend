import type { CourseDetailResponse } from '@/shared/api';

const COORD_TO_REGION_URL = 'https://dapi.kakao.com/v2/local/geo/coord2regioncode.json';

type CoursePlace = CourseDetailResponse['places'][number];

interface RegionDocument {
  region_type: string;
  region_2depth_name: string;
  region_3depth_name: string;
}

/** `성수동2가`처럼 뒤에 붙는 `N가`를 떼어 `성수동` 형태로 맞춥니다. */
function trimSubDistrict(name: string) {
  return name.replace(/\d+가$/, '');
}

async function fetchDistrict(place: CoursePlace, key: string) {
  const url = `${COORD_TO_REGION_URL}?x=${place.longitude}&y=${place.latitude}`;
  const response = await fetch(url, {
    headers: { Authorization: `KakaoAK ${key}` },
    next: { revalidate: 60 * 60 * 24 },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) return null;

  const payload: unknown = await response.json();
  const documents =
    typeof payload === 'object' && payload !== null
      ? (payload as { documents?: RegionDocument[] }).documents
      : undefined;
  const legal = documents?.find((document) => document.region_type === 'B');

  if (!legal) return null;

  const dong = trimSubDistrict(legal.region_3depth_name);

  return dong ? `${legal.region_2depth_name} ${dong}` : legal.region_2depth_name;
}

/**
 * 장소 좌표를 `중구 중앙동` 형태의 지역 이름으로 바꿉니다.
 *
 * 응답 주소는 도로명과 지번이 섞여 있어 동을 꺼낼 수 없는 장소가 있습니다.
 * 좌표는 모든 장소에 있으므로 좌표만으로 통일해 조회합니다.
 * @param places 코스 상세 응답의 장소 목록
 * @returns 장소 순서에 맞춘 지역 이름. 키가 없거나 조회에 실패한 장소는 `null`
 */
export async function getPlaceDistricts(places: CoursePlace[]) {
  const key = process.env.KAKAO_REST_API_KEY;

  if (!key) return places.map(() => null);

  return Promise.all(places.map((place) => fetchDistrict(place, key).catch(() => null)));
}
