import Link from "next/link";
import { Post, postCategories } from "@/data/mock";
import { formatDate } from "@/lib/format";

const POST_VISUALS: Record<number, { img: string; badge: string }> = {
  1: { img: "/images/products/smartphone-pro.jpg", badge: "bg-rose-600" },
  2: { img: "/images/products/laptop-pro.jpg", badge: "bg-amber-500" },
  3: { img: "/images/products/headphones-anc.jpg", badge: "bg-zinc-900" },
};

export default function PostCard({ post }: { post: Post }) {
  const cat = postCategories.find((c) => c.id === post.post_category_id);
  const visual = POST_VISUALS[post.post_category_id] || POST_VISUALS[1];

  return (
    <Link
      href={`/posts/${post.slug}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-zinc-200/80 bg-white hover:border-zinc-400 hover:-translate-y-1 hover:shadow-[0_18px_40px_-15px_rgba(17,17,20,0.12)] transition duration-300"
    >
      <div className="relative aspect-[16/10] bg-[#f3f4f6] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={visual.img}
          alt={post.title}
          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/70 via-zinc-950/10 to-transparent" />
        {cat && (
          <span
            className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold text-white shadow ${visual.badge}`}
          >
            {cat.name}
          </span>
        )}
        <span className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-black/50 backdrop-blur-md text-[11px] font-medium text-white">
          {post.view_count} lượt xem
        </span>
      </div>

      <div className="flex-1 flex flex-col justify-between p-5 space-y-3">
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wide">
            {formatDate(post.published_at)}
          </div>
          <h3 className="font-extrabold text-zinc-950 group-hover:text-rose-600 line-clamp-2 leading-snug text-base transition">
            {post.title}
          </h3>
          <p className="line-clamp-2 text-xs text-zinc-500 leading-relaxed">
            {post.summary}
          </p>
        </div>
        <span className="text-xs font-bold text-zinc-900 group-hover:text-rose-600 inline-flex items-center gap-1 transition">
          Đọc bài viết →
        </span>
      </div>
    </Link>
  );
}
