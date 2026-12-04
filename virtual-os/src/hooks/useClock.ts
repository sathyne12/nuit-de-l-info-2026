import { useEffect, useState } from "react";

/** Date courante, rafraîchie à chaque seconde ou minute (aligné sur l'horloge). */
export function useClock(resolution: "second" | "minute" = "minute"): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const date = new Date();
      setNow(date);
      const delay = resolution === "second" ? 1000 - date.getMilliseconds() : 60_000 - (date.getSeconds() * 1000 + date.getMilliseconds());
      timer = setTimeout(tick, delay + 5);
    };
    tick();
    return () => clearTimeout(timer);
  }, [resolution]);
  return now;
}
