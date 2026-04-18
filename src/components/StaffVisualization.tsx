import { useMemo, useState, useRef, useEffect } from "react";
import { format } from "date-fns";
import { GratitudeEntry, GratitudeCategory } from "@/types/gratitude";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BookOpen, Calendar, Tag } from "lucide-react";

interface StaffVisualizationProps {
  entries: GratitudeEntry[];
  maxMarks?: number;
  className?: string;
  showLegend?: boolean;
  legendCategories?: string[];
}

// Category color mapping using more vibrant, saturated HSL values for better visibility
const categoryColors: Record<GratitudeCategory, { fill: string; glow: string }> = {
  'Provision': { fill: 'hsl(43, 100%, 50%)', glow: 'hsl(43, 100%, 65%)' },          // Bright gold/amber
  'Healing': { fill: 'hsl(145, 80%, 45%)', glow: 'hsl(145, 80%, 60%)' },             // Rich emerald
  'Deliverance': { fill: 'hsl(200, 90%, 50%)', glow: 'hsl(200, 90%, 70%)' },         // Bright Sky Blue
  'Calling': { fill: 'hsl(260, 80%, 60%)', glow: 'hsl(260, 80%, 75%)' },             // Royal Purple
  'Victory': { fill: 'hsl(0, 90%, 60%)', glow: 'hsl(0, 100%, 75%)' },                // Victory Red
  'Relationships': { fill: 'hsl(340, 100%, 60%)', glow: 'hsl(340, 100%, 75%)' },    // Vibrant rose
  'Health': { fill: 'hsl(145, 80%, 45%)', glow: 'hsl(145, 80%, 60%)' },             // Rich emerald
  'Spiritual Growth': { fill: 'hsl(280, 85%, 60%)', glow: 'hsl(280, 85%, 75%)' },   // Vibrant purple
  'Answered Prayer': { fill: 'hsl(210, 100%, 55%)', glow: 'hsl(210, 100%, 70%)' },  // Bright blue
  'Beauty in Creation': { fill: 'hsl(95, 75%, 50%)', glow: 'hsl(95, 75%, 65%)' },   // Lime green
  'Other': { fill: 'hsl(38, 85%, 55%)', glow: 'hsl(38, 90%, 70%)' },                // Warm gold
};

// The main staff path (vertical shaft with curved crook at top)
// Redesigned to be a classic, ancient Shepherd's Crook
// Adjusted for 2048x2048 viewbox of the new visual
// const STAFF_PATH = "M 716 3000 L 716 800 C 716 100 1550 100 1550 800";
const STAFF_PATH = "M 716 4200 L 716 800 C 716 100 1550 100 1550 800";

