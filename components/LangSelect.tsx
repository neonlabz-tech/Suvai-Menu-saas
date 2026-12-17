"use client";
import { useEffect, useRef, useState } from "react";
import { LANG_LABEL } from "@/lib/i18n";
import type { Lang } from "@/lib/models";

export default function LangSelect({
  langs,
  value,
  onChange,
  className = "rf-lang",
  wrapClassName = "",
  showSingle = false,
  ariaLabel = "Language",
}: {
  langs: Lang[];
  value: Lang;
  onChange: (lang: Lang) => void;
  className?: string;
  wrapClassName?: string;
  showSingle?: boolean;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!showSingle && langs.length <= 1) return null;

  return (
    <div className={`rf-lang-wrap${wrapClassName ? ` ${wrapClassName}` : ""}`} ref={wrapRef}>
      <button
        type="button"
        className={`${className}${open ? " open" : ""}`}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span>{LANG_LABEL[value]}</span>
        <svg className="rf-lang-chev" viewBox="0 0 24 24" aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div className="rf-lang-menu" role="listbox" aria-label="Language options">
          {langs.map((l) => (
            <button
              key={l}
              type="button"
              role="option"
              aria-selected={l === value}
              className={`rf-lang-opt${l === value ? " on" : ""}`}
              onClick={() => {
                onChange(l);
                setOpen(false);
              }}
            >
              <span>{LANG_LABEL[l]}</span>
              {l === value && (
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
