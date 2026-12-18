export function ShareToast({ copied, fallbackUrl }: { copied: boolean; fallbackUrl?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute inset-x-4 bottom-4 z-20 flex justify-center"
    >
      <span className={`bg-foreground px-3.5 py-1.5 text-xs font-medium text-background shadow-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-150 ${fallbackUrl ? "pointer-events-auto rounded-xl break-all select-all" : "rounded-full"}`}>
        {copied ? "分享链接已复制到剪贴板" : fallbackUrl ?? "复制失败，请手动复制地址栏链接"}
      </span>
    </div>
  );
}
