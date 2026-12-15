import { useEffect, useRef, useState } from 'react';
import { RotateCw, X, BellRing, ArrowUpRight } from 'lucide-react';

export interface HelperReminder {
  id: string;
  message: string;
  subtext?: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface CareHelperWidgetProps {
  title?: string;
  emptyMessage?: string;
  reminders: HelperReminder[];
  bottomOffsetClass?: string;
}

export function CareHelperWidget({
  title = '家屬訊息通知',
  emptyMessage = '目前沒有未讀的家屬訊息，有新留言時帕恰會馬上通知您！',
  reminders,
  bottomOffsetClass = 'bottom-4 right-4',
}: CareHelperWidgetProps) {
  const [open, setOpen] = useState(() => reminders.length > 0);
  const [index, setIndex] = useState(0);
  const prevCountRef = useRef(reminders.length);
  const prevFirstIdRef = useRef(reminders[0]?.id);

  // Auto-open the notification bubble whenever a new family message arrives
  useEffect(() => {
    const firstId = reminders[0]?.id;
    if (
      reminders.length > prevCountRef.current ||
      (reminders.length > 0 && firstId && firstId !== prevFirstIdRef.current)
    ) {
      setOpen(true);
      setIndex(0);
    }
    prevCountRef.current = reminders.length;
    prevFirstIdRef.current = firstId;
  }, [reminders]);

  const hasUnread = reminders.length > 0;
  const safeIndex = hasUnread ? index % reminders.length : 0;
  const current = hasUnread ? reminders[safeIndex] : null;

  return (
    <div
      className={`no-print fixed ${bottomOffsetClass} z-40 flex items-end gap-2 max-w-[calc(100vw-1.5rem)]`}
    >
      {/* Notification Speech Bubble */}
      {open && (
        <div
          role="dialog"
          aria-label={title}
          className="w-[260px] sm:w-[290px] rounded-2xl bg-white/98 backdrop-blur-md border-2 border-[#DCE0F6] shadow-[0_10px_28px_rgba(108,124,224,0.18)] p-3.5 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#3D489E]">
              <BellRing
                className={`w-3.5 h-3.5 ${hasUnread ? 'text-[#E51C24]' : 'text-[#6C7CE0]'}`}
              />
              <span>{title}</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="收合通知"
              className="w-6 h-6 rounded-full hover:bg-[#EEF0FD] text-[#676D8A] flex items-center justify-center transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {current ? (
            <>
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#2A2E45] leading-relaxed">
                  {current.message}
                </p>
                {current.subtext && (
                  <p className="text-[11px] text-[#5E6480] leading-relaxed line-clamp-2">
                    {current.subtext}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                {reminders.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => setIndex((prev) => (prev + 1) % reminders.length)}
                    className="min-h-[30px] px-2.5 rounded-lg bg-[#FDF0F6] hover:bg-[#F9E0EC] text-[#B84A76] text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <span>下一則 ({safeIndex + 1}/{reminders.length})</span>
                    <RotateCw className="w-3 h-3" />
                  </button>
                ) : (
                  <span className="text-[11px] text-[#7A81A2] tabular-nums">1 則通知</span>
                )}

                {current.onAction && current.actionLabel && (
                  <button
                    type="button"
                    onClick={current.onAction}
                    className="min-h-[30px] px-2.5 rounded-lg bg-[#EEF0FD] hover:bg-[#DFE4FD] text-[#3D489E] text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <span>{current.actionLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="text-xs font-medium text-[#5E6480] leading-relaxed">{emptyMessage}</p>
          )}
        </div>
      )}

      {/* Small Pochacco Mascot matching reference image */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? '收合帕恰狗通知' : '開啟帕恰狗家屬訊息通知'}
        className="relative shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6C7CE0] rounded-2xl p-0.5 transition-transform duration-200 hover:-translate-y-0.5 active:scale-95"
      >
        {hasUnread && (
          <span
            aria-label={`有 ${reminders.length} 則家屬新訊息`}
            className="absolute -top-1 -right-1 z-10 min-w-[24px] h-[24px] px-1.5 rounded-full bg-[#E51C24] text-white text-xs font-extrabold tabular-nums flex items-center justify-center shadow-sm border-2 border-white"
          >
            {reminders.length}
          </span>
        )}

        {/* Crisp transparent Pochacco-style hand-inked SVG (tall left ear, horizontal right ear, 3 tufts, red shirt, sitting paws) */}
        <svg
          width="78"
          height="88"
          viewBox="0 0 100 112"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-[0_4px_10px_rgba(42,46,69,0.16)]"
        >
          {/* Left tall upright black ear */}
          <ellipse
            cx="29"
            cy="20"
            rx="6"
            ry="14"
            transform="rotate(-8 29 20)"
            fill="#141418"
          />
          <circle cx="28" cy="14" r="1" fill="#FFFFFF" fillOpacity="0.7" />
          <circle cx="30" cy="19" r="0.8" fill="#FFFFFF" fillOpacity="0.6" />

          {/* Right horizontal black ear */}
          <ellipse
            cx="77"
            cy="24"
            rx="13.5"
            ry="5"
            transform="rotate(-14 77 24)"
            fill="#141418"
          />
          <circle cx="80" cy="23" r="0.9" fill="#FFFFFF" fillOpacity="0.7" />

          {/* 3 little black hair tufts on top center */}
          <path
            d="M42 15C40.5 11.5 39 10 38 10"
            stroke="#141418"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M47 14C46.5 10 46 8 46 8"
            stroke="#141418"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M52 14.5C53.5 11 55.5 9.5 56.5 9.5"
            stroke="#141418"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          {/* White head base */}
          <path
            d="M31 23C37 16 61 16 67 23C73 30 74 42 74 48C74 56 66 61 59 61.5C55 62 45 62 41 61.5C34 61 26 56 26 48C26 42 25 30 31 23Z"
            fill="#FFFFFF"
          />

          {/* Thick hand-inked head outline (matches Pochacco cheek curves) */}
          <path
            d="M36 18.5C43 15 57 15 63.5 18.5"
            stroke="#141418"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M31 23C27 30 26.5 39 27.5 44.5C23.5 47.5 24 55 30 58.5C33.5 60.5 38 61 42 60.5"
            stroke="#141418"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M68 23C72 30 72.5 39 71.5 44.5C75.5 47.5 75 55 69 58.5C65.5 60.5 61 61 57 60.5"
            stroke="#141418"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Eyes & tiny oval nose */}
          <ellipse cx="40.5" cy="46.5" rx="2.7" ry="4" fill="#141418" />
          <ellipse cx="59.5" cy="46.5" rx="2.7" ry="4" fill="#141418" />
          <ellipse cx="50" cy="52" rx="3.4" ry="2.4" fill="#141418" />

          {/* Arms (white stubby arms behind/below sleeves) */}
          <path
            d="M32 68C25 72 22 81 26.5 85.5C29.5 88.5 33 85 33.5 82"
            fill="#FFFFFF"
            stroke="#141418"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M68 68C75 72 78 81 73.5 85.5C70.5 88.5 67 85 66.5 82"
            fill="#FFFFFF"
            stroke="#141418"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Red t-shirt torso */}
          <path
            d="M37 62C42 63.5 58 63.5 63 62L69 68L67 74L69 83C61 77.5 39 77.5 31 83L33 74L31 68L37 62Z"
            fill="#E51C24"
            stroke="#141418"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />

          {/* Chubby white sitting belly & feet */}
          <path
            d="M31 83C39 77.5 61 77.5 69 83C71 89 70 98 66 102.5C61 105.5 39 105.5 34 102.5C30 98 29 89 31 83Z"
            fill="#FFFFFF"
            stroke="#141418"
            strokeWidth="4.2"
            strokeLinejoin="round"
          />

          {/* Sitting Y-crease / tucked legs */}
          <path
            d="M42 93L50 97.5L58 93M50 97.5V104"
            stroke="#141418"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}
