'use client';

import { useEffect, useId, useRef, useState } from 'react';

import type { OriginAddress } from '../_model/origin-address';
import { useOriginAddressSearch } from '../_model/use-origin-address-search';

interface OriginAddressSearchProps {
  /** 주소 검색 API 경로에 사용할 장소 식별자 */
  placeId: string;
  /** 검색 결과에서 출발지 주소를 선택했을 때 호출되는 콜백 */
  onSelect: (address: OriginAddress) => void;
  /** 주소 검색 취소 버튼 클릭 또는 Escape 키 입력 시 호출되는 콜백 */
  onCancel: () => void;
}

/**
 * 길찾기 패널에서 출발지 주소를 검색하고 선택하는 OriginAddressSearch 컴포넌트입니다.
 *
 * 마운트 시 검색 입력창에 포커스를 이동하고, `useOriginAddressSearch` 훅으로 디바운스된 주소 목록과 상태를 표시합니다.
 * 방향키 / Enter / Escape 키보드 탐색을 지원하며, 한글 조합 입력 중에는 검색 요청과 키보드 단축 동작을 보류합니다.
 */
export function OriginAddressSearch({ placeId, onSelect, onCancel }: OriginAddressSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const [input, setInput] = useState('');
  const [composing, setComposing] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const search = useOriginAddressSearch(placeId, input, composing);
  const expanded = search.status === 'ready' && search.results.length > 0;
  const active = expanded && activeIndex < search.results.length ? activeIndex : -1;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div
      className="flex min-w-0 flex-col gap-8"
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing || composing) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          onCancel();
        }
      }}
    >
      <label className="flex flex-col gap-4 rounded-xl border-2 border-border-focus bg-surface-default px-16 py-12">
        <span className="text-caption-c1 text-text-tertiary">출발</span>
        <input
          aria-activedescendant={active >= 0 ? `${id}-option-${active}` : undefined}
          aria-autocomplete="list"
          aria-controls={expanded ? `${id}-results` : undefined}
          aria-describedby={`${id}-status`}
          aria-expanded={expanded}
          aria-label="출발지 주소 검색"
          autoComplete="off"
          className="w-full min-w-0 bg-transparent text-body-b1 text-text-primary outline-none placeholder:text-text-muted"
          maxLength={100}
          onChange={(event) => {
            setInput(event.target.value);
            setActiveIndex(-1);
          }}
          onCompositionEnd={() => setComposing(false)}
          onCompositionStart={() => setComposing(true)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || composing) return;
            if (expanded && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
              event.preventDefault();
              const next =
                event.key === 'ArrowDown'
                  ? (active + 1) % search.results.length
                  : (active <= 0 ? search.results.length : active) - 1;
              setActiveIndex(next);
              document.getElementById(`${id}-option-${next}`)?.scrollIntoView({ block: 'nearest' });
            } else if (event.key === 'Enter') {
              event.preventDefault();
              if (active >= 0) onSelect(search.results[active]);
            }
          }}
          placeholder="주소를 입력해주세요"
          ref={inputRef}
          role="combobox"
          value={input}
        />
      </label>
      {expanded ? (
        <ul
          aria-label="출발지 주소 검색 결과"
          className="max-h-[240px] overflow-y-auto rounded-xl border border-border-default bg-surface-default py-8"
          id={`${id}-results`}
          role="listbox"
        >
          {search.results.map((address, index) => (
            <li
              key={`${address.latitude}/${address.longitude}/${address.label}`}
              role="presentation"
            >
              <button
                aria-selected={active === index}
                className="min-h-option-row w-full cursor-pointer px-16 py-12 text-left text-caption-c1 break-words text-text-primary hover:bg-state-hover aria-selected:bg-state-hover"
                id={`${id}-option-${index}`}
                onClick={() => onSelect(address)}
                onMouseMove={() => setActiveIndex(index)}
                role="option"
                tabIndex={-1}
                type="button"
              >
                {address.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <p
        aria-live="polite"
        className="text-caption-c1 text-text-secondary"
        id={`${id}-status`}
        role="status"
      >
        {search.status === 'idle'
          ? '주소를 2자 이상 입력해주세요.'
          : search.status === 'loading'
            ? '주소 검색 중'
            : search.status === 'error'
              ? search.message
              : search.results.length === 0
                ? '검색 결과가 없습니다. 다른 주소를 입력해주세요.'
                : `검색 결과 ${search.results.length}개`}
      </p>
      <div className="flex gap-16">
        {search.status === 'error' ? (
          <button
            className="text-body-b3 text-text-brand underline underline-offset-4"
            onClick={search.retry}
            type="button"
          >
            다시 시도
          </button>
        ) : null}
        <button
          className="text-body-b3 text-text-secondary underline underline-offset-4"
          onClick={onCancel}
          type="button"
        >
          주소 검색 취소
        </button>
      </div>
    </div>
  );
}
