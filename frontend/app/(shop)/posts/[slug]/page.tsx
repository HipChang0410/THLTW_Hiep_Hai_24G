import Link from "next/link";
import { notFound } from "next/navigation";
import { postCategories, posts } from "@/data/mock";
import { formatDate } from "@/lib/format";
import PostCard from "@/components/shop/PostCard";

function findPost(slug: string) {
  return posts.find((p) => p.slug === slug && p.status === 1);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return { title: findPost(slug)?.title ?? "Không tìm thấy bài viết" };
}

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = findPost(slug);
  if (!post) notFound();

  const category = postCategories.find((c) => c.id === post.post_category_id);

  // Bài viết cùng chủ đề
  const relatedPosts = posts
    .filter(
      (p) =>
        p.status === 1 &&
        p.published_at &&
        p.post_category_id === post.post_category_id &&
        p.id !== post.id
    )
    .slice(0, 3);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      <article className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 sm:p-9 shadow-xs">
        <nav className="text-xs sm:text-sm text-slate-500 flex flex-wrap items-center gap-1.5">
          <Link href="/" className="hover:text-brand">
            Trang chủ
          </Link>
          <span>/</span>
          <Link href="/posts" className="hover:text-brand">
            Tin tức
          </Link>
          {category && (
            <>
              <span>/</span>
              <Link
                href={`/posts?category=${category.slug}`}
                className="font-semibold text-brand hover:underline"
              >
                {category.name}
              </Link>
            </>
          )}
        </nav>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
          {post.title}
        </h1>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pb-4 border-b border-slate-100">
          {category && (
            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-brand font-bold">
              {category.name}
            </span>
          )}
          <span>Ngày đăng: {formatDate(post.published_at)}</span>
          <span>•</span>
          <span>{post.view_count} lượt xem</span>
        </div>

        <p className="text-base font-semibold text-slate-700 bg-slate-50 rounded-2xl p-4 border-l-4 border-brand">
          {post.summary}
        </p>

        {/* Nội dung bài viết HTML do quản trị viên biên soạn */}
        <div
          className="text-sm sm:text-base text-slate-700 leading-relaxed [&_p]:mb-4 [&_b]:text-slate-900"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        <div className="pt-4 border-t border-slate-100">
          <Link href="/posts" className="btn-outline text-xs">
            ← Quay lại danh sách Tin tức
          </Link>
        </div>
      </article>

      {/* Bài viết cùng chủ đề */}
      {relatedPosts.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900">
            Bài viết cùng chủ đề
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPosts.map((rp) => (
              <PostCard key={rp.id} post={rp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
