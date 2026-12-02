'use client';

import type { KakaoMapPosition } from '@/shared/lib';
import { cn } from '@/shared/lib';
import { Button } from '@/shared/ui/button';

import { type KakaoMapPlaceMarker, type KakaoMapStatus, useKakaoMap } from './use-kakao-map';

export type { KakaoMapPlaceMarker } from './use-kakao-map';

export interface KakaoMapProps {
  /** 지도 중심 좌표 */
  center: KakaoMapPosition;
  /** 지도에 표시할 장소 마커 목록 (기본값: 빈 배열) */
  markers?: KakaoMapPlaceMarker[];
  /** 카카오 지도 확대 레벨 (기본값: `4`) */
  level?: number;
  /** 지도 섹션에 추가로 적용할 CSS 클래스명 */
  className?: string;
  /** 지도 섹션의 접근성 이름 (기본값: `'장소 지도'`) */
  label?: string;
}

export interface KakaoMapStatusProps {
  /** 현재 지도 로딩 상태 */
  status: KakaoMapStatus;
  /** 오류 상태에서 다시 시도 버튼 클릭 시 호출되는 콜백 */
  onRetry?: () => void;
}

const defaultMarkers: KakaoMapPlaceMarker[] = [];

/**
 * 지정한 중심 좌표와 마커 목록을 카카오 지도에 렌더링하는 공용 KakaoMap 컴포넌트입니다.
 *
 * 내부적으로 `useKakaoMap` 훅을 사용해 SDK 로드와 지도 상태 동기화를 처리합니다.
 * 지도가 준비되기 전에는 지도 컨테이너를 숨기고 `KakaoMapStatus`로 로딩 / 앱 키 미설정 / 오류 상태를 표시합니다.
 *
 * @example
 * ```tsx
 * <KakaoMap center={{ latitude: 37.5665, longitude: 126.978 }} markers={markers} />
 * ```
 */
export function KakaoMap({
  center,
  markers = defaultMarkers,
  level = 4,
  className,
  label = '장소 지도',
}: KakaoMapProps) {
  const { containerRef, status, retry } = useKakaoMap({ center, level, markers });

  const isReady = status === 'ready';

  return (
    <section
      aria-label={label}
      className={cn(
        'relative min-h-[320px] overflow-hidden rounded-lg bg-surface-subtle',
        className,
      )}
      data-slot="kakao-map"
    >
      <div
        aria-hidden={!isReady}
        className={cn('absolute inset-0', !isReady && 'invisible')}
        ref={containerRef}
      />
      {!isReady ? <KakaoMapStatus status={status} onRetry={retry} /> : null}
    </section>
  );
}

/**
 * 카카오 지도의 로딩 / 앱 키 미설정 / 오류 상태를 오버레이로 표시하는 공용 KakaoMapStatus 컴포넌트입니다.
 *
 * `status`가 `'ready'`이면 아무것도 렌더링하지 않습니다.
 * `'error'` 상태에서 `onRetry`가 전달되면 다시 시도 버튼을 표시해 콜백을 호출합니다.
 *
 * @param props 지도 상태와 재시도 콜백을 포함한 props 객체
 * @param props.status 현재 지도 로딩 상태
 * @param props.onRetry 오류 상태에서 다시 시도 버튼 클릭 시 호출되는 콜백
 */
export function KakaoMapStatus({ status, onRetry }: KakaoMapStatusProps) {
  if (status === 'ready') return null;

  if (status === 'loading') {
    return (
      <div
        aria-live="polite"
        className="absolute inset-0 flex items-center justify-center text-body-b2 text-text-secondary"
        role="status"
      >
        지도를 불러오는 중이에요.
      </div>
    );
  }

  const isMissingKey = status === 'missing-key';

  return (
    <div
      aria-live="polite"
      className="absolute inset-0 flex flex-col items-center justify-center gap-12 px-20 text-center"
      role="alert"
    >
      <div className="flex flex-col gap-4">
        <p className="text-body-b1 text-text-primary">지도를 표시할 수 없어요.</p>
        <p className="text-body-b3 text-text-secondary">
          {isMissingKey
            ? '지도 서비스 설정이 완료되면 장소 위치를 확인할 수 있어요.'
            : '잠시 후 다시 시도해 주세요.'}
        </p>
      </div>
      {!isMissingKey && onRetry ? (
        <Button onClick={onRetry} size="sm">
          다시 시도
        </Button>
      ) : null}
    </div>
  );
}
