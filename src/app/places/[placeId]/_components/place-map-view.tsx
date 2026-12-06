'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

import { TopHeader } from '@/app/_components/top-header';
import { ButtonLink, Icon, KakaoMap, type KakaoMapPlaceMarker } from '@/shared/ui';

import type { PlaceDetail } from '../_model/place-detail';
import {
  getPlaceMapHref,
  getPlaceMapRouteState,
  getSelectedOriginHref,
  type PlaceMapRouteState,
  type PlaceMapScreen,
} from '../_model/place-map';
import { OriginAddressSearch } from './origin-address-search';

interface PlaceMapViewProps {
  /** 지도와 정보 패널에 표시할 장소 상세 정보 */
  place: PlaceDetail;
  /** 표시할 화면 모드 (`'map'` 또는 `'directions'`) */
  screen: PlaceMapScreen;
  /** 서버에서 계산한 초기 도착지 / 출발지 / 이동수단 상태 */
  routeState: PlaceMapRouteState;
}

type OriginStatus = 'loading' | 'ready' | 'unavailable';
type OriginSource = 'selected' | 'current' | null;

interface PlacePanelProps {
  /** 패널에 표시할 장소 상세 정보 */
  place: PlaceDetail;
  /** 길찾기 링크 생성에 사용할 도착지 포함 경로 상태 */
  routeState: PlaceMapRouteState;
}

interface DirectionsPanelProps {
  /** 현재 적용된 출발지 출처 (`'selected'` / `'current'` / `null`) */
  originSource: OriginSource;
  /** 출발지 위치 조회 상태 (`'loading'` / `'ready'` / `'unavailable'`) */
  originStatus: OriginStatus;
  /** 도착지로 표시할 장소 상세 정보 */
  place: PlaceDetail;
  /** 출발지 / 도착지 / 이동수단을 담은 현재 경로 상태 */
  routeState: PlaceMapRouteState;
}

interface RouteLocationProps {
  /** 출발 또는 도착 구분 배지 문구 */
  label: string;
  /** 위치 이름 또는 상태 문구 */
  value: string;
  /** 주소 등 보조 설명 문구 */
  description?: string;
}

interface TransportChipProps {
  /** 칩에 표시할 이동수단 이름 */
  children: string;
  /** 현재 선택된 이동수단 여부 */
  selected: boolean;
}

interface DisabledActionChipProps {
  /** 비활성화 버튼에 표시할 문구 */
  children: string;
}

/**
 * 장소 지도 화면과 길찾기 진입 화면을 렌더링하는 PlaceMapView 컴포넌트입니다.
 *
 * `screen` 값에 따라 장소 정보 패널 또는 길찾기 패널을 지도 위에 표시하며, 길찾기 화면에서 출발지가 전달되지 않은 경우 브라우저 위치 정보로 현재 위치를 조회합니다.
 */
