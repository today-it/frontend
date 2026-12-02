import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

import {
  type KakaoMapInstance,
  type KakaoMapMarker,
  type KakaoMapPosition,
  type KakaoMapsApi,
  loadKakaoMapsSdk,
} from '@/shared/lib';

export type KakaoMapStatus = 'loading' | 'ready' | 'missing-key' | 'error';

export interface KakaoMapPlaceMarker extends KakaoMapPosition {
  id: string | number;
  title: string;
}

interface UseKakaoMapOptions {
  center: KakaoMapPosition;
  level: number;
  markers: KakaoMapPlaceMarker[];
}

interface UseKakaoMapResult {
  containerRef: RefObject<HTMLDivElement | null>;
  status: KakaoMapStatus;
  retry: () => void;
}

/**
 * 카카오 지도 SDK 로드와 지도 인스턴스 / 마커 동기화 상태를 관리하는 훅이다.
 *
 * `NEXT_PUBLIC_KAKAO_MAPS_APP_KEY`가 없으면 `'missing-key'` 상태를 유지한다.
 * 지도가 준비되면 `center` / `level` / `markers` 변경에 맞춰 중심 좌표 / 확대 레벨 / 마커를 갱신하며, 언마운트 또는 재시도 시 마커와 컨테이너 DOM을 정리한다.
 *
 * @param options 지도 초기화 및 동기화 옵션 객체
 * @param options.center 지도 중심 좌표
 * @param options.level 카카오 지도 확대 레벨
 * @param options.markers 지도에 표시할 장소 마커 목록
 * @returns 지도 컨테이너 ref / 현재 로딩 상태 / 로드 재시도 함수를 포함한 객체
 */
export function useKakaoMap({ center, level, markers }: UseKakaoMapOptions): UseKakaoMapResult {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<KakaoMapInstance | null>(null);
  const mapsRef = useRef<KakaoMapsApi | null>(null);
  const mapMarkersRef = useRef<KakaoMapMarker[]>([]);
  const configRef = useRef({ center, level, markers });
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<KakaoMapStatus>(
    process.env.NEXT_PUBLIC_KAKAO_MAPS_APP_KEY ? 'loading' : 'missing-key',
  );

  useEffect(() => {
    configRef.current = { center, level, markers };
  }, [center, level, markers]);

  useEffect(() => {
    let isActive = true;
    const appKey = process.env.NEXT_PUBLIC_KAKAO_MAPS_APP_KEY;
    const container = containerRef.current;

    if (!appKey || !container) return;

    loadKakaoMapsSdk(appKey)
      .then((maps) => {
        if (!isActive) return;

        mapsRef.current = maps;
        const map = new maps.Map(container, {
          center: new maps.LatLng(
            configRef.current.center.latitude,
            configRef.current.center.longitude,
          ),
          level: configRef.current.level,
        });
        mapRef.current = map;
        setStatus('ready');
      })
      .catch(() => {
        if (isActive) setStatus('error');
      });

    return () => {
      isActive = false;
      mapMarkersRef.current.forEach((marker) => marker.setMap(null));
      mapMarkersRef.current = [];
      mapRef.current = null;
      mapsRef.current = null;
      container.replaceChildren();
    };
  }, [attempt]);

  useEffect(() => {
    const map = mapRef.current;
    const maps = mapsRef.current;
    if (status !== 'ready' || !map || !maps) return;

    map.setCenter(new maps.LatLng(center.latitude, center.longitude));
    map.setLevel(level);
    mapMarkersRef.current.forEach((marker) => marker.setMap(null));
    mapMarkersRef.current = markers.map(
      (marker) =>
        new maps.Marker({
          map,
          position: new maps.LatLng(marker.latitude, marker.longitude),
          title: marker.title,
        }),
    );

    return () => {
      mapMarkersRef.current.forEach((marker) => marker.setMap(null));
      mapMarkersRef.current = [];
    };
  }, [center.latitude, center.longitude, level, markers, status]);

  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((current) => current + 1);
  }, []);

  return { containerRef, status, retry };
}
