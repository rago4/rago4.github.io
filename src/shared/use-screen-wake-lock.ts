import { useEffect } from "preact/hooks";

type WakeLockState =
  | { status: "idle" | "disposed" }
  | { status: "requesting" }
  | { status: "held"; lock: WakeLockSentinel };

export function useScreenWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !("wakeLock" in navigator)) return;

    let state: WakeLockState = { status: "idle" };

    function release(next: "idle" | "disposed") {
      const previous = state;
      state = { status: next };
      if (previous.status === "held") void previous.lock.release().catch(() => {});
    }

    async function update() {
      if (document.visibilityState !== "visible") {
        release("idle");
        return;
      }
      if (state.status === "requesting" || (state.status === "held" && !state.lock.released))
        return;

      const request = { status: "requesting" } as const;
      state = request;
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (state === request) state = { status: "held", lock };
        else await lock.release();
      } catch {
        if (state === request) state = { status: "idle" };
      }
    }

    void update();
    document.addEventListener("visibilitychange", update);
    return () => {
      document.removeEventListener("visibilitychange", update);
      release("disposed");
    };
  }, [enabled]);
}
