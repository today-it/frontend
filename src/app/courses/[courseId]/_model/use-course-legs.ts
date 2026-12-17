'use client';

import { useEffect, useState } from 'react';

import type { CourseTransport } from '@/shared/api';

import { type CourseDetailPlace, courseLegTransports } from './course-detail';

export interface CourseLeg {
  /** 실제로 경로를 받은 이동수단입니다. 걷는 편이 빠른 구간은 도보입니다. */
  transport: CourseTransport | null;
  durationSeconds: number | null;
}

const EMPTY_LEG: CourseLeg = { transport: null, durationSeconds: null };
const NO_LEGS: CourseLeg[] = [];

function buildPathUrl(from: CourseDetailPlace, to: CourseDetailPlace, transport: CourseTransport) {
  const query = new URLSearchParams({
    transport: courseLegTransports[transport].query,
    originLatitude: String(from.latitude),
    originLongitude: String(from.longitude),
    destinationLatitude: String(to.latitude),
    destinationLongitude: String(to.longitude),
  });

  return `/places/${encodeURIComponent(to.placeId)}/directions/path?${query}`;
}

/** 조회에 실패한 이동수단은 `null`로 돌려줍니다. 함께 조회하는 다른 이동수단 결과까지 버리지 않기 위해서입니다. */
async function fetchDurationSeconds(url: string, signal: AbortSignal) {
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) return null;

    const payload: unknown = await response.json();
    const duration =
      typeof payload === 'object' && payload !== null
        ? (payload as { durationSeconds?: unknown }).durationSeconds
        : null;

    return typeof duration === 'number' ? duration : null;
  } catch {
    return null;
  }
}

/**
 * 코스 이동수단과 도보 중 구간 칩에 쓸 쪽을 고릅니다.
 *
 * 소요 시간이 같으면 코스 이동수단을 씁니다.
 * @param transport 코스 이동수단
 * @param selected 코스 이동수단으로 조회한 소요 시간
 * @param walking 도보로 조회한 소요 시간
 */
export function pickFasterLeg(
  transport: CourseTransport,
  selected: number | null,
  walking: number | null,
): CourseLeg {
  if (selected !== null && (walking === null || selected <= walking)) {
    return { transport, durationSeconds: selected };
  }

  return walking === null ? EMPTY_LEG : { transport: 'WALKING', durationSeconds: walking };
}

/**
 * 장소 사이 구간마다 예상 소요 시간을 조회합니다.
 *
 * 이동수단은 코스를 만들 때 정한 값 하나를 모든 구간에 씁니다.
 * 다만 가까운 구간은 걷는 편이 빠르거나 대중교통 경로가 아예 없어, 도보와 함께 조회해 더 빠른 쪽을 씁니다.
 * @param places 방문 순서대로 정렬된 장소 목록
 * @param transport 코스 이동수단
 * @returns 조회를 마치기 전에는 빈 목록, 마친 뒤에는 장소 수보다 하나 적은 구간 목록
 */
export function useCourseLegs(places: CourseDetailPlace[], transport: CourseTransport | null) {
  const [loaded, setLoaded] = useState<{ key: string; legs: CourseLeg[] }>();
  const legsKey = `${transport ?? ''}:${places.map((place) => place.id).join(',')}`;

  useEffect(() => {
    if (!transport || places.length < 2) return;

    const controller = new AbortController();
    const { signal } = controller;

    async function loadLeg(from: CourseDetailPlace, to: CourseDetailPlace): Promise<CourseLeg> {
      if (!transport) return EMPTY_LEG;

      try {
        if (transport === 'WALKING') {
          const walking = await fetchDurationSeconds(buildPathUrl(from, to, 'WALKING'), signal);

          return walking === null ? EMPTY_LEG : { transport: 'WALKING', durationSeconds: walking };
        }

        const [selected, walking] = await Promise.all([
          fetchDurationSeconds(buildPathUrl(from, to, transport), signal),
          fetchDurationSeconds(buildPathUrl(from, to, 'WALKING'), signal),
        ]);

        return pickFasterLeg(transport, selected, walking);
      } catch {
        return EMPTY_LEG;
      }
    }

    void Promise.all(
      places.slice(0, -1).map((from, index) => loadLeg(from, places[index + 1])),
    ).then((legs) => {
      if (!signal.aborted) setLoaded({ key: legsKey, legs });
    });

    return () => controller.abort();
  }, [legsKey, places, transport]);

  return loaded?.key === legsKey ? loaded.legs : NO_LEGS;
}
