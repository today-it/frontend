import { describe, expect, it } from 'vitest';

import { pickFasterLeg } from './use-course-legs';

describe('pickFasterLeg', () => {
  it('대중교통 경로가 없으면 도보를 쓴다', () => {
    expect(pickFasterLeg('PUBLIC_TRANSPORT', null, 272)).toEqual({
      transport: 'WALKING',
      durationSeconds: 272,
    });
  });

  it('걷는 편이 빠르면 도보를 쓴다', () => {
    expect(pickFasterLeg('PUBLIC_TRANSPORT', 840, 600)).toEqual({
      transport: 'WALKING',
      durationSeconds: 600,
    });
  });

  it('코스 이동수단이 빠르면 그대로 쓴다', () => {
    expect(pickFasterLeg('PUBLIC_TRANSPORT', 420, 600)).toEqual({
      transport: 'PUBLIC_TRANSPORT',
      durationSeconds: 420,
    });
  });

  it('소요 시간이 같으면 코스 이동수단을 쓴다', () => {
    expect(pickFasterLeg('PUBLIC_TRANSPORT', 660, 660)).toEqual({
      transport: 'PUBLIC_TRANSPORT',
      durationSeconds: 660,
    });
  });

  it('도보 경로만 없으면 코스 이동수단을 쓴다', () => {
    expect(pickFasterLeg('CAR', 429, null)).toEqual({
      transport: 'CAR',
      durationSeconds: 429,
    });
  });

  it('양쪽 모두 경로가 없으면 비워 둔다', () => {
    expect(pickFasterLeg('CAR', null, null)).toEqual({
      transport: null,
      durationSeconds: null,
    });
  });
});