export function PlaceMapView({ place, screen, routeState: initialRouteState }: PlaceMapViewProps) {
  const searchParams = useSearchParams();
  const queryKey = searchParams.toString();
  const routeState = useMemo(() => {
    const query = new URLSearchParams(queryKey);
    const params = Object.fromEntries(
      [...query.keys()].map((key) => {
        const values = query.getAll(key);
        return [key, values.length === 1 ? values[0] : values];
      }),
    );
    return getPlaceMapRouteState(params, initialRouteState.destination);
  }, [queryKey, initialRouteState.destination]);
  const isDirections = screen === 'directions';
  const [currentOrigin, setCurrentOrigin] = useState<PlaceMapRouteState['origin']>(null);
  const [currentStatus, setCurrentStatus] = useState<OriginStatus>('loading');
  const hasSelectedOrigin = routeState.origin !== null;
  const origin = routeState.origin ?? currentOrigin;
  const originStatus = hasSelectedOrigin ? 'ready' : currentStatus;
  const originSource: OriginSource = hasSelectedOrigin
    ? 'selected'
    : currentOrigin
      ? 'current'
      : null;
  const markers = useMemo<KakaoMapPlaceMarker[]>(() => {
    const placeMarker: KakaoMapPlaceMarker = {
      id: place.id,
      title: place.name,
      variant: isDirections ? 'pin' : 'pill',
      ...routeState.destination,
    };

    return origin ? [{ id: 'origin', title: '출발지', ...origin }, placeMarker] : [placeMarker];
  }, [isDirections, origin, place.id, place.name, routeState.destination]);

  useEffect(() => {
    if (!isDirections || hasSelectedOrigin) return;
    let active = true;

    const requestId = window.setTimeout(() => {
      if (!navigator.geolocation) {
        if (active) setCurrentStatus('unavailable');
        return;
      }

      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (!active) return;
          setCurrentOrigin({ latitude: coords.latitude, longitude: coords.longitude });
          setCurrentStatus('ready');
        },
        () => {
          if (!active) return;
          setCurrentOrigin(null);
          setCurrentStatus('unavailable');
        },
        { enableHighAccuracy: false, maximumAge: 0, timeout: 10_000 },
      );
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(requestId);
    };
  }, [isDirections, hasSelectedOrigin]);

  const panOffset = useMemo(() => (isDirections ? undefined : { x: -240, y: 0 }), [isDirections]);

  return (
    <div className="[--spacing-header-height:64px] [--td-size-header-height:64px]">
      <TopHeader navigation="none" showSearchArea={false} />
      <main className="relative h-[calc(100dvh-var(--spacing-header-height))] min-h-[360px] w-full">
        <KakaoMap
          center={routeState.destination}
          className="h-full !min-h-0 w-full rounded-none"
          label={isDirections ? `${place.name} 길찾기 지도` : `${place.name} 지도`}
          markers={markers}
          panOffset={panOffset}
          showZoomControls={!isDirections}
        />
        <aside
          aria-label={isDirections ? '길찾기 정보' : '장소 정보'}
          className={`absolute inset-x-16 top-16 z-10 max-h-[calc(100%-32px)] overflow-y-auto rounded-2xl bg-surface-default p-24 shadow-lg sm:inset-x-auto sm:left-48 sm:w-[440px] ${
            isDirections ? 'border border-border-default' : 'ring-1 ring-border-default ring-inset'
          }`}
        >
          {isDirections ? (
            <DirectionsPanel
              originSource={originSource}
              originStatus={originStatus}
              place={place}
              routeState={routeState}
            />
          ) : (
            <PlacePanel place={place} routeState={routeState} />
          )}
        </aside>
      </main>
    </div>
  );
}

/**
 * 장소 지도 화면에서 장소 이름 / 주소와 상세 이동 / 길찾기 링크를 표시하는 내부 컴포넌트입니다.
 *
 * `routeState.destination` 좌표를 기준으로 길찾기 화면 이동 경로를 생성합니다.
 */
function PlacePanel({ place, routeState }: PlacePanelProps) {
  return (
    <div className="flex flex-col gap-24">
      <Link
        className="inline-flex w-fit items-center gap-8 text-body-b3 text-text-primary hover:underline"
        href={`/places/${encodeURIComponent(place.id)}`}
      >
        <Icon name="chevron-left" size={24} />
        <span>장소 상세 보기</span>
      </Link>
      <div className="flex flex-col gap-8">
        <h1 className="truncate text-heading-h3 text-text-primary">{place.name}</h1>
        <p className="flex items-center gap-4 text-body-b2 text-text-secondary">
          <Icon className="shrink-0" name="map" size={24} tone="muted" />
          <span className="truncate">{place.address}</span>
        </p>
      </div>
      <ButtonLink
        className="h-[60px] w-full bg-surface-cta hover:bg-state-cta-hover active:bg-state-cta-pressed"
        href={getPlaceMapHref(place.id, routeState.destination, 'directions')}
        icon="navigation"
      >
        길찾기
      </ButtonLink>
    </div>
  );
}

/**
 * 길찾기 화면에서 출발지 / 도착지 정보와 이동수단 / 출발지 지정 옵션을 표시하는 내부 컴포넌트입니다.
 *
 * 주소 검색에서 선택한 출발지를 URL에 반영하며, 선택된 이동수단은 `routeState.transport` 값으로 강조합니다.
 */
