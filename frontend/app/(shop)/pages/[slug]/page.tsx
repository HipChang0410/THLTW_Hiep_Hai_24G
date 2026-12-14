import Link from "next/link";
import { notFound } from "next/navigation";
import { pages } from "@/data/mock";
import { formatDate } from "@/lib/format";

function findPage(slug: string) {
  return pages.find((p) => p.slug === slug && p.status === 1);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return { title: findPage(slug)?.title ?? "Không tìm thấy trang" };
}

export default async function StaticPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = findPage(slug);
  if (!page) notFound();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <article className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 sm:p-9 shadow-xs">
        <nav className="text-xs sm:text-sm text-slate-500 flex items-center gap-1.5">
          <Link href="/" className="hover:text-brand">
            Trang chủ
          </Link>
          <span>/</span>
          <span className="font-semibold text-slate-800">{page.title}</span>
        </nav>

        <div className="border-b border-slate-100 pb-4">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {page.title}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Cập nhật lần cuối: {formatDate(page.updated_at)}
          </p>
        </div>

        <div
          className="text-sm sm:text-base text-slate-700 leading-relaxed [&_p]:mb-4 [&_b]:text-slate-900"
          dangerouslySetInnerHTML={{ __html: page.content }}
        />

        <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-3">
          <Link href="/products" className="btn text-xs">
            Khám phá sản phẩm
          </Link>
          <Link href="/contact" className="btn-outline text-xs">
            Liên hệ hỗ trợ
          </Link>
        </div>
      </article>
    </div>
  );
}
