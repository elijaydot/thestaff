import { RefObject, useEffect, useMemo, useState } from "react";
import {
  buildGrooveRail,
  buildMarkersOnRail,
  CFG,
  createSvgDarknessSampler,
  GrooveRail,
  MarkerPoint,
} from "@/lib/staff-marker-math";

type UseStaffMarkersParams = {
  svgRef: RefObject<SVGSVGElement | null>;
  pathRef: RefObject<SVGPathElement | null>;
  debug?: boolean;
};

type UseStaffMarkersResult = {
  markers: MarkerPoint[];
  grooveRail: GrooveRail | null;
  loading: boolean;
};

export function useStaffMarkers({ svgRef, pathRef, debug = false }: UseStaffMarkersParams): UseStaffMarkersResult {
  const [markers, setMarkers] = useState<MarkerPoint[]>([]);
  const [grooveRail, setGrooveRail] = useState<GrooveRail | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const compute = async () => {
      const svg = svgRef.current;
      const path = pathRef.current;
      if (!svg || !path) {
        setMarkers([]);
        setGrooveRail(null);
        return;
      }

      setLoading(true);
      try {
        const sampler = await createSvgDarknessSampler(svg, CFG.sampleCount);
        if (cancelled) return;

        const rail = buildGrooveRail(path, sampler, CFG);
        const nextMarkers = buildMarkersOnRail(rail, CFG.markerCount);

        if (!cancelled) {
          setGrooveRail(rail);
          setMarkers(nextMarkers);
        }
      } catch {
        if (!cancelled) {
          const fallbackRail = buildGrooveRail(path, null, CFG);
          setGrooveRail(fallbackRail);
          setMarkers(buildMarkersOnRail(fallbackRail, CFG.markerCount));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void compute();

    return () => {
      cancelled = true;
    };
  }, [svgRef, pathRef]);

  return useMemo(
    () => ({
      markers,
      grooveRail: debug ? grooveRail : null,
      loading,
    }),
    [debug, grooveRail, loading, markers],
  );
}
