"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
} from "react";
import { useChat } from "./chatProvider";
import type { ChatActivityState } from "./types";

const HEARTBEAT_MS = 2000;
const TYPING_IDLE_MS = 2500;

export function useChatActivity(
  otherUserId: string,
  recording: boolean,
) {
  const { connected, sendActivity } = useChat();
  const sourceId = useId();

  const recordingRef = useRef(recording);
  const leavingPage = useRef(false);

  const status = useRef({
    state: "IDLE" as ChatActivityState,
    lastSentAt: 0,
    lastTypedAt: 0,
  });

  const publish = useCallback(
    (state: ChatActivityState) => {
      const now = Date.now();

      if (state === "IDLE") {
        sendActivity(otherUserId, "IDLE", sourceId);

        status.current = {
          state: "IDLE",
          lastSentAt: 0,
          lastTypedAt: 0,
        };

        return;
      }

      if (
        !connected ||
        leavingPage.current ||
        (state === "TYPING" &&
          document.visibilityState !== "visible")
      ) {
        return;
      }

      if (
        status.current.state !== state ||
        now - status.current.lastSentAt >= HEARTBEAT_MS
      ) {
        if (sendActivity(otherUserId, state, sourceId)) {
          status.current.lastSentAt = now;
        }
      }

      status.current.state = state;
    },
    [otherUserId, sourceId, connected, sendActivity],
  );

  const stop = useCallback(
    () => publish("IDLE"),
    [publish],
  );

  const typing = useCallback(() => {
    if (
      recordingRef.current ||
      !connected ||
      document.visibilityState !== "visible"
    ) {
      return;
    }

    status.current.lastTypedAt = Date.now();
    publish("TYPING");
  }, [connected, publish]);

  useEffect(() => {
    recordingRef.current = recording;

    if (recording) {
      publish("RECORDING");
    } else if (status.current.state === "RECORDING") {
      publish("IDLE");
    }
  }, [recording, publish]);

  useEffect(() => {
    const check = () => {
      if (leavingPage.current) return;

      if (recordingRef.current) {
        publish("RECORDING");
      } else if (document.visibilityState !== "visible") {
        if (status.current.state !== "IDLE") {
          publish("IDLE");
        }
      } else if (status.current.state === "TYPING") {
        if (
          Date.now() - status.current.lastTypedAt >=
          TYPING_IDLE_MS
        ) {
          publish("IDLE");
        } else {
          publish("TYPING");
        }
      }
    };

    const onPageHide = () => {
      leavingPage.current = true;
      stop();
    };

    const onPageShow = () => {
      leavingPage.current = false;
      check();
    };

    const timer = setInterval(check, 500);

    document.addEventListener("visibilitychange", check);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);

    return () => {
      clearInterval(timer);

      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);

      sendActivity(otherUserId, "IDLE", sourceId);

      status.current = {
        state: "IDLE",
        lastSentAt: 0,
        lastTypedAt: 0,
      };
    };
  }, [
    otherUserId,
    sourceId,
    publish,
    sendActivity,
    stop,
  ]);

  return { typing, stop };
}