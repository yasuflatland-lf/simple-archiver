import { useEffect, useRef, useState } from "react";

import after from "@/assets/moved.png";
import movie from "@/assets/osaka-reorder.mp4";
import before from "@/assets/queue.png";
import { useLanguage } from "@/language";

const controls = {
  play: { ja: "並べ替えを再生", en: "Play demo", icon: "M6 4L19 12L6 20Z" },
  pause: { ja: "一時停止", en: "Pause", icon: "M8 5V19M16 5V19" },
  resume: { ja: "再生を続ける", en: "Resume", icon: "M6 4L19 12L6 20Z" },
  replay: {
    ja: "もう一度見る",
    en: "Replay",
    icon: "M4 11a8 8 0 1 1 2 7M4 4v7h7",
  },
  move: {
    ja: "Osaka を先頭に移す",
    en: "Move Osaka to the top",
    icon: "M12 20V4M5 11l7-7 7 7",
  },
  reset: {
    ja: "Osaka を2番目に戻す",
    en: "Move Osaka back to second place",
    icon: "M12 4v16M5 13l7 7 7-7",
  },
};

function play(video: HTMLVideoElement) {
  // Playback policies can block autoplay. Keep the manual play button available.
  void video.play().catch(() => {});
}

export function ReorderDemo() {
  const { lang } = useLanguage();
  const ref = useRef<HTMLVideoElement>(null);
  const attempted = useRef(false);
  const [action, setAction] = useState<keyof typeof controls>("play");
  const fallback = action === "move" || action === "reset";

  useEffect(() => {
    const video = ref.current;
    if (!video || !window.IntersectionObserver || !window.matchMedia) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stopMotion = () => {
      if (motion.matches) video.pause();
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          video.pause();
          return;
        }
        if (
          entry.intersectionRatio >= 0.65 &&
          !motion.matches &&
          !attempted.current
        ) {
          attempted.current = true;
          play(video);
        }
      },
      { threshold: [0, 0.65] },
    );
    observer.observe(video);
    motion.addEventListener("change", stopMotion);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", stopMotion);
    };
  }, [fallback]);

  function toggle() {
    if (action === "move" || action === "reset") {
      setAction(action === "move" ? "reset" : "move");
      return;
    }
    const video = ref.current;
    if (!video) return;
    attempted.current = true;
    if (action === "pause") {
      video.pause();
      return;
    }
    if (action === "replay") video.currentTime = 0;
    play(video);
  }

  const moved = action === "reset";
  const stillAlt = moved
    ? {
        ja: "Osaka が先頭になり、出力名は photo_01.zip",
        en: "Osaka is first, with the name photo_01.zip",
      }
    : {
        ja: "Osaka は2番目で、出力名は photo_02.zip",
        en: "Osaka is second, with the name photo_02.zip",
      };
  return (
    <>
      {fallback ? (
        <img
          id="order-preview"
          className="actual"
          width="1088"
          height="416"
          src={moved ? after : before}
          alt={stillAlt[lang]}
        />
      ) : (
        <video
          id="order-preview"
          className="actual"
          width="1088"
          height="416"
          ref={ref}
          src={movie}
          poster={before}
          preload="metadata"
          muted
          playsInline
          aria-describedby="order-copy"
          aria-label={
            lang === "ja"
              ? "Osaka を先頭に移して出力名が変わる様子"
              : "Moving Osaka to the top changes its output name"
          }
          onPlay={() => setAction("pause")}
          onPause={(e) => {
            if (!e.currentTarget.ended)
              setAction(e.currentTarget.currentTime ? "resume" : "play");
          }}
          onEnded={() => setAction("replay")}
          onError={() => setAction("move")}
        />
      )}
      <button
        type="button"
        className="demo-control"
        aria-controls="order-preview"
        onClick={toggle}
      >
        <svg
          width="16"
          height="16"
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeWidth="1.8"
        >
          <path d={controls[action].icon} />
        </svg>
        {controls[action][lang]}
      </button>
    </>
  );
}
