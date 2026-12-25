/**
 * Pure geometry for the photo viewer. All values are CSS pixels.
 *
 * The viewer shows each photo in a "frame" centred on the stage (the full-screen area).
 * Zoom is a transform on the photo inside the frame: `translate(x, y) scale(scale)` with
 * the origin at the frame's centre, so `x`/`y` are offsets from the stage centre.
 */

export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
export type Rect = Size & { left: number; top: number };
export type ZoomState = { scale: number; x: number; y: number };
/** Where a pointer was at a moment (ms). */
export type Sample = Point & { t: number };

export const IDENTITY: ZoomState = { scale: 1, x: 0, y: 0 };

/** Clip that shows the whole frame (same shape as `thumbnailPose` clips, so they interpolate). */
export const FULL_CLIP = 'inset(0px 0px 0px 0px round 0px)';

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** Movement past a limit counts only partly, like iOS overscroll. */
export const rubberBand = (value: number, min: number, max: number, factor = 0.3) => {
  if (value < min) return min + (value - min) * factor;
  if (value > max) return max + (value - max) * factor;
  return value;
};

/** Only the last moments of a drag decide whether it was a flick. */
export const VELOCITY_WINDOW_MS = 100;

/**
 * Speed (px per ms) at which a finger let go at time `now`. Movement older than the window
 * doesn't count: dragging, resting and then lifting is not a flick.
 */
export const releaseVelocity = (samples: Sample[], now: number): Point => {
  const recent = samples.filter((sample) => now - sample.t <= VELOCITY_WINDOW_MS);
  const first = recent[0];
  const last = recent.at(-1);
  if (!first || !last || last.t <= first.t) return { x: 0, y: 0 };
  const dt = last.t - first.t;
  return { x: (last.x - first.x) / dt, y: (last.y - first.y) / dt };
};

/** One transform syntax everywhere, so keyframes always interpolate component-wise. */
export const pose = (x: number, y: number, scale: number) =>
  `translate3d(${x}px, ${y}px, 0px) scale(${scale})`;

const centre = (rect: Rect): Point => ({
  x: rect.left + rect.width / 2,
  y: rect.top + rect.height / 2,
});

/**
 * Transform + clip that make the frame look exactly like the thumbnail: the photo
 * covering `photo` (the thumbnail image's box, including any hover scale), cropped to
 * `visible` (the thumbnail's own box) with its rounded corners. Used as the first keyframe
 * when opening and the last when closing.
 */
export const thumbnailPose = (photo: Rect, visible: Rect, frame: Rect, cornerRadius: number) => {
  const scale = Math.max(photo.width / frame.width, photo.height / frame.height);
  const from = centre(photo);
  const to = centre(frame);

  // The visible window in the frame's own, unscaled coordinates.
  const left = frame.width / 2 + (visible.left - from.x) / scale;
  const right = frame.width / 2 - (visible.left + visible.width - from.x) / scale;
  const top = frame.height / 2 + (visible.top - from.y) / scale;
  const bottom = frame.height / 2 - (visible.top + visible.height - from.y) / scale;

  return {
    transform: pose(from.x - to.x, from.y - to.y, scale),
    clipPath: `inset(${top}px ${right}px ${bottom}px ${left}px round ${cornerRadius / scale}px)`,
  };
};

/** How far a zoomed photo may move before an edge would come into view (0 when it fits). */
export const panLimits = (frame: Size, stage: Size, scale: number): Point => ({
  x: Math.max(0, (frame.width * scale - stage.width) / 2),
  y: Math.max(0, (frame.height * scale - stage.height) / 2),
});

/** Keeps scale within 1…max and the photo covering the stage where it is larger than it. */
export const clampZoom = (zoom: ZoomState, frame: Size, stage: Size, maxScale: number): ZoomState => {
  const scale = clamp(zoom.scale, 1, maxScale);
  const limits = panLimits(frame, stage, scale);
  return {
    scale,
    x: clamp(zoom.x, -limits.x, limits.x),
    y: clamp(zoom.y, -limits.y, limits.y),
  };
};

/** Zooms to `scale` keeping the photo point under `anchor` (relative to the stage centre) still. */
export const zoomAround = (zoom: ZoomState, scale: number, anchor: Point): ZoomState => {
  const ratio = scale / zoom.scale;
  return {
    scale,
    x: anchor.x - (anchor.x - zoom.x) * ratio,
    y: anchor.y - (anchor.y - zoom.y) * ratio,
  };
};

/**
 * Zoom levels for a photo: double-tap/click goes to its natural resolution (at least 2×,
 * at most 3×); pinch can go to 4×.
 */
export const zoomLevels = (naturalWidth: number, frameWidth: number) => ({
  toggle: clamp(naturalWidth / Math.max(frameWidth, 1), 2, 3),
  max: 4,
});
