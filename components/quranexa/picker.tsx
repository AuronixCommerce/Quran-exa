"use client";
import { useId, useRef, useState } from "react";
import { Check, Search, X, ChevronDown } from "lucide-react";
import { useQ } from "./context";
export const cleanSearch = (text: string) =>
  text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) % 16))
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u06d6-\u06ed]/g, "")
    .replace(/ٱ/g, "ا")
    .replace(/[یى]/g, "ي")
    .replace(/ک/g, "ك")
    .replace(/[ہة]/g, "ه")
    .replace(/[\s'’.-]+/g, "");
type Option = { id: number; label: string; alias?: string };
export const numbers = (n: number, locale: string) =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    label: (i + 1).toLocaleString(locale),
  }));
export function Picker({
  value,
  items,
  label,
  change,
  grid = false,
}: {
  value: number;
  items: Option[];
  label: string;
  change: (v: number) => void;
  grid?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    list = useRef<HTMLDivElement>(null);
  const { locale, d } = useQ(),
    name = useId(),
    [filter, setFilter] = useState(""),
    [open, setOpen] = useState(false);
  const current = items.find((item) => item.id === value);
  const q = cleanSearch(filter);
  const choices = !q
    ? items
    : items.filter((it) =>
        /^\d+$/.test(q)
          ? String(it.id).startsWith(q)
          : cleanSearch(it.label + " " + (it.alias || "")).includes(q),
      );
  function choose(id: number) {
    dialog.current?.close();
    change(id);
  }
  function show() {
    setFilter("");
    setOpen(true);
    dialog.current?.showModal();
    requestAnimationFrame(() => {
      list.current
        ?.querySelector('[aria-pressed="true"]')
        ?.scrollIntoView({ block: "center" });
    });
  }
  return (
    <>
      <button
        type="button"
        aria-label={label + " · " + (current?.label || "")}
        className="pick-trigger"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={show}
      >
        <bdi>{current?.label}</bdi>
        <ChevronDown size={16} />
      </button>
      <dialog
        aria-labelledby={name}
        ref={dialog}
        className="pick-panel"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Escape") {
            e.preventDefault();
            dialog.current?.close();
          }
        }}
      >
        <div className="pick-inner" dir={locale === "en" ? "ltr" : "rtl"}>
          <div className="pick-top">
            <h2 id={name}>{label}</h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label={
                locale === "ur"
                  ? "بند کریں"
                  : locale === "ar"
                    ? "إغلاق"
                    : "Close"
              }
            >
              <X size={19} />
            </button>
          </div>
          {items.length > 10 && (
            <div className="pick-find">
              <Search size={18} />
              <input
                dir="auto"
                inputMode={grid ? "numeric" : "search"}
                autoComplete="off"
                aria-label={d.search + " · " + label}
                placeholder={d.search}
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  if (list.current) list.current.scrollTop = 0;
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (choices.length) choose(choices[0].id);
                  }
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    list.current?.querySelector("button")?.focus();
                  }
                }}
              />
            </div>
          )}
          <div
            ref={list}
            className={"pick-items" + (grid ? " pick-numbers" : "")}
          >
            {open &&
              choices.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={value === item.id}
                  onClick={() => choose(item.id)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                      e.preventDefault();
                      const next =
                        e.key === "ArrowUp"
                          ? e.currentTarget.previousElementSibling
                          : e.currentTarget.nextElementSibling;
                      if (next instanceof HTMLElement) next.focus();
                    }
                  }}
                >
                  <bdi>{item.label}</bdi>
                  {value === item.id && !grid && <Check size={17} />}
                </button>
              ))}
            {!choices.length && <p>{d.noResults}</p>}
          </div>
        </div>
      </dialog>
    </>
  );
}
