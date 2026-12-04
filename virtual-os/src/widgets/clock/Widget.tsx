import { formatDate, formatTime, useClock, useSetting, useWidget } from "@/sdk";
import type { ClockConfig } from "./types";

export default function ClockWidget() {
  const { config, size } = useWidget<ClockConfig>();
  const timeFormat = useSetting("timeFormat");
  const now = useClock(config.showSeconds || config.style === "analog" ? "second" : "minute");
  const short = Math.max(1, Math.min(size.width, size.height));

  if (config.style === "analog") {
    return (
      <div className="flex size-full items-center justify-center gap-4 p-3">
        <AnalogFace date={now} size={short - 24} showSeconds={config.showSeconds} />
        {config.showDate && size.width > size.height * 1.6 && (
          <div className="text-sm font-medium capitalize text-fg-muted">{formatDate(now, "long")}</div>
        )}
      </div>
    );
  }
  return (
    <div className="flex size-full flex-col items-center justify-center px-3 text-center">
      <div className="font-semibold tabular-nums leading-none tracking-tight" style={{ fontSize: Math.min(size.height * 0.42, size.width / (config.showSeconds ? 5.2 : 3.6)) }}>
        {formatTime(now, timeFormat, config.showSeconds)}
      </div>
      {config.showDate && <div className="mt-1.5 truncate text-xs capitalize text-fg-muted">{formatDate(now, "long")}</div>}
    </div>
  );
}

function AnalogFace({ date, size, showSeconds }: { date: Date; size: number; showSeconds: boolean }) {
  const seconds = date.getSeconds();
  const minutes = date.getMinutes() + seconds / 60;
  const hours = (date.getHours() % 12) + minutes / 60;
  const hand = (angle: number, length: number, width: number, color: string) => (
    <line
      x1="50"
      y1="50"
      x2={50 + length * Math.sin((angle * Math.PI) / 180)}
      y2={50 - length * Math.cos((angle * Math.PI) / 180)}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
    />
  );
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={date.toLocaleTimeString()}>
      <circle cx="50" cy="50" r="47" fill="var(--os-surface-2)" stroke="var(--os-border-strong)" />
      {Array.from({ length: 12 }, (_, index) => (
        <line
          key={index}
          x1="50"
          y1="7"
          x2="50"
          y2={index % 3 === 0 ? 14 : 11}
          stroke="var(--os-fg-muted)"
          strokeWidth={index % 3 === 0 ? 2 : 1}
          transform={`rotate(${index * 30} 50 50)`}
        />
      ))}
      {hand(hours * 30, 24, 4, "var(--os-fg)")}
      {hand(minutes * 6, 34, 2.6, "var(--os-fg)")}
      {showSeconds && hand(seconds * 6, 38, 1.2, "var(--os-accent)")}
      <circle cx="50" cy="50" r="3" fill="var(--os-accent)" />
    </svg>
  );
}
