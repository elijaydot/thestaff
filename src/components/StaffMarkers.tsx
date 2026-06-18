import { MarkerPoint, Point } from "@/lib/staff-marker-math";

type StaffMarkersProps = {
  markers: MarkerPoint[];
  debug?: boolean;
  basePoints?: Point[];
  groovePoints?: Point[];
};

function pointsToPath(points: Point[]): string {
  if (!points.length) return "";
  return points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
}

export function StaffMarkers({ markers, debug = false, basePoints = [], groovePoints = [] }: StaffMarkersProps) {
  return (
    <g data-staff-markers>
      {debug && basePoints.length > 1 && (
        <path
          data-staff-debug
          d={pointsToPath(basePoints)}
          fill="none"
          stroke="red"
          strokeWidth={3}
          opacity={0.6}
        />
      )}

      {debug && groovePoints.length > 1 && (
        <path
          data-staff-debug
          d={pointsToPath(groovePoints)}
          fill="none"
          stroke="cyan"
          strokeWidth={3}
          opacity={0.8}
        />
      )}

      {markers.map((marker, index) => (
        <g
          key={`${index}-${Math.round(marker.x)}-${Math.round(marker.y)}`}
          transform={`translate(${marker.x} ${marker.y}) rotate(${marker.angle})`}
        >
          <rect x={-8} y={-2.7} width={16} height={5.4} rx={2.7} fill="rgba(255,255,255,0.2)" />
          <rect x={-7} y={-2.2} width={14} height={4.4} rx={2.2} fill="#f4c96b" stroke="#fff2cf" strokeWidth={0.6} />

          {debug && index % 7 === 0 && (
            <text
              data-staff-debug
              x={10}
              y={-4}
              fill="#ffffff"
              fontSize="9"
              stroke="#000000"
              strokeWidth="0.5"
            >
              {index}
            </text>
          )}
        </g>
      ))}
    </g>
  );
}
