import { MapPin } from "lucide-react";
import { defineApp } from "@/sdk";

export default defineApp({
  id:"gps", name:"GPS", description:"Position et cap sur la carte de terrain",
  icon:MapPin, color:"#157465", category:"utilities", keywords:["position","carte","navigation"],
  modes:["game"], showOnDesktop:true, showInStartMenu:true, pinnedToTaskbar:true,
  singleton:true, permissions:["game"], loader:()=>import("./App"),
  window:{width:720,height:570,minWidth:310,minHeight:300},
});
