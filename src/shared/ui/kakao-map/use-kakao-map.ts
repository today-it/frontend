import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

import {
  type KakaoMapCustomOverlay,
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
  /** 마커 표시 형태 (`'pin'` 기본 핀, `'pill'` 장소명 라벨 오버레이) */
  variant?: 'pin' | 'pill';
}

interface UseKakaoMapOptions {
  center: KakaoMapPosition;
  level: number;
  markers: KakaoMapPlaceMarker[];
  panOffset?: { x: number; y: number };
}

interface UseKakaoMapResult {
  containerRef: RefObject<HTMLDivElement | null>;
  status: KakaoMapStatus;
  retry: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

/**
 * 장소명과 원형 아이콘을 포함한 파란색 pill 형태의 커스텀 오버레이 DOM 요소를 생성한다.
 *
 * @param title 오버레이에 표시할 장소 이름
 * @returns 카카오 지도 `CustomOverlay`에 전달할 DOM 요소
 */
function createPlacePillOverlayContent(title: string): HTMLElement {
  const primaryColor = 'var(--td-color-primary-600, #2386b8)';

  const wrapper = document.createElement('div');
  Object.assign(wrapper.style, {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    pointerEvents: 'auto',
    filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.18))',
  });

  const pill = document.createElement('div');
  Object.assign(pill.style, {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    height: '40px',
    padding: '6px 14px 6px 6px',
    borderRadius: '9999px',
    backgroundColor: primaryColor,
    color: '#ffffff',
    fontSize: '14px',
    fontWeight: '600',
    lineHeight: '1',
    whiteSpace: 'nowrap',
  });

  const iconCircle = document.createElement('span');
  Object.assign(iconCircle.style, {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '28px',
    height: '28px',
    borderRadius: '9999px',
    backgroundColor: '#ffffff',
    color: primaryColor,
    flexShrink: '0',
  });
  iconCircle.innerHTML =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg>';

  const label = document.createElement('span');
  label.textContent = title;

  const pointer = document.createElement('div');
  Object.assign(pointer.style, {
    width: '0',
    height: '0',
    borderLeft: '7px solid transparent',
    borderRight: '7px solid transparent',
    borderTop: `8px solid ${primaryColor}`,
    marginTop: '-1px',
  });

  pill.append(iconCircle, label);
  wrapper.append(pill, pointer);
  return wrapper;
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
 * @param options.panOffset 데스크톱에서 지도 중심을 픽셀 단위로 이동할 오프셋
 * @returns 지도 컨테이너 ref / 현재 로딩 상태 / 로드 재시도 함수를 포함한 객체
 */
export function useKakaoMap({
  center,
  level,
  markers,
  panOffset,
}: UseKakaoMapOptions): UseKakaoMapResult {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<KakaoMapInstance | null>(null);
  const mapsRef = useRef<KakaoMapsApi | null>(null);
  const mapMarkersRef = useRef<Array<KakaoMapMarker | KakaoMapCustomOverlay>>([]);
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
    if (panOffset && (panOffset.x !== 0 || panOffset.y !== 0) && window.innerWidth >= 640) {
      map.panBy?.(panOffset.x, panOffset.y);
    }
    mapMarkersRef.current.forEach((marker) => marker.setMap(null));
    mapMarkersRef.current = markers.map((marker) => {
      const position = new maps.LatLng(marker.latitude, marker.longitude);
      if (marker.variant === 'pill' && maps.CustomOverlay) {
        return new maps.CustomOverlay({
          map,
          position,
          content: createPlacePillOverlayContent(marker.title),
          yAnchor: 1,
        });
      }

      return new maps.Marker({
        map,
        position,
        title: marker.title,
      });
    });

    return () => {
      mapMarkersRef.current.forEach((marker) => marker.setMap(null));
      mapMarkersRef.current = [];
    };
  }, [center.latitude, center.longitude, level, markers, panOffset, status]);

  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((current) => current + 1);
  }, []);

  const zoomIn = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setLevel(Math.max(1, map.getLevel() - 1), { animate: true });
  }, []);

  const zoomOut = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setLevel(Math.min(14, map.getLevel() + 1), { animate: true });
  }, []);

  return { containerRef, status, retry, zoomIn, zoomOut };
}
