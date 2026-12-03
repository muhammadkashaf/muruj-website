"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

type SelectOption = { value: string; label: string; description?: string };

export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder,
  hint,
  icon,
  required = false,
  disabled = false,
}: {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder: string;
  hint?: string;
  icon?: ReactNode;
  required?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const search = useRef({ text: "", time: 0 });
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState(0);
  const [position, setPosition] = useState({
    top: 0,
    left: 0,
    width: 0,
    maxHeight: 280,
  });
  const selected = options.find((option) => option.value === value);
  const open = expanded && !disabled && options.length > 0;

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      const below = window.innerHeight - rect.bottom - 16;
      const above = rect.top - 16;
      const upward = below < 200 && above > below;
      const maxHeight = Math.max(80, Math.min(280, upward ? above : below));
      const width = Math.min(rect.width, window.innerWidth - 24);
      setPosition({
        top: upward ? rect.top - 8 : rect.bottom + 8,
        left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)),
        width,
        maxHeight,
      });
      menu.current?.setAttribute("data-upward", String(upward));
    };
    const outside = (event: PointerEvent) => {
      const node = event.target as Node;
      if (!trigger.current?.contains(node) && !menu.current?.contains(node))
        setExpanded(false);
    };
    place();
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => {
    if (open)
      document
        .getElementById(`${id}-option-${active}`)
        ?.scrollIntoView({ block: "nearest" });
  }, [active, id, open]);

  function show() {
    setActive(
      Math.max(
        0,
        options.findIndex((option) => option.value === value),
      ),
    );
    setExpanded(true);
  }
  function choose(index: number) {
    const option = options[index];
    if (!option) return;
    onChange(option.value);
    setExpanded(false);
    trigger.current?.focus();
  }
  function keyboard(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Tab" || event.key === "Escape") {
      setExpanded(false);
      return;
    }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      if (!open) {
        show();
        return;
      }
      const last = options.length - 1;
      setActive((index) =>
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? last
            : Math.max(
                0,
                Math.min(last, index + (event.key === "ArrowDown" ? 1 : -1)),
              ),
      );
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open) choose(active);
      else show();
    } else if (
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      const now = Date.now();
      search.current = {
        text:
          (now - search.current.time < 700 ? search.current.text : "") +
          event.key.toLowerCase(),
        time: now,
      };
      const index = options.findIndex((option) =>
        option.label.toLowerCase().startsWith(search.current.text),
      );
      if (index >= 0) {
        setExpanded(true);
        setActive(index);
      }
    }
  }

  return (
    <div className="td-field td-select-field">
      <label id={`${id}-label`} htmlFor={id}>
        {label}
      </label>
      <button
        ref={trigger}
        id={id}
        type="button"
        role="combobox"
        className="td-select-trigger"
        aria-labelledby={`${id}-label`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? `${id}-list` : undefined}
        aria-activedescendant={open ? `${id}-option-${active}` : undefined}
        aria-describedby={hint ? `${id}-hint` : undefined}
        aria-required={required}
        disabled={disabled || !options.length}
        data-placeholder={!selected}
        onClick={() => (open ? setExpanded(false) : show())}
        onKeyDown={keyboard}
        onBlur={() => setExpanded(false)}
      >
        {icon && (
          <span className="td-select-icon" aria-hidden="true">
            {icon}
          </span>
        )}
        <span className="td-select-value">
          <span>{selected?.label ?? placeholder}</span>
          {selected?.description && <small>{selected.description}</small>}
        </span>
        <ChevronDown
          size={18}
          className="td-select-chevron"
          aria-hidden="true"
        />
      </button>
      {hint && (
        <p className="td-small td-select-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {open &&
        createPortal(
          <div
            ref={menu}
            id={`${id}-list`}
            role="listbox"
            aria-labelledby={`${id}-label`}
            className="td-select-menu"
            style={position}
            onPointerDown={(event) => event.preventDefault()}
          >
            {options.map((option, index) => (
              <div
                id={`${id}-option-${index}`}
                key={option.value}
                role="option"
                aria-selected={value === option.value}
                data-active={index === active}
                className="td-select-option"
                onPointerMove={() => setActive(index)}
                onClick={() => choose(index)}
              >
                <span>
                  <span>{option.label}</span>
                  {option.description && <small>{option.description}</small>}
                </span>
                {value === option.value && (
                  <Check size={18} aria-hidden="true" />
                )}
              </div>
            ))}
          </div>,
          trigger.current?.closest(".td-root") ?? document.body,
        )}
    </div>
  );
}
