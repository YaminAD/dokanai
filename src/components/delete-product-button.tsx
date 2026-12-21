"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { deleteProductAction } from "@/lib/actions/products";
import { getDictionary, formatMessage } from "@/lib/dictionary";
import type { Locale } from "@/lib/locale";
import { cn } from "@/lib/utils";

export function DeleteProductButton({
  productId,
  productTitle,
  locale,
  className,
}: {
  productId: string;
  productTitle: string;
  locale: Locale;
  className?: string;
}) {
  const router = useRouter();
  const t = getDictionary(locale).products;
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleDelete() {
    if (pending) return;
    const confirmed = window.confirm(formatMessage(t.deleteConfirm, { title: productTitle }));
    if (!confirmed) return;

    setError(null);
    startTransition(async () => {
      try {
        const result = await deleteProductAction(productId);
        if (!result.ok) {
          setError(t.deleteError);
          return;
        }
        router.refresh();
      } catch {
        setError(t.deleteError);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={handleDelete}
        disabled={pending}
        className={cn(
          "btn btn-ghost min-h-11 px-3 text-sm text-red-700 hover:bg-red-50 hover:text-red-800 focus-visible:ring-red-500/25",
          className,
        )}
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Trash2 className="size-4" aria-hidden="true" />
        )}
        {pending ? t.deleting : t.delete}
      </button>
      {error && (
        <p role="alert" className="text-xs font-semibold leading-snug text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
