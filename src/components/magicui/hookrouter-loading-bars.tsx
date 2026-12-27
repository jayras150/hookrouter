"use client";

export function HookRouterLoadingBars({ height = 72 }: { height?: number }) {
  const barWidth = Math.max(4, Math.round(height * 0.125));
  const gap = Math.max(3, Math.round(height * 0.1));
  const barHeight = Math.round(height * 0.89);

  return <div role="status" aria-label="Loading" className="hr-bars" style={{ height, gap }}>{[0, 1, 2, 3, 4].map((i) => <span key={i} aria-hidden="true" style={{ width: barWidth, height: barHeight, animationDelay: `${i * 0.12}s` }} />)}<style>{`.hr-bars{display:flex;align-items:center;justify-content:center}.hr-bars span{border-radius:99px;background:linear-gradient(180deg,#fed7aa,#fb923c 45%,#f43f5e);box-shadow:0 0 12px rgba(244,63,94,.35);animation:hr-bar 1s ease-in-out infinite}@keyframes hr-bar{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}@media (prefers-reduced-motion:reduce){.hr-bars span{animation:none;transform:scaleY(.6)}}`}</style></div>;
}