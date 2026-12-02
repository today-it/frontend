'use client';

import { useEffect, useState } from 'react';

import {
  type OriginAddress,
  originAddressQuerySchema,
  originAddressResultsSchema,
} from './origin-address';

type SearchResult = {
  query: string;
  attempt: number;
  status: 'ready' | 'error';
  results: OriginAddress[];
  message: string;
};

/**
 * 출발지 주소 검색 입력을 디바운스(300ms)해 서버 프록시 API로 조회하는 훅이다.
 *
 * 검색어가 유효하지 않거나 한글 조합 입력 중(`composing`)이면 요청을 보내지 않고 `'idle'` 상태를 유지한다.
 * 입력이 바뀌거나 재시도할 때 이전 요청을 `AbortController`로 취소하고, 응답 상태 코드(503 / 429 / 기타 오류)에 맞는 안내 문구를 반환한다.
 *
 * @param placeId 주소 검색 요청 경로에 포함할 장소 식별자
 * @param input 사용자가 입력한 출발지 주소 검색어
 * @param composing IME 조합 입력 진행 여부
 * @returns 검색 상태 / 결과 목록 / 오류 문구 / 재시도 함수를 포함한 객체
 */
export function useOriginAddressSearch(placeId: string, input: string, composing: boolean) {
  const query = input.trim();
  const valid = originAddressQuerySchema.safeParse(query).success && !composing;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<SearchResult | null>(null);

  useEffect(() => {
    if (!valid) return;
    const controller = new AbortController();
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/places/${encodeURIComponent(placeId)}/directions/address-search?${new URLSearchParams({ query })}`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          const message =
            response.status === 503
              ? '주소 검색을 준비 중입니다. 잠시 후 다시 시도해주세요.'
              : response.status === 429
                ? '검색 요청이 많습니다. 잠시 후 다시 시도해주세요.'
                : '주소를 검색하지 못했습니다. 다시 시도해주세요.';
          if (active) setResult({ query, attempt, status: 'error', results: [], message });
          return;
        }
        const { results } = originAddressResultsSchema.parse(await response.json());
        if (active) setResult({ query, attempt, status: 'ready', results, message: '' });
      } catch {
        if (active)
          setResult({
            query,
            attempt,
            status: 'error',
            results: [],
            message: '주소를 검색하지 못했습니다. 다시 시도해주세요.',
          });
      }
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [placeId, query, valid, attempt]);

  const current = valid && result?.query === query && result.attempt === attempt ? result : null;
  return {
    status: !valid ? 'idle' : (current?.status ?? 'loading'),
    results: current?.results ?? [],
    message: current?.message ?? '',
    retry: () => setAttempt((value) => value + 1),
  };
}