export function StaffVisualization({ entries, maxMarks = 100, className, showLegend = true, legendCategories }: StaffVisualizationProps) {
  const [selectedEntry, setSelectedEntry] = useState<GratitudeEntry | null>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const [pathLength, setPathLength] = useState(0);
  const [markerPositions, setMarkerPositions] = useState<{ x: number; y: number }[]>([]);
  const [animateTrace, setAnimateTrace] = useState(false);

  // Sort entries chronologically (oldest first), using createdAt for same-day ordering
  const sortedEntries = useMemo(() => {
    const sorted = [...entries].sort((a, b) => {
      // First sort by date
      const dateCompare = new Date(a.date).getTime() - new Date(b.date).getTime();
      if (dateCompare !== 0) return dateCompare;
      // Then by createdAt for same-day entries
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
    return sorted.slice(-maxMarks);
  }, [entries, maxMarks]);

  // Get path length once mounted
  useEffect(() => {
    if (pathRef.current) {
      setPathLength(pathRef.current.getTotalLength());
      setTimeout(() => setAnimateTrace(true), 100);
    }
  }, []);

  // Piecewise bead distribution: shaft zone (70%) + hook zone (30%)
  // These are percentages of total pathLength
  const SHAFT_START = 0.02;
  const SHAFT_END = 0.75;
  const HOOK_START = 0.75;
  const HOOK_END = 0.995;

  // Calculate marker positions along the path with shaft/hook zones
  useEffect(() => {
    if (!pathRef.current || pathLength === 0 || sortedEntries.length === 0) {
      setMarkerPositions([]);
      return;
    }

    // 70% of capacity fills shaft, 30% fills hook
    const shaftBeadCount = Math.ceil(maxMarks * 0.7);
    const hookBeadCount = maxMarks - shaftBeadCount;

    const shaftLen = (SHAFT_END - SHAFT_START) * pathLength;
    const hookLen = (HOOK_END - HOOK_START) * pathLength;

    const positions = sortedEntries.map((_, index) => {
      let distance: number;

      if (index < shaftBeadCount) {
        // Shaft zone
        const percent = index / Math.max(shaftBeadCount - 1, 1);
        distance = SHAFT_START * pathLength + percent * shaftLen;
      } else {
        // Hook zone
        const hookIndex = index - shaftBeadCount;
        const percent = hookIndex / Math.max(hookBeadCount - 1, 1);
        distance = HOOK_START * pathLength + percent * hookLen;
      }

      const point = pathRef.current!.getPointAtLength(distance);
      return { x: point.x, y: point.y };
    });

    setMarkerPositions(positions);
  }, [pathLength, sortedEntries, maxMarks]);

  const remainingCount = Math.max(0, entries.length - maxMarks);
  const progressPercent = entries.length > 0 ? Math.min((entries.length / 365) * 100, 100) : 0;

  const legendItems = useMemo(() => {
    const categoriesToShow = legendCategories && legendCategories.length > 0
      ? legendCategories
      : Object.keys(categoryColors);

    return categoriesToShow
      .filter((category) => Boolean(categoryColors[category as GratitudeCategory]))
      .map((category) => ({
        category,
        colors: categoryColors[category as GratitudeCategory],
      }));
  }, [legendCategories]);

  return (
    <TooltipProvider delayDuration={200}>
      <div className={cn("relative w-full flex flex-col items-center", className)}>
        {/* Staff Container */}
        <div className="relative w-[160px] h-[480px] sm:w-[200px] sm:h-[600px] md:w-[240px] md:h-[800px]">
          {/* SVG Staff with embedded path for marker positioning */}
          <svg 
            viewBox="300 0 1448 4200" 
            className="w-full h-full"
            style={{ 
              filter: 'drop-shadow(3px 3px 4px rgba(0,0,0,0.3))'
            }}
          >
            <defs>
              {Object.entries(categoryColors).map(([cat, colors]) => (
                <linearGradient 
                  key={cat} 
                  id={`grad-${cat.replace(/[^a-zA-Z0-9]/g, '-')}`} 
                  x1="0%" y1="0%" x2="100%" y2="0%"
                >
                  <stop offset="0%" stopColor={colors.fill} stopOpacity="0.8" />
                  <stop offset="50%" stopColor={colors.glow} stopOpacity="1" />
                  <stop offset="100%" stopColor={colors.fill} stopOpacity="0.8" />
                </linearGradient>
              ))}
              <style>
                {`@keyframes breathe {
                  0% { opacity: 0.85; filter: brightness(1); }
                  100% { opacity: 1; filter: brightness(1.3) drop-shadow(0 0 1px rgba(255,255,255,0.5)); }
                }`}
                {`@keyframes sway {
                  0% { transform: rotate(0deg); }
                  25% { transform: rotate(0.5deg); }
                  75% { transform: rotate(-0.5deg); }
                  100% { transform: rotate(0deg); }
                }`}
                {`@keyframes sparkle-ping {
                  0% { transform: scale(0); opacity: 0; }
                  50% { opacity: 1; }
                  100% { transform: scale(1.5); opacity: 0; }
                }`}
                {`@keyframes victory-pulse {
                  0% { opacity: 0.3; transform: scale(1); }
                  50% { opacity: 0.7; transform: scale(1.3); }
                  100% { opacity: 0.3; transform: scale(1); }
                }`}
              </style>
            </defs>

            <g style={{ transformOrigin: '716px 4200px', animation: 'sway 8s ease-in-out infinite' }}>
              {/* Extension Rects to lengthen the staff seamlessly matching the wood grain */}
              {/* Strip 1: Leftmost Dark Brown */}
              <rect x="596" y="2040" width="35" height="2160" fill="rgb(89,49,11)" />
              {/* Strip 2: Darker Shadow */}
              <rect x="630" y="2040" width="69" height="2160" fill="rgb(59,31,5)" />
              {/* Strip 3: Medium Brown */}
              <rect x="698" y="2040" width="32" height="2160" fill="rgb(154,96,32)" />
              {/* Strip 4: Dark Brown Detail */}
              <rect x="729" y="2040" width="36" height="2160" fill="rgb(89,49,11)" />
              {/* Strip 5: Medium Brown */}
              <rect x="764" y="2040" width="20" height="2160" fill="rgb(154,96,32)" />
              {/* Strip 6: Light Highlight */}
              <rect x="783" y="2040" width="33" height="2160" fill="rgb(190,141,83)" />
              {/* Strip 7: Rightmost Medium Brown */}
              <rect x="815" y="2040" width="23" height="2160" fill="rgb(154,96,32)" />
              
              {/* The Ancient Staff Visuals */}
              <path transform="translate(0,0)" fill="rgb(89,49,11)" d="M 596.598 2048 C 595.674 2032.04 596.229 2013.2 596.017 1996.95 L 593.924 1893.91 C 591.468 1808.01 588.432 1726.49 578.63 1640.82 C 572.447 1587.35 563.842 1534.2 552.84 1481.52 C 506.715 1252.2 385.124 1032.34 393.109 792.156 C 398.637 625.889 459.291 466.469 581.921 351.599 C 697.857 243 876.173 167.848 1035.5 172.652 C 1145.43 171.735 1283.83 219.342 1376.02 278.214 C 1408.98 299.243 1439.6 323.726 1467.37 351.25 C 1584.97 466.63 1642.34 637.135 1642.65 799.656 C 1642.95 955.034 1587.84 1087.93 1505.81 1217.08 C 1476.6 1263.07 1442.92 1305.62 1422.62 1356.68 C 1411.41 1384.87 1412.67 1406.41 1406.08 1434.25 L 1405.54 1434.92 C 1397.39 1464.32 1364.12 1474.33 1338.88 1461.87 C 1280.94 1434.1 1284.21 1357.23 1292.86 1303.51 C 1309.75 1198.64 1369.23 1110.2 1402.03 1010.64 C 1443.83 883.758 1444.94 747.567 1384.93 625.614 C 1321.93 497.615 1177.52 416.744 1036.83 411.167 C 974.607 408.7 902.638 432.981 847.423 460.699 C 745.701 511.763 686.436 591.356 651.993 698.548 C 641.208 741.495 631.95 788.673 633.169 833.108 C 635.311 911.201 653.646 982.136 676.421 1056.07 C 695.493 1117.99 715.458 1178.95 734.837 1240.67 C 758.441 1315.79 777.716 1392.21 792.566 1469.54 C 816.501 1595.53 824.962 1714.19 831.255 1842.19 C 833.668 1891.84 835.192 1941.53 835.826 1991.23 C 836.139 2009.72 837.379 2029.78 837.116 2048 L 814.907 2048 L 783.502 2048 L 764.146 2048 L 729.125 2048 L 709.709 2048 L 697.887 2048 L 630.075 2048 L 596.598 2048 z"/>
              <path transform="translate(0,0)" fill="rgb(154,96,32)" d="M 673.844 474.728 C 654.117 512.052 618.23 542.617 601.322 583.054 C 590.622 608.645 578.766 632.669 575.579 660.938 C 574.994 666.132 571.804 677.27 577.552 679.465 C 584.375 674.859 602.006 623.879 614.327 622.113 C 618.987 627.898 607.767 659.673 605.561 669.09 C 588.415 742.271 591.252 801.394 606.107 874.518 C 607.784 852.281 605.943 825.016 607.114 801.748 C 609.425 755.833 617.296 709.363 636.112 667.11 C 643.48 650.567 656.868 629.124 666.939 614.124 C 662.402 632.699 648.626 682.373 651.993 698.548 C 641.208 741.495 631.95 788.673 633.169 833.108 C 635.311 911.201 653.646 982.136 676.421 1056.07 C 695.493 1117.99 715.458 1178.95 734.837 1240.67 C 758.441 1315.79 777.716 1392.21 792.566 1469.54 C 816.501 1595.53 824.962 1714.19 831.255 1842.19 C 833.668 1891.84 835.192 1941.53 835.826 1991.23 C 836.139 2009.72 837.379 2029.78 837.116 2048 L 814.907 2048 L 783.502 2048 L 764.146 2048 L 729.125 2048 L 709.709 2048 C 708.231 1976.04 711.928 1903.17 710.887 1830.48 C 709.049 1752.01 702.478 1673.72 691.207 1596.04 C 686.223 1561.93 680.413 1525.95 673.301 1492.25 C 667.483 1465.77 657.249 1437.98 654.319 1411.03 C 649.912 1370.49 632.633 1324.66 630.214 1284.98 C 643.815 1301.66 650.601 1323.83 658.896 1343.49 C 662.383 1351.76 665.699 1363.37 671.739 1369.86 L 673.092 1369.36 C 676.626 1353.25 651.792 1282.57 645.39 1263.05 C 629.448 1214.43 611.932 1163.86 591.756 1116.73 C 588.805 1109.84 584.484 1094.49 579.789 1089.86 L 578.387 1090.23 C 576.356 1093.66 575.902 1098.67 576.433 1102.57 C 584.143 1159.21 599.881 1215.44 612.496 1271.06 C 607.142 1260.78 602.945 1249.18 598.853 1238.3 C 590.597 1216.55 583.625 1194.34 577.974 1171.77 C 572.287 1148.27 567.981 1124.35 562.705 1100.71 C 554.702 1064.85 544.402 1030.15 534.409 994.853 C 516.56 931.795 508.115 865.846 503.153 800.616 C 501.518 779.115 502.226 756.681 503.411 735.172 C 504.038 717.454 522.419 604.649 537.135 601.136 C 547.814 609.047 528.659 680.173 527.607 696.217 C 522.64 771.991 519.335 912.576 556.839 979.332 C 554.168 955.287 545.806 922.858 540.943 898.721 C 533.525 861.899 532.632 828.846 535.056 791.351 C 535.549 783.736 539.181 778.114 540.061 770.47 C 552.688 660.721 587.06 549.202 673.844 474.728 z"/>
              <path transform="translate(0,0)" fill="rgb(89,49,11)" d="M 683.904 1440.88 C 702.064 1477.91 708.239 1507.41 716.431 1547.01 C 722.109 1574.46 729.546 1598.35 733.373 1627 C 741.027 1684.29 741.572 1741.31 745.784 1798.65 C 749.288 1846.33 754.373 1893.47 756.926 1941.38 C 757.885 1958.95 758.489 1976.55 758.739 1994.15 C 758.901 2008.94 757.213 2035.63 764.146 2048 L 729.125 2048 C 727.597 2022.75 725.305 1997.97 725.081 1972.58 C 724.442 1900 726.314 1826.87 723.923 1754.36 C 721.338 1675.96 710.998 1598.4 697.534 1521.21 C 693.024 1495.35 689.196 1466.33 683.904 1440.88 z"/>
              <path transform="translate(0,0)" fill="rgb(190,141,83)" d="M 783.502 2048 C 779.552 1993.8 781.479 1935.93 781.803 1881.42 C 781.92 1861.71 781.204 1798.83 785.397 1782.95 L 786.637 1781.66 C 798.278 1788.92 808.702 1911.36 810.079 1931.35 C 812.666 1968.93 815.803 2010.47 814.907 2048 L 783.502 2048 z"/>
              <path transform="translate(0,0)" fill="rgb(190,141,83)" d="M 565.115 815.67 C 572.663 841.174 577.145 872.076 582.831 898.405 C 604.088 996.839 639.733 1090.12 672.689 1184.96 C 683.468 1215.98 691.191 1249.08 702.024 1280.21 C 726.218 1352.35 746.663 1426.27 754.576 1502.12 C 755.612 1512.05 759.259 1538.23 755.606 1546.99 C 752.444 1541.04 742.622 1487.05 740.098 1476.23 C 707.178 1334.95 658.594 1202.67 606.011 1068.12 C 585.959 1016.82 553.105 868.534 565.115 815.67 z"/>
              <path transform="translate(0,0)" fill="rgb(89,49,11)" d="M 718.901 1290.6 C 730.976 1296.07 740.99 1343.58 744.229 1356.62 C 767.497 1451.84 781.829 1549.02 787.038 1646.91 C 788.895 1678.16 791.463 1718.01 786.02 1748.81 C 784.735 1750.53 785.578 1750.05 783.555 1750.36 C 778.692 1743.86 770.595 1665.02 769.824 1651.91 C 765.418 1577.04 762.7 1502.73 751.017 1428.4 C 746.879 1402.08 741.195 1376.51 734.454 1350.69 C 729.434 1331.46 722.266 1311.31 719.087 1291.81 L 718.901 1290.6 z"/>
              <path transform="translate(0,0)" fill="rgb(154,96,32)" d="M 1035.5 172.652 C 1145.43 171.735 1283.83 219.342 1376.02 278.214 C 1408.98 299.243 1439.6 323.726 1467.37 351.25 C 1584.97 466.63 1642.34 637.135 1642.65 799.656 C 1642.95 955.034 1587.84 1087.93 1505.81 1217.08 C 1476.6 1263.07 1442.92 1305.62 1422.62 1356.68 C 1411.41 1384.87 1412.67 1406.41 1406.08 1434.25 C 1398.33 1431.21 1395.94 1432.38 1389.88 1425.93 C 1382.61 1418.2 1382.4 1405.81 1382.84 1395.48 C 1384.95 1323.42 1431.62 1276.17 1471 1221.7 C 1524.79 1147.3 1579.07 1040.79 1584.44 947.623 C 1575.43 965.903 1569.3 991.642 1561.79 1011.35 C 1538.41 1072.72 1507.75 1129.37 1470.23 1183.2 C 1433.95 1235.26 1388.34 1294.71 1374.47 1357.8 L 1372.39 1354.26 C 1384.15 1235.64 1455.01 1141.04 1511.93 1043.29 C 1545.64 985.399 1578.09 827.528 1557.75 763.016 C 1552.39 798.819 1557.19 818.531 1554.84 851.187 C 1548.67 937.123 1523.14 994.248 1480.03 1065.96 C 1482.06 1046.79 1488.66 1034.7 1495.51 1016.86 C 1499.82 1005.35 1503.66 993.68 1507.03 981.865 C 1521.49 930.619 1529.64 861.659 1530.96 807.668 C 1532.79 732.247 1515.1 647.288 1490.77 576.242 C 1483.82 555.951 1466.85 528.444 1455.81 508.745 C 1511.61 557.369 1526.18 628.403 1544.65 696.753 C 1543.75 665.582 1539.37 639.624 1529.33 610.019 C 1522.39 589.537 1516 567.13 1505.96 547.887 C 1470.81 480.512 1419.98 420.794 1364.17 369.613 C 1349.54 356.231 1336 347.691 1320.61 335.836 C 1314.4 331.049 1306.1 319.782 1298.87 314.752 C 1270.13 294.767 1229.35 277.045 1195.44 269.713 C 1160.45 262.146 1119.83 262.032 1083.94 258.631 C 1027.56 253.288 973.156 243.516 916.575 248.657 C 887.748 251.276 867.313 258.25 839.741 265.547 C 831.932 267.614 817.383 271.758 810.223 272.453 C 807.643 270.742 808.319 271.914 807.683 269.158 C 810.103 262.241 826.019 254.786 832.569 251.813 C 904.038 219.378 979.122 197.069 1058.21 208.213 C 1097.94 213.812 1133.12 220.582 1171.36 230.865 C 1121 195.427 1007.41 192.56 947.403 199.825 C 938.764 200.871 889.134 211.042 885.684 209.879 C 885.926 209.783 888.765 208.684 888.972 208.567 C 894.795 205.285 903.161 204.867 909.155 202.784 C 926.057 196.913 943.306 192.915 960.717 188.782 C 973.399 185.772 986.815 183.71 999.545 180.755 C 1005.44 179.387 1010.41 173.616 1014.88 173.168 C 1020.81 172.574 1029.28 172.767 1035.5 172.652 z"/>
              <path transform="translate(0,0)" fill="rgb(190,141,83)" d="M 1247.7 258.314 C 1250.68 258.103 1253.67 258.179 1256.66 258.354 C 1320.42 262.101 1431.22 346.235 1473.23 393.627 C 1495 418.184 1515.27 444.587 1531.85 472.945 C 1565.11 529.845 1593.7 616.274 1589.76 682.63 C 1580.36 675.69 1544.67 567.759 1537.27 548.977 C 1503.5 460.736 1439.82 388.866 1366.79 330.625 C 1358 323.616 1344.9 316.683 1334.85 311.251 C 1316.94 301.569 1254.16 278.634 1247.7 258.314 z"/>
              <path transform="translate(0,0)" fill="rgb(89,49,11)" d="M 1596.42 730.725 C 1598.46 733.2 1600.09 751.907 1600.94 756.513 C 1608.54 797.836 1612.49 839.753 1604.95 881.421 C 1602.61 894.336 1600.65 905.788 1594.2 917.365 C 1592.1 920.314 1592.73 920.249 1589.81 921.589 L 1588.64 919.883 C 1587.88 914.523 1590.58 886.146 1591.78 880.342 C 1597.96 850.305 1583 752.878 1596.42 730.725 z"/>
              <path transform="translate(0,0)" fill="rgb(190,141,83)" d="M 1112.72 233.424 C 1131.08 230.001 1148.29 234.403 1164.89 241.667 C 1152.23 249.558 1142.76 248.125 1128.25 247.101 C 1114.87 246.285 1101.91 246.473 1088.54 246.397 C 1083.42 246.368 1075.89 246.853 1074.08 241.107 C 1078.21 235.141 1105.06 234.144 1112.72 233.424 z"/>
              <path transform="translate(0,0)" fill="rgb(59,31,5)" d="M 630.075 2048 L 627.062 1854 C 626.181 1810.34 626.08 1759.11 622.406 1715.97 C 617.085 1653.49 606.114 1580.87 593.277 1519.04 C 577.252 1441.86 558.556 1353.49 534.094 1279.07 C 519.533 1234.77 500.684 1187.49 485.399 1142.55 C 473.755 1107.39 463.726 1071.72 455.342 1035.65 C 404.192 815.021 424.043 544.972 590.979 376.114 C 641.518 324.993 743.673 254.049 814.415 241.207 C 803.085 258.148 774.395 268.066 754.39 281.143 C 703.912 314.141 605.728 395.36 577.972 446.622 C 600.412 427.518 629.7 398.155 654.15 385.506 C 647.866 398.533 641.075 404.349 631.822 414.611 C 580.714 471.292 528.727 543.562 511.107 619.231 C 497.9 675.952 482.43 771.756 486.58 830.411 C 492.03 907.429 516.937 996.935 538.198 1071.17 C 554.891 1131 572.638 1190.53 591.431 1249.74 C 612.08 1314.83 631.474 1366.06 642.682 1434.97 C 650.252 1482.71 656.741 1530.6 662.145 1578.63 C 673.79 1672.95 682.607 1767.59 688.582 1862.44 C 691.482 1907.1 693.016 1951.37 695.329 1996.02 C 696.148 2011.85 696.439 2032.61 697.887 2048 L 630.075 2048 z"/>
              <path transform="translate(0,0)" fill="rgb(59,31,5)" d="M 1050.14 295.868 C 1068.63 297.305 1087.01 299.886 1105.18 303.595 C 1120.59 307.8 1141.93 311.757 1156.27 317.007 C 1200.15 333.07 1241.9 357.474 1282.67 380.168 C 1300.79 390.258 1320.64 400.555 1337.67 412.11 C 1350.1 420.462 1361.78 429.866 1372.6 440.218 C 1397.43 464.057 1416.43 493.295 1433.16 522.94 C 1452.66 557.481 1465.95 594.334 1479.3 630.961 C 1507.96 709.593 1525.61 785.717 1513.78 869.611 C 1510.5 892.869 1507.01 915.951 1500.65 938.966 C 1492.23 969.111 1482.97 999.937 1470.56 1028.72 C 1427.96 1127.45 1372.47 1221.58 1350.37 1327.99 C 1342.96 1363.66 1337.08 1398.95 1355.52 1432.91 C 1361.7 1444.29 1375.77 1454.94 1390.41 1448.71 C 1397.29 1445.79 1395.51 1436.99 1405.54 1434.92 C 1397.39 1464.32 1364.12 1474.33 1338.88 1461.87 C 1339.22 1460.27 1340.02 1456.42 1339.3 1455.11 C 1284.61 1359.28 1331.71 1252.15 1371.73 1160.42 C 1419.9 1050.01 1463.47 956.707 1459.39 833.439 C 1457.94 788.082 1450.09 743.156 1436.09 699.989 C 1416.57 639.856 1379.05 567.437 1332.18 523.927 C 1252.87 450.308 1122.55 383.261 1012.76 385.075 C 911.848 386.743 767.061 452.044 696.091 522.112 C 688.261 529.749 680.794 537.749 673.713 546.085 C 665.757 555.624 634.95 599.477 628.799 601.472 C 619.44 590.396 650.502 537.417 658.149 527.198 C 712.604 454.435 785.619 390.366 872.857 361.025 C 888.205 355.863 940.945 346.134 950.093 337.994 L 950.098 336.734 C 938.706 329.276 885.434 345.183 869.608 343.597 C 855.111 320.707 969.138 300.599 985.475 299.732 C 1006.55 298.614 1029.55 298.32 1050.14 295.868 z"/>
              <path transform="translate(0,0)" fill="rgb(40,21,4)" d="M 1084.75 339.513 C 1108.31 338.685 1128.02 340.897 1151.04 346.069 C 1184.71 353.725 1217.23 365.791 1247.74 381.954 C 1269.19 393.511 1287.05 406.787 1306.18 421.44 C 1348.83 454.096 1384.2 485.447 1413.16 531.168 C 1454.73 596.805 1472.65 668.268 1479.2 744.997 C 1482.91 788.353 1486.16 808.635 1476 853.088 C 1471.44 802.198 1465.29 763.218 1452.1 713.455 C 1429.11 633.629 1398.33 556.39 1338.22 496.939 C 1256 415.599 1144.99 369.997 1029.33 370.044 C 992.942 370.112 960.818 377.209 925.467 377.387 C 959.211 355.439 1043.21 341.417 1084.75 339.513 z"/>
              <path transform="translate(0,0)" fill="rgb(154,96,32)" d="M 1050.14 295.868 C 1001.96 288.691 954.725 288.875 906.97 298.307 C 899.434 299.795 881.437 304.249 875.287 301.888 C 876.884 298.377 884.573 295.969 888.358 294.537 C 902.171 289.337 916.412 285.351 930.918 282.627 C 973.208 275.05 1057.84 272.378 1097.27 290.698 C 1100.49 292.194 1104.91 293.981 1106.76 297.033 C 1107.18 300.22 1107.18 299.988 1105.95 302.971 L 1105.18 303.595 C 1087.01 299.886 1068.63 297.305 1050.14 295.868 z"/>
              <path transform="translate(0,0)" fill="rgb(140,89,37)" d="M 1372.39 1354.26 L 1374.47 1357.8 C 1374.07 1361.91 1373.11 1365.08 1372.07 1369.02 C 1371.86 1363.59 1371.44 1359.64 1372.39 1354.26 z"/>
              <path transform="translate(0,0)" fill="rgb(154,96,32)" d="M 1205.44 306.948 C 1211.41 307.147 1229.05 311.741 1235.39 313.85 C 1266.27 324.122 1303.13 339.838 1325.66 363.827 C 1327.7 365.994 1331.16 372.788 1332.61 375.594 C 1323.23 372.938 1302.05 361.804 1293.09 356.956 C 1266.05 342.331 1226.84 329.093 1205.44 306.948 z"/>
              <path transform="translate(0,0)" fill="rgb(154,96,32)" d="M 1354.44 389.646 C 1366.87 394.093 1387.7 412.375 1389.44 426.343 C 1375.12 419.947 1362.43 402.422 1354.44 389.646 z"/>
            
              {/* Hidden path for calculating marker positions (ref attached here) */}
              <path
                ref={pathRef}
                d={STAFF_PATH}
                fill="none"
                stroke="transparent"
                strokeWidth="240" // Match visual width for hit area if needed
              />
            
              {/* Animated Trace Path */}
              {pathLength > 0 && (
                <path
                  d={STAFF_PATH}
                  fill="none"
                  stroke="hsl(43, 100%, 50%)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  className="pointer-events-none"
                  style={{
                    strokeDasharray: pathLength,
                    strokeDashoffset: animateTrace ? 0 : pathLength,
                    opacity: animateTrace ? 0 : 0.6,
                    transition: 'stroke-dashoffset 2.5s ease-out, opacity 1s ease-out 2s',
                    filter: 'drop-shadow(0 0 4px hsl(43, 100%, 60%))'
                  }}
                />
              )}
              
              {/* Markers rendered as glowing gemstones */}
              {markerPositions.map((pos, index) => {
                const entry = sortedEntries[index];
                if (!entry) return null;
                
                const isNewest = index === sortedEntries.length - 1;
                const isVictory = entry.categories.includes('Victory');
                const primaryCategory = entry.categories?.[0] || 'Other';
                const colors = categoryColors[primaryCategory as GratitudeCategory] || categoryColors['Other'];
                
                const gradientId = `grad-${primaryCategory.replace(/[^a-zA-Z0-9]/g, '-')}`;
                const randomDelay = (index * 7919) % 4000;

                // Gemstone dimensions - larger and more prominent
                const gemWidth = isNewest ? 90 : 64;
                const gemHeight = isNewest ? 32 : 20;

                return (
                  <Tooltip key={entry.id}>
                    <TooltipTrigger asChild>
                      <g
                        className={cn(
                          "cursor-pointer transition-transform hover:scale-110",
                          isNewest && "staff-notch-new"
                        )}
                        style={{ 
                          animation: isNewest 
                            ? 'notchBurn 1.2s ease-out forwards'
                            : `notchAppear 0.4s ease-out ${index * 0.02}s both`
                        }}
                        onClick={() => setSelectedEntry(entry)}
                      >
                        {/* Victory Pulse Effect */}
                        {isVictory && !isNewest && (
                          <ellipse
                            cx={pos.x}
                            cy={pos.y}
                            rx={gemWidth / 2 + 8}
                            ry={gemHeight / 2 + 6}
                            fill={colors.glow}
                            style={{
                              filter: 'blur(8px)',
                              transformBox: 'fill-box',
                              transformOrigin: 'center',
                              animation: `victory-pulse 2s ease-in-out ${randomDelay}ms infinite`
                            }}
                          />
                        )}

                        {/* Outer glow ring */}
                        <ellipse
                          cx={pos.x}
                          cy={pos.y}
                          rx={gemWidth / 2 + 6}
                          ry={gemHeight / 2 + 4}
                          fill={colors.glow}
                          fillOpacity={isNewest ? 0.4 : 0.2}
                          style={{
                            filter: `blur(4px)`,
                            animation: isNewest ? 'none' : `breathe 3s ease-in-out ${randomDelay}ms infinite alternate`
                          }}
                        />
                        
                        {/* Shadow underneath */}
                        <ellipse
                          cx={pos.x + 2}
                          cy={pos.y + 3}
                          rx={gemWidth / 2}
                          ry={gemHeight / 2}
                          fill="rgba(0,0,0,0.3)"
                          style={{ filter: 'blur(2px)' }}
                        />
                        
                        {/* Main gemstone body */}
                        <ellipse
                          cx={pos.x}
                          cy={pos.y}
                          rx={gemWidth / 2}
                          ry={gemHeight / 2}
                          fill={`url(#${gradientId})`}
                          stroke={colors.fill}
                          strokeWidth={1.5}
                          style={{
                            filter: isNewest 
                              ? `drop-shadow(0 0 12px ${colors.glow}) drop-shadow(0 0 6px ${colors.fill})`
                              : `drop-shadow(0 0 4px ${colors.glow})`,
                          }}
                        />
                        
                        {/* Inner highlight (top) */}
                        <ellipse
                          cx={pos.x - gemWidth / 6}
                          cy={pos.y - gemHeight / 4}
                          rx={gemWidth / 4}
                          ry={gemHeight / 4}
                          fill="white"
                          fillOpacity={0.6}
                        />
                        
                        {/* Small sparkle dot */}
                        <circle
                          cx={pos.x - gemWidth / 4}
                          cy={pos.y - gemHeight / 3}
                          r={1.5}
                          fill="white"
                          fillOpacity={0.9}
                        />
                        
                        {/* Bottom reflection */}
                        <ellipse
                          cx={pos.x + gemWidth / 6}
                          cy={pos.y + gemHeight / 4}
                          rx={gemWidth / 5}
                          ry={gemHeight / 5}
                          fill={colors.glow}
                          fillOpacity={0.4}
                        />
                        
                        {/* Animated effects for newest entry */}
                        {isNewest && (
                          <>
                            {/* Pulsing outer ring */}
                            <ellipse
                              cx={pos.x}
                              cy={pos.y}
                              rx={gemWidth / 2 + 4}
                              ry={gemHeight / 2 + 3}
                              fill="none"
                              stroke={colors.glow}
                              strokeWidth="2"
                              opacity="0.6"
                              className="animate-glow-pulse"
                            />
                            {/* Sparkle particles */}
                            <circle
                              cx={pos.x - gemWidth / 2}
                              cy={pos.y - gemHeight}
                              r="2"
                              fill={colors.glow}
                              opacity="0.8"
                              style={{ animation: 'ember 1.5s ease-out infinite' }}
                            />
                            <circle
                              cx={pos.x + gemWidth / 3}
                              cy={pos.y - gemHeight - 4}
                              r="1.5"
                              fill="white"
                              opacity="0.9"
                              style={{ animation: 'ember 1.8s ease-out 0.3s infinite' }}
                            />
                            <circle
                              cx={pos.x + gemWidth / 2}
                              cy={pos.y - gemHeight / 2}
                              r="1"
                              fill={colors.glow}
                              opacity="0.7"
                              style={{ animation: 'ember 2s ease-out 0.6s infinite' }}
                            />
                            {/* Extra sparkles */}
                            <circle cx={pos.x - gemWidth/2} cy={pos.y - 10} r="3" fill="white" style={{ animation: 'sparkle-ping 1s ease-out infinite' }} />
                            <circle cx={pos.x + gemWidth/2} cy={pos.y + 10} r="2" fill="white" style={{ animation: 'sparkle-ping 1.5s ease-out 0.5s infinite' }} />
                            <circle cx={pos.x} cy={pos.y - gemHeight} r="4" fill="white" style={{ animation: 'sparkle-ping 2s ease-out 0.2s infinite' }} />
                          </>
                        )}
                      </g>
                    </TooltipTrigger>
                    <TooltipContent 
                      side="right" 
                      className="max-w-[200px] sm:max-w-[250px] p-3 bg-card/95 backdrop-blur-sm border-border"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Calendar className="w-3 h-3" />
                          <span>{format(new Date(entry.date), 'MMMM d, yyyy')}</span>
                        </div>
                        <p className="text-sm font-medium line-clamp-3">
                          {entry.content}
                        </p>
                        {entry.categories && entry.categories.length > 0 && (
                          <div className="flex items-center gap-1 flex-wrap pt-1">
                            <Tag className="w-3 h-3 text-muted-foreground" />
                            {entry.categories.slice(0, 2).map((cat) => (
                              <span 
                                key={cat} 
                                className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground"
                              >
                                {cat}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="text-xs text-muted-foreground italic pt-1">
                          Click to view full entry
                        </p>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </g>
          </svg>
        </div>
        
        {/* Count Display */}
        <div className="text-center mt-6 space-y-2">
          <p className="text-4xl sm:text-5xl font-display font-bold gold-text">{entries.length}</p>
          <p className="text-sm text-muted-foreground">
            {entries.length === 1 ? 'mark' : 'marks'} on your staff
          </p>
          
          {/* Progress indicator */}
          {entries.length > 0 && (
            <div className="flex flex-col items-center gap-1 pt-2">
              <div className="w-32 h-1.5 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-accent to-gold-glow transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {Math.round(progressPercent)}% to yearly goal (365)
              </p>
            </div>
          )}
          
          {remainingCount > 0 && (
            <p className="text-xs text-muted-foreground">
              (showing {maxMarks} of {entries.length})
            </p>
          )}
        </div>

        {/* Category Legend - with larger color indicators */}
        {showLegend && legendItems.length > 0 && (
          <div className="mt-8 flex flex-wrap justify-center gap-x-4 gap-y-2 max-w-lg mx-auto px-4">
          {legendItems.map(({ category, colors }) => (
            <div key={category} className="flex items-center gap-1.5">
              <span 
                className="w-3 h-3 rounded-full shadow-sm" 
                style={{ 
                  backgroundColor: colors.fill,
                  boxShadow: `0 0 4px ${colors.glow}`,
                }}
              />
              <span className="text-[10px] sm:text-xs text-muted-foreground font-medium whitespace-nowrap">{category}</span>
            </div>
          ))}
          </div>
        )}
        
        {/* Entry Detail Dialog */}
        <Dialog open={!!selectedEntry} onOpenChange={(open) => !open && setSelectedEntry(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-accent" />
                Gratitude Entry
              </DialogTitle>
            </DialogHeader>
            
            {selectedEntry && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="w-4 h-4" />
                  <span>{format(new Date(selectedEntry.date), 'EEEE, MMMM d, yyyy')}</span>
                </div>
                
                <p className="text-foreground leading-relaxed">
                  {selectedEntry.content}
                </p>
                
                {selectedEntry.categories && selectedEntry.categories.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <Tag className="w-4 h-4 text-muted-foreground" />
                    {selectedEntry.categories.map((cat) => (
                      <span 
                        key={cat} 
                        className="text-xs px-2 py-1 rounded-full bg-accent/10 text-accent border border-accent/20"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                )}
                
                {selectedEntry.scripture && (
                  <blockquote className="border-l-2 border-accent pl-3 italic text-muted-foreground">
                    {selectedEntry.scripture.reference}
                  </blockquote>
                )}
                
                {selectedEntry.isPrayerRequest && (
                  <div className={cn(
                    "flex items-center gap-2 text-sm px-3 py-2 rounded-lg",
                    selectedEntry.isAnswered 
                      ? "bg-emerald-500/10 text-emerald-600" 
                      : "bg-amber-500/10 text-amber-600"
                  )}>
                    {selectedEntry.isAnswered ? '✓ Answered Prayer' : '🙏 Prayer Request'}
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
