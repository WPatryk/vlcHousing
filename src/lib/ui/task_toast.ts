import { translations } from "@/lib/i18n/translations";
import { showToast } from "./toast_store";

export function showTaskStatusToast({ title, status, onUndo }: {
  title: string;
  status: "completed" | "pending";
  onUndo: () => Promise<void>;
}) {
  showToast({
    message: (language) => translations[language].tasksUI[status].replace("{title}", () => title),
    type: status === "completed" ? "success" : "info",
    action: { label: (language) => translations[language].tasksUI.undo, onClick: onUndo },
  });
}
