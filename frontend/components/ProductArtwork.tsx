"use client";

import { useState } from "react";
import { resolveImageUrl } from "@/lib/api";

interface ProductArtworkProps {
  name: string;
  thumb?: string | null;
  categorySlug?: string | null;
  brandName?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

export default function ProductArtwork({
  name,
  thumb,
  categorySlug = "",
  brandName,
  size = "md",
  className = "",
}: ProductArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const imageUrl = !imgFailed ? resolveImageUrl(thumb) : null;

  const sizeClass =
    size === "xs"
      ? "h-12 w-12 rounded-xl"
      : size === "sm"
      ? "h-20 w-20 rounded-2xl"
      : size === "lg"
      ? "h-80 sm:h-96 w-full rounded-3xl"
      : "h-48 w-full rounded-2xl";

  if (imageUrl) {
    return (
      <div
        className={`relative bg-slate-100 overflow-hidden shrink-0 ${sizeClass} ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={name}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
        />
        {size !== "xs" && size !== "sm" && brandName && (
          <span className="absolute bottom-2.5 left-2.5 text-[11px] font-semibold bg-slate-900/70 text-white px-2.5 py-0.5 rounded-full backdrop-blur-md">
            {brandName}
          </span>
        )}
      </div>
    );
  }

  const lowerSlug = (categorySlug || "").toLowerCase();
  const lowerName = name.toLowerCase();

  const isLaptop =
    lowerSlug.includes("laptop") ||
    lowerSlug.includes("macbook") ||
    lowerName.includes("macbook") ||
    lowerName.includes("rog") ||
    lowerName.includes("tuf") ||
    lowerName.includes("laptop");
  const isAudio =
    lowerSlug.includes("tai-nghe") ||
    lowerName.includes("tai nghe") ||
    lowerName.includes("airpods") ||
    lowerName.includes("loa");
  const isAccessory =
    lowerSlug.includes("phu-kien") ||
    lowerSlug.includes("sac") ||
    lowerSlug.includes("op-lung") ||
    lowerName.includes("sạc") ||
    lowerName.includes("ốp") ||
    lowerName.includes("chuột") ||
    lowerName.includes("pin dự phòng");

  const theme = isLaptop
    ? {
        bg: "from-slate-900 via-blue-900 to-indigo-700",
        accent: "bg-sky-400/20",
        tag: "Laptop & Hiệu năng",
      }
    : isAudio
    ? {
        bg: "from-violet-800 via-purple-700 to-fuchsia-600",
        accent: "bg-fuchsia-300/20",
        tag: "Âm thanh Hi-Res",
      }
    : isAccessory
    ? {
        bg: "from-emerald-700 via-teal-700 to-cyan-600",
        accent: "bg-emerald-300/20",
        tag: "Phụ kiện chính hãng",
      }
    : {
        bg: "from-slate-900 via-slate-800 to-blue-800",
        accent: "bg-blue-400/20",
        tag: "Smartphone Flagship",
      };

  const iconSize =
    size === "xs"
      ? "w-6 h-6"
      : size === "sm"
      ? "w-9 h-9"
      : size === "lg"
      ? "w-28 h-28"
      : "w-16 h-16";

  return (
    <div
      className={`relative bg-gradient-to-br ${theme.bg} flex flex-col items-center justify-center text-white overflow-hidden shrink-0 select-none ${sizeClass} ${className}`}
    >
      <div
        className={`absolute -right-8 -top-8 w-28 h-28 rounded-full ${theme.accent} blur-xl`}
      />
      <div
        className={`absolute -left-8 -bottom-8 w-24 h-24 rounded-full bg-white/10 blur-lg`}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.14),transparent_55%)]" />

      <div className="relative z-10 flex flex-col items-center justify-center px-3 text-center">
        {isLaptop ? (
          <svg
            className={`${iconSize} opacity-95 drop-shadow`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <rect x="3" y="4" width="18" height="12" rx="2" />
            <path d="M2 19h20" strokeLinecap="round" />
            <path d="M9 16h6" strokeLinecap="round" />
          </svg>
        ) : isAudio ? (
          <svg
            className={`${iconSize} opacity-95 drop-shadow`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
            <rect x="3" y="13" width="4" height="7" rx="1.5" />
            <rect x="17" y="13" width="4" height="7" rx="1.5" />
          </svg>
        ) : isAccessory ? (
          <svg
            className={`${iconSize} opacity-95 drop-shadow`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <path d="M13 2 3 14h7l-1 8 10-12h-7l1-8Z" strokeLinejoin="round" />
          </svg>
        ) : (
          <svg
            className={`${iconSize} opacity-95 drop-shadow`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <rect x="6" y="2" width="12" height="20" rx="2.5" />
            <path d="M10 5h4" strokeLinecap="round" />
            <circle cx="12" cy="18" r="0.8" fill="currentColor" />
          </svg>
        )}

        {size !== "xs" && size !== "sm" && (
          <>
            <span className="mt-2.5 text-[11px] font-semibold tracking-wide bg-white/15 border border-white/15 px-2.5 py-0.5 rounded-full backdrop-blur-sm">
              {brandName || theme.tag}
            </span>
            {size === "lg" && (
              <p className="mt-3 text-sm text-white/80 max-w-xs line-clamp-2 font-medium">
                {name}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
