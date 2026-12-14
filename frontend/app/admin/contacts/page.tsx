"use client";

import { useState } from "react";
import { ContactItem, contacts as initialContacts } from "@/data/mock";
import { formatDate } from "@/lib/format";
import PageHeader from "@/components/admin/PageHeader";
import Table from "@/components/admin/Table";

export default function AdminContactsPage() {
  const [items, setItems] = useState<ContactItem[]>(initialContacts);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");

  const filtered = items
    .filter((c) =>
      `${c.full_name} ${c.email} ${c.subject}`
        .toLowerCase()
        .includes(q.toLowerCase())
    )
    .filter((c) => status === "" || c.status === Number(status));

  function markProcessed(id: number) {
    setItems((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              status: c.status === 1 ? 0 : 1,
              reply_note:
                c.status === 1 ? null : "Đã phản hồi hỗ trợ khách hàng.",
            }
          : c
      )
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Quản lý liên hệ (${filtered.length})`}
        subtitle="Tiếp nhận và theo dõi tình trạng phản hồi yêu cầu tư vấn từ khách hàng"
      />

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3 shadow-xs">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm tên, email, tiêu đề..."
          className="input max-w-xs"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="input max-w-48"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="0">Chưa xử lý</option>
          <option value="1">Đã xử lý</option>
        </select>
      </div>

      <Table
        headers={[
          "Ngày gửi",
          "Người gửi",
          "Tiêu đề",
          "Nội dung",
          "Trạng thái",
          "Thao tác",
        ]}
      >
        {filtered.map((c) => (
          <tr key={c.id} className="hover:bg-slate-50">
            <td className="whitespace-nowrap text-xs text-slate-500">
              {formatDate(c.created_at)}
            </td>
            <td>
              <div className="font-semibold text-slate-900">{c.full_name}</div>
              <div className="text-xs text-slate-400">
                {c.email}
                {c.phone ? ` · ${c.phone}` : ""}
              </div>
            </td>
            <td className="font-medium text-slate-800">{c.subject}</td>
            <td className="max-w-xs text-xs text-slate-600">
              <div className="line-clamp-2">{c.message}</div>
              {c.reply_note && (
                <div className="text-emerald-700 mt-1">
                  ↳ {c.reply_note}
                </div>
              )}
            </td>
            <td>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  c.status === 1
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-800"
                }`}
              >
                {c.status === 1 ? "Đã xử lý" : "Chưa xử lý"}
              </span>
            </td>
            <td className="whitespace-nowrap">
              <button
                type="button"
                onClick={() => markProcessed(c.id)}
                className="text-xs font-bold text-brand hover:underline cursor-pointer"
              >
                {c.status === 1 ? "Mở lại" : "Đánh dấu đã xử lý"}
              </button>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
