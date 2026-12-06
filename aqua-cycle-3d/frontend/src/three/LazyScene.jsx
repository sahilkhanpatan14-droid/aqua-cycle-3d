import { Suspense, useEffect, useRef, useState } from "react";
import { Spinner } from "../components/Loader";
import SceneErrorBoundary from "./SceneErrorBoundary";
import CanvasFallback from "./CanvasFallback";
import { useWebGLSupport } from "./useEnv";

/**
 * Defers mounting a heavy 3D scene until it scrolls into view, shows a
 * lightweight placeholder meanwhile, and falls back to a 2D card when WebGL
 * is unavailable.
 */
export default function LazyScene({ children, minHeight = 380, label = "Preparing 3D scene…", compact }) {
  const supported = useWebGLSupport();
  const container = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = container.current;
    if (!node || !supported) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "160px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [supported]);

  if (!supported) return <CanvasFallback compact={compact} />;

  return (
    <div ref={container} style={{ minHeight }} className="relative w-full">
      {visible ? (
        <SceneErrorBoundary compact={compact}>
          <Suspense
            fallback={
              <div
                className="grid w-full place-items-center rounded-2xl border border-cyan/10 bg-abyss/50"
                style={{ minHeight }}
              >
                <div className="flex flex-col items-center gap-3 text-xs text-mist">
                  <Spinner size={22} />
                  <span>{label}</span>
                </div>
              </div>
            }
          >
            {children}
          </Suspense>
        </SceneErrorBoundary>
      ) : (
        <div
          className="grid w-full place-items-center rounded-2xl border border-cyan/10 bg-abyss/40"
          style={{ minHeight }}
          aria-hidden="true"
        >
          <div className="flex flex-col items-center gap-3 text-xs text-mist/70">
            <Spinner size={20} />
            <span>{label}</span>
          </div>
        </div>
      )}
    </div>
  );
}
