"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { VINTAI_MAX_MESSAGE_CHARS, VINTAI_MAX_MESSAGES, type VintaiAction, type VintaiMessage, type VintaiReply } from "@/lib/vintai";

const STORAGE_KEY = "vintai-chat";

export type VintaiStatus = "idle" | "loading" | "error";
export type VintaiErrorKey = "errorRateLimited" | "errorUnavailable" | "errorGeneric";

interface StoredChat {
  messages: VintaiMessage[];
  action: VintaiAction;
}

const EMPTY_CHAT: StoredChat = { messages: [], action: "none" };

class VintaiHttpError extends Error {
  constructor(readonly errorKey: VintaiErrorKey) {
    super(errorKey);
  }
}

function readStoredChat(): StoredChat {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredChat) : EMPTY_CHAT;
  } catch {
    return EMPTY_CHAT;
  }
}

function errorKeyFor(status: number): VintaiErrorKey {
  if (status === 429) return "errorRateLimited";
  if (status === 503) return "errorUnavailable";
  return "errorGeneric";
}

async function requestReply(locale: string, messages: VintaiMessage[], signal: AbortSignal): Promise<VintaiReply> {
  const response = await fetch("/api/vintai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // The server caps history; send only the most recent turns.
    body: JSON.stringify({ locale, messages: messages.slice(-VINTAI_MAX_MESSAGES) }),
    signal,
  });
  if (!response.ok) throw new VintaiHttpError(errorKeyFor(response.status));
  return (await response.json()) as VintaiReply;
}

/** Conversation state for the VinTAI widget, kept in sessionStorage so it survives page navigation. */
export function useVintaiChat(locale: string) {
  // Lazy read is hydration-safe: the stored chat only renders inside the panel, which starts closed.
  const [chat, setChat] = useState<StoredChat>(() => (typeof window === "undefined" ? EMPTY_CHAT : readStoredChat()));
  const [status, setStatus] = useState<VintaiStatus>("idle");
  const [errorKey, setErrorKey] = useState<VintaiErrorKey | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(chat));
    } catch {
      // Private mode or full storage: the chat still works for this page view.
    }
  }, [chat]);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim().slice(0, VINTAI_MAX_MESSAGE_CHARS);
      if (!content || status === "loading") return;
      const history: VintaiMessage[] = [...chat.messages, { role: "user", content }];
      setChat({ messages: history, action: "none" });
      setStatus("loading");
      setErrorKey(null);
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const answer = await requestReply(locale, history, controller.signal);
        setChat({ messages: [...history, { role: "assistant", content: answer.reply }], action: answer.action });
        setStatus("idle");
      } catch (error) {
        if (controller.signal.aborted) return;
        setErrorKey(error instanceof VintaiHttpError ? error.errorKey : "errorGeneric");
        setStatus("error");
      }
    },
    [chat.messages, locale, status],
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setChat(EMPTY_CHAT);
    setStatus("idle");
    setErrorKey(null);
  }, []);

  return { messages: chat.messages, action: chat.action, status, errorKey, send, reset };
}
