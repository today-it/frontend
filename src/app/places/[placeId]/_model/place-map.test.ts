import { describe, expect, it } from 'vitest';

import { getPlaceMapHref, getPlaceMapRouteState } from './place-map';

const placeLocation = { latitude: 37.5445, longitude: 127.0557 };

describe('getPlaceMapHref', () => {
  it('장소 지도 진입 URL에 장소 좌표를 구조화해 전달한다', () => {
    expect(getPlaceMapHref('42', placeLocation, 'map')).toBe(
      '/places/42/map?destinationLatitude=37.5445&destinationLongitude=127.0557',
    );
  });

  it('길찾기 진입 URL에 장소 좌표와 기본 이동수단을 전달한다', () => {
    expect(getPlaceMapHref('42', placeLocation, 'directions')).toBe(
      '/places/42/directions?destinationLatitude=37.5445&destinationLongitude=127.0557&transport=walking',
    );
  });
});

describe('getPlaceMapRouteState', () => {
  it('URL에서 전달받은 도착 좌표가 장소 좌표와 일치하면 보존한다', () => {
    expect(
      getPlaceMapRouteState(
        {
          destinationLatitude: String(placeLocation.latitude),
          destinationLongitude: String(placeLocation.longitude),
        },
        placeLocation,
      ).destination,
    ).toEqual(placeLocation);
  });

  it('도착지는 장소 좌표로 고정하고 이동수단을 읽으며 출발지는 미지정으로 둔다', () => {
    expect(
      getPlaceMapRouteState(
        {
          destinationLatitude: '37.5',
          destinationLongitude: '127.1',
          transport: 'driving',
        },
        placeLocation,
      ),
    ).toEqual({
      destination: placeLocation,
      origin: null,
      transport: 'driving',
    });
  });

  it('GPS 좌표는 URL 상태에 포함하지 않고 출발지 미지정 상태를 유지한다', () => {
    expect(
      getPlaceMapRouteState(
        {
          destinationLatitude: String(placeLocation.latitude),
          destinationLongitude: String(placeLocation.longitude),
          transport: 'walking',
        },
        placeLocation,
      ),
    ).toEqual({ destination: placeLocation, origin: null, transport: 'walking' });
  });

  it('명시적으로 전달된 출발지 좌표는 URL 상태에서 보존한다', () => {
    expect(
      getPlaceMapRouteState(
        {
          destinationLatitude: String(placeLocation.latitude),
          destinationLongitude: String(placeLocation.longitude),
          originLatitude: '37.5665',
          originLongitude: '126.978',
        },
        placeLocation,
      ).origin,
    ).toEqual({ latitude: 37.5665, longitude: 126.978 });
  });

  it('URL의 잘못된 도착 좌표와 관계없이 장소 좌표를 사용하고 도보를 기본값으로 둔다', () => {
    expect(
      getPlaceMapRouteState(
        { destinationLatitude: '91', destinationLongitude: '127' },
        placeLocation,
      ),
    ).toEqual({ destination: placeLocation, origin: null, transport: 'walking' });
  });

  it('빈 출발지 좌표를 유효한 위치로 해석하지 않는다', () => {
    expect(
      getPlaceMapRouteState(
        {
          originLatitude: '',
          originLongitude: '',
        },
        placeLocation,
      ).origin,
    ).toBeNull();
  });
});
