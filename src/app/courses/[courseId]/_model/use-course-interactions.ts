'use client';

import { useState } from 'react';

import { useLoginModalStore } from '@/app/_model/login-modal-store';
import { useSessionStore } from '@/app/_model/session-store';
import { isApiError, likeCourse, scrapCourse, unscrapCourse } from '@/shared/api';

interface UseCourseInteractionsOptions {
  courseId: number;
  initialLiked: boolean;
  initialScrapped: boolean;
  onNotice: (title: string) => void;
}

/**
 * 코스 상세의 스크랩(POST/DELETE)과 좋아요(POST) 상호작용을 관리합니다.
 * 비회원은 로그인 모달을 열고, 중복 클릭을 막으며, 실패 시 상태를 되돌립니다.
 * 좋아요는 취소 API가 없어 등록만 요청합니다.
 */
export function useCourseInteractions({
  courseId,
  initialLiked,
  initialScrapped,
  onNotice,
}: UseCourseInteractionsOptions) {
  const member = useSessionStore((state) => state.member);
  const openLogin = useLoginModalStore((state) => state.openLogin);
  const [liked, setLiked] = useState(initialLiked);
  const [scrapped, setScrapped] = useState(initialScrapped);
  const [isScrapPending, setIsScrapPending] = useState(false);
  const [isLikePending, setIsLikePending] = useState(false);

  async function toggleScrap() {
    if (!member) {
      openLogin();
      return;
    }
    if (isScrapPending) return;

    const nextScrapped = !scrapped;
    setIsScrapPending(true);
    setScrapped(nextScrapped);

    try {
      if (nextScrapped) {
        await scrapCourse(courseId);
        onNotice('스크랩했어요');
      } else {
        await unscrapCourse(courseId);
        onNotice('스크랩을 취소했어요');
      }
    } catch (error) {
      setScrapped(!nextScrapped);
      onNotice(
        isApiError(error, 401)
          ? '로그인 후 이용할 수 있어요.'
          : '스크랩 처리에 실패했어요. 다시 시도해 주세요.',
      );
    } finally {
      setIsScrapPending(false);
    }
  }

  async function requestLike() {
    if (!member) {
      openLogin();
      return;
    }
    if (liked || isLikePending) return;

    setIsLikePending(true);
    setLiked(true);

    try {
      await likeCourse(courseId);
    } catch (error) {
      // 이미 좋아요한 코스라는 응답은 누르려던 결과와 같으므로 누른 상태로 둡니다.
      if (isApiError(error, 409, 'COURSE_ALREADY_LIKED')) return;

      setLiked(false);
      onNotice(
        isApiError(error, 401)
          ? '로그인 후 이용할 수 있어요.'
          : '좋아요 처리에 실패했어요. 다시 시도해 주세요.',
      );
    } finally {
      setIsLikePending(false);
    }
  }

  return { liked, scrapped, isScrapPending, isLikePending, toggleScrap, requestLike };
}
