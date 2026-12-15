import { Type } from 'lucide-react';
import { useFontSize, type FontSizeScale } from '../../lib/fontSize';

interface FontSizeControlProps {
  compact?: boolean;
}

const OPTIONS: Array<{ id: FontSizeScale; label: string }> = [
  { id: 'sm', label: '小' },
  { id: 'md', label: '中' },
  { id: 'lg', label: '大' },
];

export function FontSizeControl({ compact = false }: FontSizeControlProps) {
  const { fontSize, setFontSize } = useFontSize();

  return (
    <div
      role="group"
      aria-label="字體大小選擇"
      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-xl bg-[#EEF0FD] border border-[#D8DDF4] shrink-0"
    >
      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#4C56A8] pl-1 whitespace-nowrap">
        <Type className="w-3.5 h-3.5 text-[#6C7CE0]" />
        {!compact && <span>字體</span>}
      </span>
      <div className="inline-flex items-center gap-0.5 bg-white/75 rounded-lg p-0.5">
        {OPTIONS.map((opt) => {
          const active = fontSize === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFontSize(opt.id)}
              aria-pressed={active}
              className={`min-w-[30px] min-h-[30px] px-2 rounded-md text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] text-white shadow-xs'
                  : 'text-[#5E6480] hover:text-[#2A2E45] hover:bg-[#EEF0FD]/70'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