function DirectionsPanel({ originSource, originStatus, place, routeState }: DirectionsPanelProps) {
  const [searching, setSearching] = useState(false);
  const searchButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const close = () => setSearching(false);
    window.addEventListener('popstate', close);
    return () => window.removeEventListener('popstate', close);
  }, []);
  /**
   * 출발지 주소 검색 입력을 닫고 주소 검색 버튼으로 포커스를 되돌린다.
   */
  function closeSearch() {
    setSearching(false);
    searchButton.current?.focus();
  }
  return (
    <div className="flex flex-col gap-24">
      <Link
        className="w-fit text-body-b3 text-text-brand underline underline-offset-4"
        href={`/places/${encodeURIComponent(place.id)}`}
      >
        ‹ 장소 상세 보기
      </Link>
      <div className="flex flex-col gap-16">
        {searching ? (
          <OriginAddressSearch
            placeId={place.id}
            onCancel={closeSearch}
            onSelect={(address) => {
              closeSearch();
              window.history.pushState(
                null,
                '',
                getSelectedOriginHref(place.id, routeState, address),
              );
            }}
          />
        ) : (
          <RouteLocation
            label="출발"
            value={routeState.originLabel ?? getOriginLabel(originSource, originStatus)}
          />
        )}
        <RouteLocation label="도착" value={place.name} description={place.address} />
      </div>
      <div aria-label="이동수단" className="flex flex-wrap gap-8" role="group">
        <TransportChip selected={routeState.transport === 'walking'}>도보</TransportChip>
        <TransportChip selected={routeState.transport === 'transit'}>대중교통</TransportChip>
        <TransportChip selected={routeState.transport === 'driving'}>자동차</TransportChip>
      </div>
      <div aria-label="출발지 지정 방법" className="flex flex-wrap gap-8" role="group">
        <button
          aria-expanded={searching}
          className="inline-flex h-36 items-center rounded-full border border-border-default bg-surface-default px-20 text-caption-c1 text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          onClick={() => setSearching(true)}
          ref={searchButton}
          type="button"
        >
          주소 검색
        </button>
        <DisabledActionChip>지도에서 선택</DisabledActionChip>
      </div>
    </div>
  );
}

/**
 * 출발지 출처와 조회 상태에 따라 화면에 표시할 출발지 문구를 반환한다.
 *
 * 현재 위치나 선택한 위치가 있으면 해당 문구를 우선 반환하고, 조회 중이면 대기 문구, 사용할 수 없으면 미지정 문구를 반환한다.
 *
 * @param source 현재 적용된 출발지 출처
 * @param status 출발지 위치 조회 상태
 * @returns 화면에 표시할 출발지 안내 문구
 */
function getOriginLabel(source: OriginSource, status: OriginStatus) {
  if (source === 'current') return '현재 위치';
  if (source === 'selected') return '선택한 위치';
  if (status === 'loading') return '현재 위치 확인 중';
  return '출발지 미지정';
}

/**
 * 길찾기 패널에서 출발지 또는 도착지 한 줄 정보를 표시하는 내부 컴포넌트입니다.
 *
 * `label`이 `출발`일 때 상태 변경을 보조기기에 알리기 위해 `aria-live="polite"`를 적용합니다.
 */
function RouteLocation({ label, value, description }: RouteLocationProps) {
  return (
    <div className="flex min-w-0 items-start gap-12">
      <span className="inline-flex h-28 shrink-0 items-center rounded-full bg-surface-subtle px-10 text-caption-c1 text-text-secondary">
        {label}
      </span>
      <div className="flex min-w-0 flex-col gap-4">
        <p
          aria-live={label === '출발' ? 'polite' : undefined}
          className="text-body-b2 break-words text-text-primary"
        >
          {value}
        </p>
        {description ? <p className="text-body-b3 text-text-secondary">{description}</p> : null}
      </div>
    </div>
  );
}

/**
 * 길찾기 패널에서 이동수단 항목을 표시하는 내부 컴포넌트입니다.
 *
 * `selected`가 `true`이면 반전 배경 스타일과 `aria-current="true"` 속성을 적용합니다.
 */
function TransportChip({ children, selected }: TransportChipProps) {
  return (
    <span
      aria-current={selected ? 'true' : undefined}
      className={
        selected
          ? 'inline-flex h-36 items-center rounded-full bg-surface-inverse px-16 text-caption-c1 text-text-inverse'
          : 'inline-flex h-36 items-center rounded-full border border-border-default bg-surface-default px-16 text-caption-c1 text-text-primary'
      }
    >
      {children}
    </span>
  );
}

/**
 * 길찾기 패널에서 비활성화된 출발지 지정 액션 칩을 표시하는 내부 컴포넌트입니다.
 *
 * `disabled` 속성이 고정된 버튼으로 렌더링합니다.
 */
function DisabledActionChip({ children }: DisabledActionChipProps) {
  return (
    <button
      className="inline-flex h-36 cursor-not-allowed items-center rounded-full border border-border-disabled bg-surface-default px-16 text-caption-c1 text-text-disabled"
      disabled
      type="button"
    >
      {children}
    </button>
  );
}
