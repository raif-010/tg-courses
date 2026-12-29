"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  Check,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Settings,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { cn, formatTime } from "@/lib/utils";
import PlayerTimeline from "./PlayerTimeline";

export const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;

export function formatRate(rate: number) {
  const label = Number.isInteger(rate)
    ? String(rate)
    : rate.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  return `${label}×`;
}

const QUALITY_LABELS: Record<string, string> = {
  highres: "4K",
  hd2160: "2160p",
  hd1440: "1440p",
  hd1080: "1080p",
  hd720: "720p",
  large: "480p",
  medium: "360p",
  small: "240p",
  tiny: "144p",
};

function qualityLabel(level: string) {
  return QUALITY_LABELS[level] ?? level.toUpperCase();
}

type VolumeSliderProps = {
  value: number;
  onChange: (value: number) => void;
  className?: string;
  label?: string;
};

function VolumeSlider({
  value,
  onChange,
  className,
  label = "Volume",
}: VolumeSliderProps) {
  return (
    <input
      type="range"
      min={0}
      max={100}
      step={1}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      aria-label={label}
      className={cn("tg-volume-slider", className)}
      style={{ "--volume": `${value}%` } as CSSProperties}
    />
  );
}

type PlayerControlsProps = {
  visible: boolean;
  playing: boolean;
  ended: boolean;
  currentTime: number;
  duration: number;
  buffered: number;
  volume: number;
  muted: boolean;
  rate: number;
  quality: string;
  qualityLevels: string[];
  hasPrevious: boolean;
  hasNext: boolean;
  fullscreen: boolean;
  onPlayPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onScrubActiveChange: (active: boolean) => void;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
  onRateChange: (rate: number) => void;
  onQualityChange: (quality: string) => void;
  onToggleFullscreen: () => void;
  onMenuOpenChange: (open: boolean) => void;
  onInteraction: () => void;
};

type MenuKind = "speed" | "settings" | null;

