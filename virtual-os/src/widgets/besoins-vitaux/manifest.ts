import { Activity } from "lucide-react";
import { defineWidget } from "@/sdk";
export default defineWidget({ id: "besoins-vitaux", name: "Besoins vitaux", description: "Surveillance physiologique du scientifique", icon: Activity, loader: () => import("./Widget"), defaultSize: { columns: 3, rows: 7 }, minSize: { columns: 2, rows: 4 }, maxSize: { columns: 5, rows: 8 }, resizable: true, movable: true, singleton: true, modes: ["demo", "game"], permissions: ["system", "game"] });
