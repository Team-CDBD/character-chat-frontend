"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

type Options = {
  /** 바닥으로 간주할 거리(px) */
  threshold?: number;
};

/**
 * 채팅식 자동 스크롤.
 *  - 바닥에 있으면 새 내용(스트리밍 포함)이 늘어날 때마다 따라 내려감
 *  - 사용자가 위로 스크롤하면 따라가기를 멈추고 isAtBottom=false (→ "최신으로" 버튼)
 *  - 다시 바닥에 닿거나 scrollToBottom()을 부르면 재개
 *
 * @param trigger 값이 바뀔 때마다(메시지 추가/내용 증가 등) 바닥 유지 여부를 확인합니다.
 */
export function useStickToBottom<T extends HTMLElement = HTMLDivElement>(trigger: unknown, { threshold = 64 }: Options = {}) {
  const scrollRef = useRef<T | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const stickRef = useRef(true);
  /** 우리가 마지막으로 스크롤시킨 위치. 이 위치에서 발생한 scroll 이벤트는 사용자 조작이 아님 */
  const programmaticTopRef = useRef<number | null>(null);
  const frameRef = useRef(0);
  const [isAtBottom, setIsAtBottom] = useState(true);

  const distanceFromBottom = (el: HTMLElement) => el.scrollHeight - el.scrollTop - el.clientHeight;

  const syncAtBottom = useCallback(() => {
    const el = scrollRef.current;
    if (el) setIsAtBottom(distanceFromBottom(el) <= threshold);
  }, [threshold]);

  /** 따라가기 상태에서 실제로 바닥으로 내립니다. */
  const jump = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const target = Math.max(0, el.scrollHeight - el.clientHeight);
    if (Math.abs(el.scrollTop - target) > 1) {
      // 우리가 만든 스크롤 이벤트를 "사용자가 위로 올림"으로 오해하지 않도록 위치를 기록
      programmaticTopRef.current = target;
      el.scrollTop = target;
      cancelAnimationFrame(frameRef.current);
      frameRef.current = requestAnimationFrame(() => {
        programmaticTopRef.current = null;
      });
    }
    setIsAtBottom(true);
  }, []);

  const scrollToBottom = useCallback(() => {
    stickRef.current = true;
    jump();
  }, [jump]);

  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ownTop = programmaticTopRef.current;
    if (ownTop !== null && Math.abs(el.scrollTop - ownTop) <= 1) return; // 우리가 내린 스크롤
    const atBottom = distanceFromBottom(el) <= threshold;
    setIsAtBottom(atBottom);
    stickRef.current = atBottom;
  }, [threshold]);

  // 메시지가 늘거나 내용이 길어질 때
  useLayoutEffect(() => {
    if (stickRef.current) jump();
    else syncAtBottom();
  }, [trigger, jump, syncAtBottom]);

  // 레이아웃 크기 변화(가상 리스트 높이 재측정, 이미지, 모바일 키보드 등)
  useEffect(() => {
    const content = contentRef.current;
    const scroller = scrollRef.current;
    if (!content || !scroller || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (stickRef.current) jump();
      else syncAtBottom();
    });
    observer.observe(content);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [jump, syncAtBottom]);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  return { scrollRef, contentRef, isAtBottom, scrollToBottom, onScroll };
}
