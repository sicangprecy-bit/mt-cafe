import {
  useCallback,
  useEffect,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Trash2,
  XCircle,
} from "lucide-react";

// ==========================================
// SHARED POPUPS
//
// Replaces the browser's own "localhost says" boxes.
//
//   const { confirm, notify, dialog } = useDialog();
//
//   const ok = await confirm({
//     title: "Delete this category?",
//     message: "This cannot be undone.",
//     confirmLabel: "Yes, delete",
//     tone: "danger",
//   });
//   if (!ok) return;
//
//   await notify({ title: "Saved", message: "All done.", tone: "success" });
//
// Put {dialog} once anywhere in the page's JSX.
// ==========================================

export type DialogTone = "danger" | "warning" | "success" | "error" | "info";

export type DialogOptions = {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: DialogTone;
};

type DialogState = DialogOptions & {
  kind: "confirm" | "notice";
  resolve: (value: boolean) => void;
};

const TONES: Record<
  DialogTone,
  { icon: typeof Info; circle: string; button: string }
> = {
  danger: {
    icon: Trash2,
    circle: "bg-red-100 text-red-600",
    button: "bg-red-600 hover:bg-red-700",
  },
  warning: {
    icon: AlertTriangle,
    circle: "bg-amber-100 text-amber-600",
    button: "bg-amber-500 hover:bg-amber-600",
  },
  success: {
    icon: CheckCircle2,
    circle: "bg-green-100 text-green-600",
    button: "bg-green-600 hover:bg-green-700",
  },
  error: {
    icon: XCircle,
    circle: "bg-red-100 text-red-600",
    button: "bg-black hover:bg-gray-800",
  },
  info: {
    icon: Info,
    circle: "bg-gray-100 text-gray-700",
    button: "bg-black hover:bg-gray-800",
  },
};

export function useDialog(): {
  confirm: (options: DialogOptions) => Promise<boolean>;
  notify: (options: DialogOptions) => Promise<boolean>;
  dialog: ReactElement;
} {
  const [state, setState] = useState<DialogState | null>(null);

  const open = useCallback(
    (kind: DialogState["kind"], options: DialogOptions) =>
      new Promise<boolean>((resolve) => {
        setState((previous) => {
          // A newer popup replaces an older one: treat the old one as "no".
          previous?.resolve(false);
          return { ...options, kind, resolve };
        });
      }),
    []
  );

  const confirm = useCallback(
    (options: DialogOptions) => open("confirm", options),
    [open]
  );

  const notify = useCallback(
    (options: DialogOptions) => open("notice", options),
    [open]
  );

  const close = useCallback(
    (value: boolean) => {
      state?.resolve(value);
      setState(null);
    },
    [state]
  );

  // Escape = cancel (or OK for a plain notice).
  useEffect(() => {
    if (!state) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(state.kind === "notice");
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, close]);

  const toneKey: DialogTone =
    state?.tone ?? (state?.kind === "confirm" ? "warning" : "info");
  const tone = TONES[toneKey];
  const Icon = tone.icon;

  const dialog = (
    <AnimatePresence>
      {state && (
        <motion.div
          key="dialog-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4"
          onClick={() => close(state.kind === "notice")}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 12 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white p-7 text-center shadow-2xl"
          >
            <div
              className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${tone.circle}`}
            >
              <Icon size={30} />
            </div>

            <h2 className="text-xl font-black text-gray-900">{state.title}</h2>

            {state.message && (
              <p className="mt-2 break-words text-sm leading-relaxed text-gray-500">
                {state.message}
              </p>
            )}

            <div className="mt-6 flex gap-3">
              {state.kind === "confirm" && (
                <button
                  type="button"
                  onClick={() => close(false)}
                  className="flex-1 rounded-xl border border-gray-200 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50"
                >
                  {state.cancelLabel || "Cancel"}
                </button>
              )}

              <button
                type="button"
                autoFocus
                onClick={() => close(true)}
                className={`flex-1 rounded-xl py-3 text-sm font-bold text-white ${tone.button}`}
              >
                {state.confirmLabel ||
                  (state.kind === "confirm" ? "Confirm" : "OK")}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return { confirm, notify, dialog };
}
