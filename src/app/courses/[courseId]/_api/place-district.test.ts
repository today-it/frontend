import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CourseDetailResponse } from '@/shared/api';

import { getPlaceDistricts } from './place-district';

const fetchMock = vi.fn<typeof fetch>();

const place = {
  latitude: 37.5447,
  longitude: 127.0557,
} as CourseDetailResponse['places'][number];

function regionResponse(...documents: unknown[]) {
  return Response.json({ documents });
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('KAKAO_REST_API_KEY', 'test-server-key');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('getPlaceDistricts', () => {
  it('좌표와 서버 키로 조회해 구와 동을 합친다', async () => {
    fetchMock.mockResolvedValue(
      regionResponse({
        region_type: 'B',
        region_2depth_name: '성동구',
        region_3depth_name: '성수동1가',
      }),
    );

    await expect(getPlaceDistricts([place])).resolves.toEqual(['성동구 성수동']);

    const [url, options] = fetchMock.mock.calls[0];
    const query = new URL(String(url)).searchParams;
    expect(query.get('x')).toBe('127.0557');
    expect(query.get('y')).toBe('37.5447');
    expect(options).toMatchObject({ headers: { Authorization: 'KakaoAK test-server-key' } });
  });

  it('응답이 늦어도 페이지를 막지 않도록 조회를 끊는다', async () => {
    fetchMock.mockResolvedValue(
      regionResponse({
        region_type: 'B',
        region_2depth_name: '성동구',
        region_3depth_name: '성수동1가',
      }),
    );

    await getPlaceDistricts([place]);

    const [, options] = fetchMock.mock.calls[0];
    expect(options?.signal).toBeInstanceOf(AbortSignal);
    expect(options?.next).toEqual({ revalidate: 60 * 60 * 24 });
  });

  it('행정동이 아니라 법정동을 쓴다', async () => {
    fetchMock.mockResolvedValue(
      regionResponse(
        { region_type: 'H', region_2depth_name: '종로구', region_3depth_name: '청운효자동' },
        { region_type: 'B', region_2depth_name: '종로구', region_3depth_name: '통의동' },
      ),
    );

    await expect(getPlaceDistricts([place])).resolves.toEqual(['종로구 통의동']);
  });

  it('동이 비어 있으면 구만 쓴다', async () => {
    fetchMock.mockResolvedValue(
      regionResponse({ region_type: 'B', region_2depth_name: '중구', region_3depth_name: '' }),
    );

    await expect(getPlaceDistricts([place])).resolves.toEqual(['중구']);
  });

  it('서버 키가 없으면 조회하지 않는다', async () => {
    vi.stubEnv('KAKAO_REST_API_KEY', '');

    await expect(getPlaceDistricts([place, place])).resolves.toEqual([null, null]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('법정동이 없거나 조회에 실패한 장소는 비워 둔다', async () => {
    fetchMock
      .mockResolvedValueOnce(regionResponse())
      .mockResolvedValueOnce(new Response('', { status: 500 }))
      .mockRejectedValueOnce(new Error('network'));

    await expect(getPlaceDistricts([place, place, place])).resolves.toEqual([null, null, null]);
  });
});
