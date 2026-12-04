import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import type { IconComponent, NotificationType } from "@/core/types";

export const NOTIFICATION_ICONS: Record<NotificationType, { icon: IconComponent; className: string; label: string }> = {
  info: { icon: Info, className: "text-info", label: "Information" },
  success: { icon: CheckCircle2, className: "text-success", label: "Succès" },
  warning: { icon: AlertTriangle, className: "text-warning", label: "Avertissement" },
  error: { icon: XCircle, className: "text-danger", label: "Erreur" },
};
