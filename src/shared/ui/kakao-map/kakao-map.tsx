'use client';

import type { KakaoMapPosition } from '@/shared/lib';
import { cn } from '@/shared/lib';
import { Button } from '@/shared/ui/button';

import { type KakaoMapPlaceMarker, type KakaoMapStatus, useKakaoMap } from './use-kakao-map';

export type { KakaoMapPlaceMarker } from './use-kakao-map';

export interface KakaoMapProps {
  center: KakaoMapPosition;
  markers?: KakaoMapPlaceMarker[];
  level?: number;
  className?: string;
  label?: string;
}

const defaultMarkers: KakaoMapPlaceMarker[] = [];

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

export function KakaoMapStatus({
  status,
  onRetry,
}: {
  status: KakaoMapStatus;
  onRetry?: () => void;
}) {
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
