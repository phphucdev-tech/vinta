"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { VintaiAction, VintaiMessage } from "@/lib/vintai";
import { VINTAI_MAX_MESSAGE_CHARS } from "@/lib/vintai";
import { useVintaiChat, type VintaiErrorKey, type VintaiStatus } from "./useVintaiChat";
import { VinTaiLead } from "./VinTaiLead";

const MASCOT_SRC = "/illustrations/scene/ma-wave-240.webp";
const PANEL_ID = "vintai-panel";

type VinTaiProps = {
  /** Zalo link from admin contact settings; only http(s) links are rendered. */
  zaloUrl: string;
};

function safeHttpUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : null;
  } catch {
    return null;
  }
}

type ChatLogProps = {
  messages: VintaiMessage[];
  status: VintaiStatus;
  errorKey: VintaiErrorKey | null;
  action: VintaiAction;
  zaloUrl: string | null;
  onSuggest: (text: string) => void;
};

function ChatLog({ messages, status, errorKey, action, zaloUrl, onSuggest }: ChatLogProps) {
  const t = useTranslations("vintai");
  const endRef = useRef<HTMLDivElement>(null);
  const isEmpty = messages.length === 0;
  const showZalo = Boolean(zaloUrl) && (action === "handoff_zalo" || status === "error");

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, status, action]);

  return (
    <div className="vintai-log" aria-live="polite">
      <p className="vintai-bubble vintai-bubble-bot">{t("greeting")}</p>
      {isEmpty ? (
        <div className="vintai-chips">
          {(t.raw("suggestions") as string[]).map((suggestion) => (
            <button key={suggestion} type="button" className="vintai-chip" onClick={() => onSuggest(suggestion)}>
              {suggestion}
            </button>
          ))}
        </div>
      ) : null}
      {messages.map((message, index) => (
        <p key={`${index}-${message.role}`} className={`vintai-bubble vintai-bubble-${message.role === "user" ? "user" : "bot"}`}>
          {message.content}
        </p>
      ))}
      {status === "loading" ? (
        <p className="vintai-bubble vintai-bubble-bot vintai-typing" aria-label={t("typing")}>
          <span />
          <span />
          <span />
        </p>
      ) : null}
      {errorKey ? <p className="vintai-note vintai-note-bad">{t(errorKey)}</p> : null}
      {action === "collect_phone" ? <VinTaiLead messages={messages} /> : null}
      {showZalo && zaloUrl ? (
        <a className="btn btn-ink vintai-zalo" href={zaloUrl} target="_blank" rel="noopener noreferrer">
          {t("zalo")}
        </a>
      ) : null}
      <div ref={endRef} />
    </div>
  );
}

type ComposerProps = {
  isBusy: boolean;
  onSend: (text: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
};

function Composer({ isBusy, onSend, inputRef }: ComposerProps) {
  const t = useTranslations("vintai");
  const [draft, setDraft] = useState("");
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.trim() || isBusy) return;
    onSend(draft);
    setDraft("");
  };

  return (
    <form className="vintai-composer" onSubmit={handleSubmit}>
      <label htmlFor="vintai-input" className="visually-hidden">
        {t("placeholder")}
      </label>
      <input
        ref={inputRef}
        id="vintai-input"
        className="vintai-input"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={t("placeholder")}
        maxLength={VINTAI_MAX_MESSAGE_CHARS}
        autoComplete="off"
      />
      <button type="submit" className="vintai-send" disabled={isBusy || !draft.trim()}>
        {t("send")}
      </button>
    </form>
  );
}

/** Floating site assistant: launcher with Mã, a chat panel, phone capture and Zalo handoff. */
export function VinTai({ zaloUrl }: VinTaiProps) {
  const t = useTranslations("vintai");
  const locale = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const { messages, action, status, errorKey, send, reset } = useVintaiChat(locale);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const safeZalo = safeHttpUrl(zaloUrl);

  const close = useCallback(() => {
    setIsOpen(false);
    launcherRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, close]);

  return (
    <div className="vintai" data-open={isOpen}>
      {isOpen ? (
        <section id={PANEL_ID} className="vintai-panel" role="dialog" aria-label={t("title")}>
          <header className="vintai-head">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={MASCOT_SRC} alt="" width={40} height={60} className="vintai-head-art" />
            <div>
              <p className="vintai-title">{t("title")}</p>
              <p className="vintai-subtitle">{t("subtitle")}</p>
            </div>
            {messages.length > 0 ? (
              <button type="button" className="vintai-reset" onClick={reset}>
                {t("reset")}
              </button>
            ) : null}
            <button type="button" className="vintai-close" onClick={close} aria-label={t("close")}>
              ×
            </button>
          </header>
          <ChatLog messages={messages} status={status} errorKey={errorKey} action={action} zaloUrl={safeZalo} onSuggest={send} />
          <Composer isBusy={status === "loading"} onSend={send} inputRef={inputRef} />
          <p className="vintai-disclaimer">{t("disclaimer")}</p>
        </section>
      ) : null}
      <button
        ref={launcherRef}
        type="button"
        className="vintai-launcher"
        aria-expanded={isOpen}
        aria-controls={PANEL_ID}
        onClick={() => (isOpen ? close() : setIsOpen(true))}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={MASCOT_SRC} alt="" width={56} height={84} className="vintai-launcher-art" />
        <span className="vintai-launcher-label">{t("launcher")}</span>
      </button>
    </div>
  );
}
