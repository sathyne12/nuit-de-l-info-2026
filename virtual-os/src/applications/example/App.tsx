import "./events";
import { EventsDemo } from "./components/EventsDemo";
import { GameDemo } from "./components/GameDemo";
import { SdkDemo } from "./components/SdkDemo";
import { StorageDemo } from "./components/StorageDemo";
import { WindowDemo } from "./components/WindowDemo";

export default function ExampleApp() {
  return (
    <div className="vos-scroll size-full">
      <div className="grid gap-3 p-4 @[720px]:grid-cols-2 @[1100px]:grid-cols-3">
        <SdkDemo />
        <EventsDemo />
        <StorageDemo />
        <WindowDemo />
        <GameDemo />
      </div>
    </div>
  );
}
