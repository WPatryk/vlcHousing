import { CargoBox } from "@/db/schema";

export interface CargoCardActionHandlers {
  onStatusChange: (id: number, newStatus: string) => void;
  onInspect: (box: CargoBox) => void;
  onEdit: (box: CargoBox) => void;
  onDelete: (id: number, title: string) => void;
  isPending?: boolean;
}
