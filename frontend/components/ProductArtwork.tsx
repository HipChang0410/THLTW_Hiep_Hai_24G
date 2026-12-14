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

function resolveStudioFallback(name: string, categorySlug = ""): string {
  const slug = (categorySlug || "").toLowerCase();
  const lower = name.toLowerCase();

  if (
    lower.includes("rog") ||
    lower.includes("tuf") ||
    lower.includes("gaming") ||
    slug.includes("gaming")
  ) {
    return "/images/products/laptop-gaming.jpg";
  }

  if (
    slug.includes("laptop") ||
    slug.includes("macbook") ||
    lower.includes("macbook") ||
    lower.includes("laptop")
  ) {
    return "/images/products/laptop-pro.jpg";
  }

  if (
    lower.includes("loa") ||
    lower.includes("chuột") ||
    lower.includes("mouse") ||
    lower.includes("speaker")
  ) {
    return "/images/products/audio-speaker.jpg";
  }

  if (
    slug.includes("tai-nghe") ||
    lower.includes("tai nghe") ||
    lower.includes("airpods") ||
    lower.includes("wh-1000")
  ) {
    return "/images/products/headphones-anc.jpg";
  }

  if (
    slug.includes("phu-kien") ||
    slug.includes("sac") ||
    slug.includes("op-lung") ||
    lower.includes("sạc") ||
    lower.includes("cáp") ||
    lower.includes("pin dự phòng") ||
    lower.includes("ốp") ||
    lower.includes("anker")
  ) {
    return "/images/products/accessory-gan.jpg";
  }

  return "/images/products/smartphone-pro.jpg";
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
  const customUrl = !imgFailed ? resolveImageUrl(thumb) : null;
  const src = customUrl || resolveStudioFallback(name, categorySlug || "");

  const sizeClass =
    size === "xs"
      ? "h-12 w-12 rounded-xl"
      : size === "sm"
      ? "h-20 w-20 rounded-2xl"
      : size === "lg"
      ? "h-80 sm:h-[420px] w-full rounded-3xl"
      : "h-52 w-full rounded-2xl";

  return (
    <div
      className={`relative bg-[#f3f4f6] overflow-hidden shrink-0 ${sizeClass} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={name}
        onError={() => {
          if (customUrl) setImgFailed(true);
        }}
        className="w-full h-full object-cover group-hover:scale-105 transition duration-500 ease-out"
      />
      {size !== "xs" && size !== "sm" && brandName && (
        <span className="absolute bottom-2.5 left-2.5 text-[11px] font-bold bg-zinc-950/75 text-white px-2.5 py-0.5 rounded-full backdrop-blur-md tracking-wide">
          {brandName}
        </span>
      )}
    </div>
  );
}
