import React, {lazy, Suspense} from "react";
import FatmaOS from "./components/fatma-os/FatmaOS";
import {PageProvider, usePage} from "./contexts/PageContext";
import "./components/fatma-os/fatma-os.scss";
import "./world/entry.scss";

const FaiChat = lazy(() => import("./components/fai/FaiChat"));
// The cozy world (Phaser, sprites, audio) only downloads when someone opens it.
const CozyWorld = lazy(() => import("./world/CozyWorld"));

function WorldHost() {
  const {worldOpen, setWorldOpen} = usePage();
  if (!worldOpen) return null;
  return (
    <Suspense fallback={<div className="world-loading" role="status">Opening Fatma's room… 🐱</div>}>
      <CozyWorld onClose={() => setWorldOpen(false)} />
    </Suspense>
  );
}

export default function App() {
  return (
    <PageProvider>
      <FatmaOS />
      <Suspense fallback={null}>
        <FaiChat />
      </Suspense>
      <WorldHost />
    </PageProvider>
  );
}
