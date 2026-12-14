"use client";

import { FormEvent, ReactNode, useState } from "react";

interface DemoFormProps {
  children: ReactNode;
  className?: string;
  message?: string;
  onValidSubmit?: (formData: FormData) => void;
}

export default function DemoForm({
  children,
  className = "",
  message = "Đã ghi nhận thông tin thành công.",
  onValidSubmit,
}: DemoFormProps) {
  const [done, setDone] = useState(false);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (onValidSubmit) {
      onValidSubmit(new FormData(e.currentTarget));
    }
    setDone(true);
  }

  return (
    <form onSubmit={handleSubmit} className={className}>
      {done && (
        <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-700">
          ✓ {message}
        </p>
      )}
      {children}
    </form>
  );
}
