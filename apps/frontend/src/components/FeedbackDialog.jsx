import { useEffect, useRef } from "react";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function getFocusableElements(container) {
  if (!container) {
    return [];
  }

  const elements = container.querySelectorAll(FOCUSABLE_SELECTOR);

  return Array.from(elements).filter((element) => {
    return !element.hasAttribute("hidden");
  });
}

function trapFocus(event, container) {
  const focusable = getFocusableElements(container);

  if (focusable.length === 0) {
    event.preventDefault();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const activeElement = document.activeElement;
  const focusIsInside = container.contains(activeElement);

  if (event.shiftKey && (!focusIsInside || activeElement === first)) {
    event.preventDefault();
    last.focus();
    return;
  }

  if (!event.shiftKey && activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

export default function FeedbackDialog({
  open,
  onClose,
  returnFocusRef,
  hidePanel = false,
}) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const returnTarget = returnFocusRef?.current;
    const previousFocus = document.activeElement;
    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }

      if (event.key === "Tab") {
        trapFocus(event, dialogRef.current);
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);

      if (returnTarget?.isConnected) {
        returnTarget.focus();
        return;
      }

      if (previousFocus?.isConnected) {
        previousFocus.focus();
      }
    };
  }, [open, returnFocusRef]);

  const iframeStyle = {
    background: "transparent",
    border: "1px solid #ccc",
  };

  return (
    <div
      className={`bg-canvas/78 backdrop-blur-gallery tiny:p-0 fixed inset-0 z-60 grid place-items-center p-5 transition-opacity duration-300 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      inert={!open}
      aria-hidden={!open}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onCloseRef.current?.();
        }
      }}
    >
      <section
        ref={dialogRef}
        id="feedback-dialog"
        className={`rounded-gallery-panel bg-surface shadow-gallery flex flex-col max-h-[95dvh] w-full max-w-full tiny:p-3 sm:max-h-[90vh] sm:max-w-[90vw] lg:max-h-[95vh] lg:max-w-[600px] p-5 transition-all duration-300 ease-out ${open ? "translate-y-0 scale-100 opacity-100" : "translate-y-4 scale-95 opacity-0"}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-dialog-title"
        aria-describedby="feedback-dialog-description"
        aria-hidden={hidePanel}
        inert={hidePanel}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2
              id="feedback-dialog-title"
              className="mb-1.5 text-[clamp(1.4rem,3vw,2rem)]"
            >
              Feedback
            </h2>
            <p
              id="feedback-dialog-description"
              className="text-muted text-[0.85rem]"
            >
              Share your experience with the virtual campus tour.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="bg-surface text-ink hover:text-accent focus-visible:ring-accent inline-flex size-11 shrink-0 items-center justify-center gap-1.5 rounded-full text-xl leading-none transition-colors focus-visible:ring-2 focus-visible:outline-none"
            aria-label="Close feedback dialog"
            onClick={() => onCloseRef.current?.()}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <iframe
            className="airtable-embed"
            src="https://airtable.com/embed/apptyVZjNWANdzvVv/pag9yWSBUnylIbOoh/form"
            frameBorder="0"
            onMouseWheel={() => {}}
            width="100%"
            height="1000"
            style={iframeStyle}
            title="Feedback survey form"
            allow="clipboard-write"
          />
        </div>
      </section>
    </div>
  );
}