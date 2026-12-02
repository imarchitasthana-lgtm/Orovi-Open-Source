"use client";

import Image from "next/image";

/** Original sage Loop character artwork; decorative beside accessible text. */
export function OviRobot({ className = "", thinking = false }: { className?: string; thinking?: boolean }) {
  return (
    <span className={`ovi-float inline-flex items-center justify-center ${className}`}>
      <Image
        src="/companion/ovi-loop-v1.png"
        width={1280}
        height={1280}
        sizes="(min-width: 768px) 80px, 68px"
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`h-full w-full select-none object-contain drop-shadow-[0_4px_8px_rgba(68,98,81,.2)] ${thinking ? "motion-safe:animate-pulse" : ""}`}
      />
    </span>
  );
}
