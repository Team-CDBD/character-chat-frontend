"use client";

import { useCallback, useEffect, useRef } from "react";
import { streamChat, toRequestMessages } from "@/lib/api/chat";
import { toApiError } from "@/lib/api/errors";
import { createId } from "@/lib/ids";
import { useAppStore } from "@/lib/store";
import type { Character, ChatMessage } from "@/lib/types";

/** 토큰이 아주 빠르게 들어올 때 렌더 횟수를 줄이기 위한 묶음 주기 */
const FLUSH_INTERVAL_MS = 40;

export function useChat(character: Character | null) {
  const messages = useAppStore((s) => s.messages);
  const abortRef = useRef<AbortController | null>(null);

  const last = messages[messages.length - 1];
  const isStreaming = last?.role === "assistant" && last.status === "streaming";
  const canRegenerate =
    !isStreaming &&
    last?.role === "assistant" &&
    messages.slice(0, -1).some((m) => m.role === "user");

  // 화면을 떠나면 진행 중인 요청을 끊습니다.
  useEffect(() => () => abortRef.current?.abort(), []);

  // 이전 세션에서 "생성 중"으로 남아 버린 메시지(핫리로드 등)를 정리합니다.
  useEffect(() => {
    if (abortRef.current) return;
    const { messages: current, setMessages } = useAppStore.getState();
    if (current.some((m) => m.status === "streaming")) {
      setMessages(current.map((m) => (m.status === "streaming" ? { ...m, status: "stopped" as const } : m)));
    }
  }, []);

  /** history(마지막이 user 메시지)에 대한 assistant 응답을 생성합니다. */
  const run = useCallback(
    async (history: ChatMessage[]) => {
      if (!character) return;

      const assistantId = createId("msg");
      useAppStore.getState().addMessage({ id: assistantId, role: "assistant", content: "", status: "streaming" });

      const controller = new AbortController();
      abortRef.current = controller;

      let buffer = "";
      let received = false;
      let timer: ReturnType<typeof setTimeout> | null = null;

      const flush = () => {
        if (timer) clearTimeout(timer);
        timer = null;
        if (!buffer) return;
        const text = buffer;
        buffer = "";
        useAppStore.getState().appendToMessage(assistantId, text);
      };
      const finish = (patch: Partial<ChatMessage>) => {
        flush();
        useAppStore.getState().updateMessage(assistantId, patch);
      };

      try {
        const stream = streamChat(
          { character, messages: toRequestMessages(history) },
          { signal: controller.signal },
        );
        for await (const chunk of stream) {
          received = true;
          buffer += chunk;
          if (timer === null) timer = setTimeout(flush, FLUSH_INTERVAL_MS);
        }
        if (received) finish({ status: "done" });
        else finish({ status: "error", error: "응답이 비어 있어요." });
      } catch (error) {
        const apiError = toApiError(error);
        if (apiError.kind === "aborted") finish({ status: "stopped" });
        else finish({ status: "error", error: apiError.userMessage });
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [character],
  );

  /** 사용자 메시지를 보내고 응답 스트리밍을 시작합니다. 전송했으면 true. */
  const send = useCallback(
    (raw: string): boolean => {
      const text = raw.trim();
      if (!text || !character || abortRef.current) return false;
      const state = useAppStore.getState();
      state.addMessage({ id: createId("msg"), role: "user", content: text, status: "done" });
      void run(useAppStore.getState().messages);
      return true;
    },
    [character, run],
  );

  /**
   * 마지막 assistant 응답(실패/중단/완료 모두)을 지우고 같은 질문으로 다시 생성합니다.
   * 첫 장면처럼 사용자 발화가 없는 상태에서는 아무 일도 하지 않습니다.
   */
  const regenerate = useCallback((): boolean => {
    if (!character || abortRef.current) return false;
    const state = useAppStore.getState();
    const current = state.messages;
    const lastMessage = current[current.length - 1];
    if (!lastMessage) return false;

    const history = lastMessage.role === "assistant" ? current.slice(0, -1) : current;
    if (history[history.length - 1]?.role !== "user") return false;

    if (lastMessage.role === "assistant") state.removeLastAssistant();
    void run(history);
    return true;
  }, [character, run]);

  /** 생성 중인 응답을 중단합니다. 받은 만큼은 남깁니다. */
  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return { messages, isStreaming, canRegenerate, send, stop, regenerate };
}
