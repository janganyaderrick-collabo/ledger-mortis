import type { ReactElement, ReactNode } from 'react';

export interface StageLayerProps {
  readonly sceneWidth: number;
  readonly sceneHeight: number;
  readonly className: string;
  readonly motion: string | undefined;
  readonly children: ReactNode;
}

// Req 20.2, 20.3: one layer of the stage: an HTML box over the whole Scene that holds one svg with
// the view box of the Scene. The svg is painted once; the box moves by transform and opacity.
export function StageLayer({
  sceneWidth,
  sceneHeight,
  className,
  motion,
  children,
}: StageLayerProps): ReactElement {
  return (
    <div className={`graveyard-layer ${className}`} data-motion={motion} aria-hidden="true">
      <svg
        className="graveyard-layer__svg"
        viewBox={`0 0 ${String(sceneWidth)} ${String(sceneHeight)}`}
        focusable="false"
      >
        {children}
      </svg>
    </div>
  );
}
