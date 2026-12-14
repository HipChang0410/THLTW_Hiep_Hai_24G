import Link from "next/link";
import { Post, postCategories } from "@/data/mock";
import { formatDate } from "@/lib/format";

export default function PostCard({ post }: { post: Post }) {
  const cat = postCategories.find((c) => c.id === post.post_category_id);

  return (
    <Link
      href={`/posts/${post.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white hover:border-blue-300 hover:shadow-md transition"
    >
      <div className="relative flex aspect-video items-center justify-center bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-800 p-5 text-center text-white overflow-hidden">
        <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/10 blur-lg" />
        <div className="relative z-10 space-y-2">
          {cat && (
            <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm">
              {cat.name}
            </span>
          )}
          <div className="text-sm font-bold line-clamp-2 text-white/95">
            {post.title}
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-between p-4 space-y-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{formatDate(post.published_at)}</span>
            <span>{post.view_count} lượt xem</span>
          </div>
          <h3 className="font-bold text-slate-900 group-hover:text-brand line-clamp-2 leading-snug transition">
            {post.title}
          </h3>
          <p className="line-clamp-2 text-xs text-slate-500 leading-relaxed">
            {post.summary}
          </p>
        </div>
        <span className="text-xs font-bold text-brand inline-flex items-center gap-1 pt-1">
          Đọc chi tiết →
        </span>
      </div>
    </Link>
  );
}
