import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./icons";

export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="dialog-body">
        <div className="flex items-center justify-between gap-3">
          <h2 id="dialog-title">{title}</h2>
          <button
            type="button"
            className="icon-button"
            aria-label="Close"
            onClick={close}
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function CopyCode({ code }: { code: string }) {
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 2200);
    return () => clearTimeout(timer);
  }, [message]);
  return (
    <button
      className="copy-code"
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setMessage("Copied");
        } catch {
          setMessage("Select code to copy");
        }
      }}
    >
      <span className="select-all">{code}</span>
      <Icon name={message === "Copied" ? "check" : "copy"} size={18} />
      <span className="text-sm" role="status">
        {message || "Copy"}
      </span>
    </button>
  );
}
