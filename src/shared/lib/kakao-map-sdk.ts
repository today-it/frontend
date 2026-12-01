export interface KakaoMapPosition {
  latitude: number;
  longitude: number;
}

export interface KakaoMapInstance {
  setCenter(position: KakaoMapLatLng): void;
  setLevel(level: number): void;
}

export interface KakaoMapMarker {
  setMap(map: KakaoMapInstance | null): void;
}

export interface KakaoMapLatLng {
  readonly latitude: number;
  readonly longitude: number;
}

export interface KakaoMapsApi {
  LatLng: new (latitude: number, longitude: number) => KakaoMapLatLng;
  Map: new (
    container: HTMLElement,
    options: { center: KakaoMapLatLng; level: number },
  ) => KakaoMapInstance;
  Marker: new (options: {
    map: KakaoMapInstance;
    position: KakaoMapLatLng;
    title?: string;
  }) => KakaoMapMarker;
  load(callback: () => void): void;
}

interface KakaoMapsWindow extends Window {
  kakao?: { maps?: KakaoMapsApi };
}

let sdkPromise: Promise<KakaoMapsApi> | null = null;

function getMapsApi() {
  return (window as KakaoMapsWindow).kakao?.maps;
}

function waitForMapsApi() {
  return new Promise<KakaoMapsApi>((resolve, reject) => {
    const maps = getMapsApi();
    if (!maps) {
      reject(new Error('카카오 지도 SDK를 사용할 수 없습니다.'));
      return;
    }

    maps.load(() => resolve(maps));
  });
}

export function loadKakaoMapsSdk(appKey: string): Promise<KakaoMapsApi> {
  if (!appKey) {
    return Promise.reject(new Error('카카오 지도 앱 키가 설정되지 않았습니다.'));
  }

  if (sdkPromise) return sdkPromise;

  let sdkScript: HTMLScriptElement | null = null;

  sdkPromise = new Promise<void>((resolve, reject) => {
    if (getMapsApi()) {
      resolve();
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>('script[src*="/maps/sdk.js"]');
    const script = existingScript ?? document.createElement('script');
    sdkScript = script;

    const handleLoad = () => {
      script.dataset.loaded = 'true';
      resolve();
    };
    const handleError = () => {
      reject(new Error('카카오 지도 SDK를 불러오지 못했습니다.'));
    };

    script.addEventListener('load', handleLoad, { once: true });
    script.addEventListener('error', handleError, { once: true });

    if (!existingScript) {
      script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(appKey)}&autoload=false`;
      script.async = true;
      script.dataset.kakaoMapSdk = 'true';
      document.head.append(script);
    } else if (script.dataset.loaded === 'true') {
      handleLoad();
    }
  })
    .then(waitForMapsApi)
    .catch((error: unknown) => {
      sdkScript?.remove();
      sdkPromise = null;
      throw error;
    });

  return sdkPromise;
}
