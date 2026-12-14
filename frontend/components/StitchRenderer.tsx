import { Fragment, useMemo } from 'react';
import Svg, { Path } from 'react-native-svg';

export type StitchPoint = {
  x: number;
  y: number;
  cmd: number;
};

export type StitchBounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

export const STITCH_COLOR_PALETTE = [
  '#2E7D32',
  '#1565C0',
  '#F57C00',
  '#C62828',
  '#6A1B9A',
  '#00838F',
  '#AD1457',
  '#4E342E',
];

const JUMP_COMMAND = 1;
const TRIM_COMMAND = 2;

type StitchRendererProps = {
  colorBlocks: StitchPoint[][];
  width: number;
  height: number;
  bounds: StitchBounds;
  enable3D?: boolean;
  customColors?: string[];
};

function buildPathData(stitches: StitchPoint[]) {
  const commands: string[] = [];
  let moveToNextStitch = true;

  for (const stitch of stitches) {
    if (stitch.cmd === JUMP_COMMAND || stitch.cmd === TRIM_COMMAND) {
      moveToNextStitch = true;
      continue;
    }

    commands.push(`${moveToNextStitch ? 'M' : 'L'} ${stitch.x} ${stitch.y}`);
    moveToNextStitch = false;
  }

  return commands.join(' ');
}

export default function StitchRenderer({
  colorBlocks,
  width,
  height,
  bounds,
  enable3D = true,
  customColors,
}: StitchRendererProps) {
  const paths = useMemo(() => {
    return colorBlocks
      .map((block, index) => ({
        d: buildPathData(block),
        color:
          customColors?.[index] ??
          STITCH_COLOR_PALETTE[index % STITCH_COLOR_PALETTE.length],
      }))
      .filter((path) => path.d.length > 0);
  }, [colorBlocks, customColors]);

  const viewBoxWidth = Math.max(bounds.maxX - bounds.minX, 1);
  const viewBoxHeight = Math.max(bounds.maxY - bounds.minY, 1);

  return (
    <Svg
      width="100%"
      height={300}
      viewBox={`${bounds.minX} ${bounds.minY} ${viewBoxWidth} ${viewBoxHeight}`}
      preserveAspectRatio="xMidYMid meet"
      accessibilityLabel={`Stitch design preview, ${width} by ${height}`}
    >
      {paths.map((path, index) => (
        <Fragment key={index}>
          {enable3D ? (
            <Path
              d={path.d}
              transform="translate(1 1)"
              stroke="#000000"
              strokeOpacity={0.28}
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ) : null}
          <Path
            d={path.d}
            stroke={path.color}
            strokeWidth={1}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {enable3D ? (
            <Path
              d={path.d}
              transform="translate(-0.5 -0.5)"
              stroke="#FFFFFF"
              strokeOpacity={0.55}
              strokeWidth={0.45}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ) : null}
        </Fragment>
      ))}
    </Svg>
  );
}