export default function PlayerControls({
  visible,
  playing,
  ended,
  currentTime,
  duration,
  buffered,
  volume,
  muted,
  rate,
  quality,
  qualityLevels,
  hasPrevious,
  hasNext,
  fullscreen,
  onPlayPause,
  onPrevious,
  onNext,
  onSeek,
  onScrubActiveChange,
  onVolumeChange,
  onToggleMute,
  onRateChange,
  onQualityChange,
  onToggleFullscreen,
  onMenuOpenChange,
  onInteraction,
}: PlayerControlsProps) {
  const [menu, setMenu] = useState<MenuKind>(null);
  const [scrubTime, setScrubTime] = useState<number | null>(null);

  const menuRootRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const speedButtonRef = useRef<HTMLButtonElement | null>(null);
  const settingsButtonRef = useRef<HTMLButtonElement | null>(null);

  const silent = muted || volume === 0;
  const VolumeIcon = silent ? VolumeX : volume < 45 ? Volume1 : Volume2;
  const displayTime = scrubTime ?? currentTime;
  const qualityOptions = Array.from(
    new Set(
      qualityLevels.filter(
        (level) => level && level !== "auto" && level !== "default"
      )
    )
  );

  const positionMenu = useCallback(() => {
    const anchor = menuRootRef.current;
    const menuEl = menuRef.current;
    if (!anchor || !menuEl) return;

    const rect = anchor.getBoundingClientRect();
    const gap = 10;
    const edge = 8;
    const spaceAbove = rect.top - gap - edge;
    const spaceBelow = window.innerHeight - rect.bottom - gap - edge;
    const desired = Math.min(menuEl.scrollHeight, 336);
    const placement =
      spaceAbove >= desired || spaceAbove >= spaceBelow ? "above" : "below";
    const available = placement === "above" ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(
      120,
      Math.min(336, Math.floor(available))
    );

    menuEl.dataset.placement = placement;
    menuEl.style.maxHeight = `${maxHeight}px`;
  }, []);

  useLayoutEffect(() => {
    if (menu) positionMenu();
  }, [menu, positionMenu]);

  useEffect(() => {
    if (!menu) return;
    const handleResize = () => positionMenu();
    const handlePageScroll = () => setMenu(null);
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handlePageScroll, { passive: true });
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handlePageScroll);
    };
  }, [menu, positionMenu]);

  useEffect(() => {
    onMenuOpenChange(menu !== null);
  }, [menu, onMenuOpenChange]);

  useEffect(() => {
    return () => onMenuOpenChange(false);
  }, [onMenuOpenChange]);

  useEffect(() => {
    if (!menu) return;

    const handleOutsidePointer = (event: PointerEvent) => {
      if (menuRootRef.current?.contains(event.target as Node)) return;
      setMenu(null);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenu(null);
      if (menu === "speed") {
        speedButtonRef.current?.focus();
      } else {
        settingsButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handleOutsidePointer, true);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menu]);

  const toggleMenu = (next: Exclude<MenuKind, null>) => {
    setMenu((previous) => (previous === next ? null : next));
    onInteraction();
  };

  const closeMenu = () => setMenu(null);

  const handleSeek = (time: number) => {
    onSeek(time);
    onInteraction();
  };

  const handleVolumeChange = (next: number) => {
    onVolumeChange(next);
    onInteraction();
  };

  const handleRateChange = (next: number) => {
    onRateChange(next);
    onInteraction();
  };

  const handleQualityChange = (next: string) => {
    onQualityChange(next);
    onInteraction();
  };

  const handlePlayPause = () => {
    onPlayPause();
    onInteraction();
  };

  const handlePrevious = () => {
    if (!hasPrevious) return;
    closeMenu();
    onPrevious();
    onInteraction();
  };

  const handleNext = () => {
    if (!hasNext) return;
    closeMenu();
    onNext();
    onInteraction();
  };

  const handleToggleMute = () => {
    onToggleMute();
    onInteraction();
  };

  const handleToggleFullscreen = () => {
    onToggleFullscreen();
    onInteraction();
  };

  return (
    <div
      className="tg-player-bar"
      data-visible={visible ? "true" : "false"}
      aria-hidden={visible ? undefined : true}
      inert={!visible}
      role="group"
      aria-label="Video controls"
    >
      <PlayerTimeline
        currentTime={currentTime}
        duration={duration}
        buffered={buffered}
        onSeek={handleSeek}
        onScrubStart={() => {
          setScrubTime(currentTime);
          onScrubActiveChange(true);
          onInteraction();
        }}
        onScrubPreview={(time) => setScrubTime(time)}
        onScrubEnd={() => {
          setScrubTime(null);
          onScrubActiveChange(false);
          onInteraction();
        }}
        onInteraction={onInteraction}
      />

      <div className="tg-player-row">
        <button
          type="button"
          className="tg-player-btn"
          onClick={handlePrevious}
          disabled={!hasPrevious}
          aria-label="Previous lesson"
          title="Previous lesson"
        >
          <SkipBack className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          className="tg-player-play"
          onClick={handlePlayPause}
          aria-label={playing ? "Pause" : ended ? "Replay" : "Play"}
          title={playing ? "Pause" : ended ? "Replay" : "Play"}
        >
          {playing ? (
            <Pause className="h-5 w-5" fill="currentColor" aria-hidden="true" />
          ) : ended ? (
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Play
              className="h-5 w-5 translate-x-px"
              fill="currentColor"
              aria-hidden="true"
            />
          )}
        </button>

        <button
          type="button"
          className="tg-player-btn"
          onClick={handleNext}
          disabled={!hasNext}
          aria-label="Next lesson"
          title="Next lesson"
        >
          <SkipForward className="h-4 w-4" aria-hidden="true" />
        </button>

        <span className="tg-player-time">
          <span className="tg-player-time-current">{formatTime(displayTime)}</span>
          <span className="tg-player-time-sep" aria-hidden="true">
            /
          </span>
          <span className="tg-player-time-total">{formatTime(duration)}</span>
        </span>

        <div className="tg-player-right">
          <div className="tg-player-volume hidden sm:flex">
            <button
              type="button"
              className="tg-player-btn"
              onClick={handleToggleMute}
              aria-label={silent ? "Unmute" : "Mute"}
              aria-pressed={silent}
              title={silent ? "Unmute" : "Mute"}
            >
              <VolumeIcon className="h-4 w-4" aria-hidden="true" />
            </button>
            <VolumeSlider value={volume} onChange={handleVolumeChange} />
          </div>

          <div ref={menuRootRef} className="tg-player-menus">
            <button
              ref={speedButtonRef}
              type="button"
              className="tg-player-btn tg-player-speed-btn hidden sm:inline-flex"
              onClick={() => toggleMenu("speed")}
              aria-label={`Playback speed ${formatRate(rate)}`}
              aria-haspopup="menu"
              aria-expanded={menu === "speed"}
              title="Playback speed"
            >
              {formatRate(rate)}
            </button>

            <button
              ref={settingsButtonRef}
              type="button"
              className="tg-player-btn"
              onClick={() => toggleMenu("settings")}
              aria-label="Player settings"
              aria-haspopup="dialog"
              aria-expanded={menu === "settings"}
              title="Settings"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </button>

            {menu === "speed" && (
              <div
                ref={menuRef}
                className="tg-player-menu tg-player-menu-speed"
                role="menu"
                aria-label="Playback speed"
              >
                <p className="tg-menu-header">
                  <span>Playback speed</span>
                </p>
                <div className="tg-menu-list">
                  {PLAYBACK_RATES.map((option) => {
                    const active = rate === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        className={cn("tg-menu-item", active && "is-active")}
                        onClick={() => {
                          handleRateChange(option);
                          closeMenu();
                        }}
                      >
                        <span>{formatRate(option)}</span>
                        {active && (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {menu === "settings" && (
              <div
                ref={menuRef}
                className="tg-player-menu tg-player-menu-settings"
                role="dialog"
                aria-label="Player settings"
              >
                <div className="tg-menu-header">
                  <span>Settings</span>
                  <button
                    type="button"
                    className="tg-menu-close"
                    onClick={() => closeMenu()}
                    aria-label="Close settings"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="tg-menu-section">
                  <p className="tg-menu-label">Playback speed</p>
                  <div className="tg-speed-grid">
                    {PLAYBACK_RATES.map((option) => {
                      const active = rate === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          className={cn("tg-speed-chip", active && "is-active")}
                          aria-pressed={active}
                          aria-label={`${formatRate(option)} speed`}
                          onClick={() => handleRateChange(option)}
                        >
                          {formatRate(option)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {qualityOptions.length > 1 && (
                  <div className="tg-menu-section">
                    <p className="tg-menu-label">Quality</p>
                    <div className="tg-speed-grid">
                      <button
                        type="button"
                        className={cn(
                          "tg-speed-chip",
                          quality === "auto" && "is-active"
                        )}
                        aria-pressed={quality === "auto"}
                        onClick={() => handleQualityChange("auto")}
                      >
                        Auto
                      </button>
                      {qualityOptions.map((level) => (
                        <button
                          key={level}
                          type="button"
                          className={cn(
                            "tg-speed-chip",
                            quality === level && "is-active"
                          )}
                          aria-pressed={quality === level}
                          onClick={() => handleQualityChange(level)}
                        >
                          {qualityLabel(level)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="tg-menu-section sm:hidden">
                  <p className="tg-menu-label">Volume</p>
                  <div className="tg-menu-volume">
                    <button
                      type="button"
                      className="tg-player-btn"
                      onClick={handleToggleMute}
                      aria-label={silent ? "Unmute" : "Mute"}
                      aria-pressed={silent}
                    >
                      <VolumeIcon className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <VolumeSlider
                      value={volume}
                      onChange={handleVolumeChange}
                      className="tg-volume-slider--fill"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className="tg-player-btn"
            onClick={handleToggleFullscreen}
            aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            aria-pressed={fullscreen}
            title={fullscreen ? "Exit fullscreen" : "Fullscreen"}
          >
            {fullscreen ? (
              <Minimize className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
