'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import styled from 'styled-components';

import {
  color,
  Icon,
  IconButton,
  layout,
  media,
  ScreenTop,
  space,
  text,
  theme,
  tokens,
  transition,
  visuallyHidden,
  wantsStill,
  WholeScreen,
} from '@/design-system';
import { IMAGE_PRESETS } from '@/lib/imagePresets';
import useBodyScrollLock from '@/utils/hooks/useBodyScrollLock';
import useFocusTrap from '@/utils/hooks/useFocusTrap';
import { moveFocus } from '@/utils/moveFocus';
import { shownVisit } from '@/utils/pageReturn';
import { keepAskingForPhoto } from '@/utils/photoAgain';
import { cropOf } from '@/utils/photoPlace';

import {
  FULL_CLIP,
  IDENTITY,
  pose,
  thumbnailPose,
  type ZoomState,
  zoomLevels,
} from './geometry';
import useLightboxGestures, { type LightboxControls } from './useLightboxGestures';

export type LightboxImage = {
  id: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  /** Shown under the photo when the asset has a real description. */
  caption?: string;
};

type Props = {
  images: LightboxImage[];
  startIndex: number;
  /**
   * The photo on the page (the clipped, rounded box with an `<img>` inside). The viewer grows
   * out of it when opening and shrinks back into it when closing.
   */
  getThumbnail: (index: number) => HTMLElement | null;
  /** After the closing animation, with the photo that was shown last. */
  onClosed: (index: number) => void;
};

type Phase = 'opening' | 'open' | 'closing';

const ms = (duration: string) => Number.parseFloat(duration);

const MOTION = {
  /** Photo flights (open, close, snap back): quick start, soft landing. */
  move: { duration: ms(tokens.motion.duration.slow), easing: tokens.motion.easing.out },
  /** Backdrop and controls. */
  fade: { duration: ms(tokens.motion.duration.base), easing: tokens.motion.easing.standard },
};

/** Photos this far from the current one stay mounted, so neighbours are loaded and decoded. */
const PRELOAD_DISTANCE = 2;

/** Web Animations, skipped (resolved at once) for reduced motion or where unsupported. */
const play = (
  element: HTMLElement | null,
  keyframes: Keyframe[],
  timing: KeyframeAnimationOptions
): Promise<void> => {
  if (!element || typeof element.animate !== 'function' || wantsStill()) {
    return Promise.resolve();
  }
  return element.animate(keyframes, timing).finished.then(
    () => undefined,
    () => undefined
  );
};

/** Freezes running animations where they are (into inline styles), so new ones start there. */
const freeze = (element: HTMLElement | null) => {
  element?.getAnimations?.().forEach((animation) => {
    try {
      animation.commitStyles();
    } catch {
      // Not rendered: nothing to keep.
    }
    animation.cancel();
  });
};

const thumbnailImage = (thumbnail: HTMLElement | null) =>
  thumbnail?.querySelector('img') ?? null;

const isOnScreen = (element: HTMLElement) => {
  const { width, top, bottom } = element.getBoundingClientRect();
  return width > 0 && bottom > 0 && top < window.innerHeight;
};

/** Where a thumbnail's photo is: its image box (with hover scale), what is seen of it, its corners. */
const measureThumbnail = (thumbnail: HTMLElement) => {
  const image = thumbnailImage(thumbnail);
  const box = thumbnail.getBoundingClientRect();
  const { cut, corner } = cropOf(thumbnail, box.width);
  return {
    image,
    photo: image?.getBoundingClientRect() ?? box,
    visible: {
      left: box.left + cut.left,
      top: box.top + cut.top,
      width: box.width - cut.left - cut.right,
      height: box.height - cut.top - cut.bottom,
    },
    radius: corner,
  };
};

/** The frame's box without any drag transform on it. */
const restingRect = (frame: HTMLElement) => {
  const previous = frame.style.transform;
  frame.style.transform = 'none';
  const rect = frame.getBoundingClientRect();
  frame.style.transform = previous;
  return rect;
};

/** URL of the thumbnail as already shown in the grid: on screen instantly, sharpened later. */
const loadedThumbnailSrc = (thumbnail: HTMLElement | null) => {
  const image = thumbnailImage(thumbnail);
  return image?.complete && image.naturalWidth > 0 ? image.currentSrc : undefined;
};

/**
 * Full-screen photo viewer. Opens out of the grid thumbnail and closes back into it,
 * shows the thumbnail's pixels at once and the full-size photo as soon as it loads,
 * keeps neighbouring photos ready, and follows the finger (see `useLightboxGestures`).
 * Closes on Esc, the close button, a tap outside the photo, pulling the photo away,
 * or the browser's Back button.
 */
// eslint-disable-next-line max-lines-per-function -- opening, turning and closing share one photo and its state; taking them apart would only hide that
const Lightbox = ({ images, startIndex, getThumbnail, onClosed }: Props) => {
  const t = useTranslations('projects');
  const [index, setIndex] = useState(startIndex);
  const [zoomed, setZoomed] = useState(false);
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(() => new Set());
  // Read once on open; thumbnails lazy-loaded later simply have no placeholder.
  const [placeholders] = useState(() => images.map((_, i) => loadedThumbnailSrc(getThumbnail(i))));

  const rootRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const previousRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const indexRef = useRef(startIndex);
  const phaseRef = useRef<Phase>('opening');
  const zoomRef = useRef<ZoomState>(IDENTITY);
  /** Where the photo was when a finger caught it on its way back. */
  const caughtAt = useRef({ x: 0, y: 0 });
  /** Thumbnails hidden while their photo is "lifted out" of the grid. */
  const hiddenThumbnails = useRef(new Set<HTMLImageElement>());
  /** Whether our Back-button history entry is still on top. */
  const historyEntry = useRef(false);
  /** Arrow button that had focus when the last navigation happened. */
  const focusedArrow = useRef<'previous' | 'next' | null>(null);

  const last = images.length - 1;

  useBodyScrollLock(true);
  useFocusTrap(rootRef, true);

  const hideThumbnail = (image: HTMLImageElement | null) => {
    if (!image) return;
    image.style.opacity = '0';
    hiddenThumbnails.current.add(image);
  };

  const showThumbnails = () => {
    hiddenThumbnails.current.forEach((image) => (image.style.opacity = ''));
    hiddenThumbnails.current.clear();
  };

  const setZoom = useCallback((next: ZoomState, animate: boolean) => {
    zoomRef.current = next;
    const photo = photoRef.current;
    if (photo) {
      photo.style.transition = animate ? '' : 'none';
      photo.style.transform = pose(next.x, next.y, next.scale);
    }
    setZoomed(next.scale > 1.01);
  }, []);

  // Opening: grow out of the thumbnail.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    const backdrop = backdropRef.current;
    const chrome = chromeRef.current;
    const thumbnail = getThumbnail(startIndex);
    const animations: Promise<void>[] = [];

    if (frame && thumbnail && !wantsStill()) {
      if (isOnScreen(thumbnail)) {
        const { image, photo, visible, radius } = measureThumbnail(thumbnail);
        const from = thumbnailPose(photo, visible, frame.getBoundingClientRect(), radius);
        hideThumbnail(image);
        animations.push(
          play(frame, [from, { transform: pose(0, 0, 1), clipPath: FULL_CLIP }], MOTION.move)
        );
      } else {
        animations.push(
          play(frame, [{ opacity: 0, transform: pose(0, 0, 0.96) }, { opacity: 1 }], MOTION.move)
        );
      }
    }

    animations.push(play(backdrop, [{ opacity: 0 }, { opacity: 1 }], MOTION.move));
    void play(chrome, [{ opacity: 0 }, { opacity: 1 }], {
      ...MOTION.fade,
      delay: ms(tokens.motion.duration.fast),
      fill: 'backwards',
    });

    let cancelled = false;
    void Promise.all(animations).then(() => {
      if (!cancelled && phaseRef.current === 'opening') phaseRef.current = 'open';
    });

    return () => {
      cancelled = true;
      [frame, backdrop, chrome].forEach((element) =>
        element?.getAnimations?.().forEach((animation) => animation.cancel())
      );
      showThumbnails();
    };
    // Runs once per opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = useCallback(() => {
    if (phaseRef.current === 'closing') return;
    phaseRef.current = 'closing';

    if (historyEntry.current) {
      historyEntry.current = false;
      window.history.back();
    }

    const current = indexRef.current;
    const frame = frameRef.current;
    const backdrop = backdropRef.current;
    const chrome = chromeRef.current;
    [frame, backdrop, chrome].forEach(freeze);

    const fromOpacity = (element: HTMLElement | null) => element?.style.opacity || '1';
    const fades = [
      play(backdrop, [{ opacity: fromOpacity(backdrop) }, { opacity: 0 }], { ...MOTION.move, fill: 'forwards' }),
      play(chrome, [{ opacity: fromOpacity(chrome) }, { opacity: 0 }], { ...MOTION.fade, fill: 'forwards' }),
    ];

    const fromFrame = {
      transform: frame?.style.transform || pose(0, 0, 1),
      clipPath: frame?.style.clipPath || FULL_CLIP,
      opacity: frame?.style.opacity || '1',
    };

    const thumbnail = getThumbnail(current);
    const flyHome = () => {
      if (frame && thumbnail && isOnScreen(thumbnail) && zoomRef.current.scale <= 1.01) {
        const { image, photo, visible, radius } = measureThumbnail(thumbnail);
        const to = thumbnailPose(photo, visible, restingRect(frame), radius);
        hideThumbnail(image);
        return play(frame, [fromFrame, { ...to, opacity: 1 }], { ...MOTION.move, fill: 'forwards' });
      }
      // Zoomed in, or the thumbnail is gone: fade out where it is.
      return play(
        frame,
        [fromFrame, { transform: pose(0, 0, 0.96), clipPath: fromFrame.clipPath, opacity: 0 }],
        { ...MOTION.fade, fill: 'forwards' }
      );
    };

    let flight: Promise<void>;
    if (thumbnail && !isOnScreen(thumbnail)) {
      // Bring the page to the photo being closed, like a photo app does. The cover, which opens
      // while the page scrolls, has the shape it gets there only in the next frame.
      thumbnail.scrollIntoView?.({ block: 'center', behavior: 'instant' });
      flight = new Promise((resolve) => { window.requestAnimationFrame(resolve); }).then(flyHome);
    } else {
      flight = flyHome();
    }

    void Promise.all([flight, ...fades]).then(() => onClosed(current));
  }, [getThumbnail, onClosed]);

  const goTo = useCallback(
    (target: number) => {
      if (phaseRef.current === 'closing') return;
      const next = Math.min(Math.max(target, 0), last);
      if (next === indexRef.current) return;

      const active = document.activeElement;
      focusedArrow.current =
        active === previousRef.current ? 'previous' : active === nextRef.current ? 'next' : null;

      setZoom(IDENTITY, true);
      showThumbnails();
      indexRef.current = next;
      setIndex(next);
    },
    [last, setZoom]
  );

  // An arrow that disappears at the first/last photo hands focus to the other one.
  useEffect(() => {
    if (focusedArrow.current === 'next' && index === last) moveFocus(previousRef.current);
    if (focusedArrow.current === 'previous' && index === 0) moveFocus(nextRef.current);
    focusedArrow.current = null;
  }, [index, last]);

  // A new photo starts at fit size (its zoom element is a different node).
  useLayoutEffect(() => {
    zoomRef.current = IDENTITY;
  }, [index]);

  // Back button closes the viewer instead of leaving the page.
  useEffect(() => {
    // Leaving our entry would make the browser scroll back to where the page was when the
    // viewer opened, undoing the scroll to the thumbnail of the photo shown last.
    const { scrollRestoration } = window.history;
    window.history.scrollRestoration = 'manual';
    if (!(window.history.state as { photoViewer?: boolean } | null)?.photoViewer) {
      // The same visit to the page, so its place on it is remembered once.
      window.history.pushState({ visit: shownVisit(), photoViewer: true }, '');
    }
    historyEntry.current = true;
    const onPopState = () => {
      historyEntry.current = false;
      close();
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.history.scrollRestoration = scrollRestoration;
    };
  }, [close]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      } else if (event.key === 'ArrowRight') {
        goTo(indexRef.current + 1);
      } else if (event.key === 'ArrowLeft') {
        goTo(indexRef.current - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [close, goTo]);

  // Zoom is relative to the frame size, which changes with the window.
  useEffect(() => {
    const onResize = () => setZoom(IDENTITY, false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [setZoom]);

  const controls: LightboxControls = {
    isInteractive: () => phaseRef.current === 'open',
    zoom: () => zoomRef.current,
    setZoom,
    zoomLevels: () => zoomLevels(images[indexRef.current]?.width ?? 0, frameRef.current?.offsetWidth ?? 1),
    frame: () => frameRef.current,
    photo: () => photoRef.current,
    dragSwipe: (dx) => {
      const stage = stageRef.current;
      if (!stage) return;
      const atEnd = (dx > 0 && indexRef.current === 0) || (dx < 0 && indexRef.current === last);
      stage.dataset.dragging = '';
      stage.style.setProperty('--drag', `${atEnd ? dx * 0.3 : dx}px`);
    },
    releaseSwipe: (direction) => {
      const stage = stageRef.current;
      if (!stage) return;
      delete stage.dataset.dragging;
      stage.style.setProperty('--drag', '0px');
      if (direction) goTo(indexRef.current + direction);
    },
    dragDismiss: (dx, dy) => {
      const frame = frameRef.current;
      const stage = stageRef.current;
      if (!frame || !stage) return;
      // Still on its way back from the last pull: it goes on from there, under the finger.
      if (frame.getAnimations?.().length) {
        const { m41, m42 } = new DOMMatrix(getComputedStyle(frame).transform);
        caughtAt.current = { x: m41, y: m42 };
        [frame, backdropRef.current, chromeRef.current].forEach(freeze);
      }
      const y = caughtAt.current.y + dy;
      const progress = Math.min(Math.abs(y) / (stage.clientHeight * 0.5), 1);
      frame.style.transform = pose(caughtAt.current.x + dx * 0.5, y, 1 - progress * 0.25);
      if (backdropRef.current) backdropRef.current.style.opacity = `${1 - progress * 0.85}`;
      if (chromeRef.current) chromeRef.current.style.opacity = `${Math.max(0, 1 - progress * 3)}`;
    },
    releaseDismiss: (shouldClose) => {
      caughtAt.current = { x: 0, y: 0 };
      if (shouldClose) {
        close();
        return;
      }
      // Snap back.
      const frame = frameRef.current;
      const settle = (element: HTMLElement | null, property: 'transform' | 'opacity', rest: string) => {
        if (!element) return;
        const from = element.style[property] || rest;
        element.style[property] = '';
        void play(element, [{ [property]: from }, { [property]: rest }], MOTION.move);
      };
      settle(frame, 'transform', pose(0, 0, 1));
      settle(backdropRef.current, 'opacity', '1');
      settle(chromeRef.current, 'opacity', '1');
    },
    go: (direction) => goTo(indexRef.current + direction),
    close,
  };

  useLightboxGestures(stageRef, controls);

  // Move focus into the dialog as soon as the close button mounts.
  const focusOnMount = useCallback((node: HTMLButtonElement | null) => {
    moveFocus(node);
  }, []);

  const current = images[index];

  return (
    <Root
      ref={rootRef}
      role='dialog'
      aria-modal='true'
      aria-label={t('lightbox')}
      data-zoomed={zoomed ? '' : undefined}
    >
      <Backdrop ref={backdropRef} />
      <Stage ref={stageRef}>
        {images.map((image, i) => {
          const isCurrent = i === index;
          const near = Math.abs(i - index) <= PRELOAD_DISTANCE;
          return (
            <Slide
              key={image.id}
              aria-hidden={!isCurrent}
              style={{ '--offset': i - index } as CSSProperties}
            >
              {near && (
                <Frame
                  ref={isCurrent ? frameRef : undefined}
                  style={{ '--ratio': image.width / image.height } as CSSProperties}
                >
                  <Zoom ref={isCurrent ? photoRef : undefined}>
                    {placeholders[i] && (
                      // Exactly the file the grid already shows (any format, already decoded).
                      <Placeholder src={placeholders[i]} alt='' draggable={false} />
                    )}
                    <Photo
                      ref={keepAskingForPhoto}
                      src={image.src}
                      alt={image.alt}
                      fill
                      draggable={false}
                      loading='eager'
                      fetchPriority={isCurrent ? 'high' : 'low'}
                      quality={IMAGE_PRESETS.lightbox.quality}
                      // Zoomed in on a phone, ask for a larger file.
                      sizes={isCurrent && zoomed ? IMAGE_PRESETS.lightbox.zoomedSizes : IMAGE_PRESETS.lightbox.sizes}
                      onLoad={() => setLoaded((ids) => new Set(ids).add(image.id))}
                      $loaded={loaded.has(image.id)}
                    />
                  </Zoom>
                </Frame>
              )}
            </Slide>
          );
        })}
      </Stage>

      <Chrome ref={chromeRef}>
        <TopBar>
          <Counter aria-hidden='true'>
            {index + 1} / {images.length}
          </Counter>
          <IconButton
            variant='glass'
            type='button'
            aria-label={t('closePhoto')}
            ref={focusOnMount}
            onClick={close}
          >
            <Icon name='close' />
          </IconButton>
        </TopBar>

        {images.length > 1 && (
          <>
            <Side data-side='left'>
              <IconButton
                ref={previousRef}
                variant='glass'
                size='lg'
                type='button'
                aria-label={t('previousPhoto')}
                onClick={() => goTo(index - 1)}
                disabled={index === 0}
              >
                <Icon name='chevronLeft' />
              </IconButton>
            </Side>
            <Side data-side='right'>
              <IconButton
                ref={nextRef}
                variant='glass'
                size='lg'
                type='button'
                aria-label={t('nextPhoto')}
                onClick={() => goTo(index + 1)}
                disabled={index === last}
              >
                <Icon name='chevronRight' />
              </IconButton>
            </Side>
          </>
        )}

        {current?.caption && <Caption>{current.caption}</Caption>}
      </Chrome>

      <Status aria-live='polite'>
        {t('photoPosition', { index: index + 1, total: images.length })}
      </Status>
      <ScreenTop colour={color.overlay.stage} />
    </Root>
  );
};

export default Lightbox;

const Root = styled(WholeScreen)`
  ${theme.inverse}
  pointer-events: auto;
  overscroll-behavior: contain;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
`;

const Backdrop = styled.div`
  position: absolute;
  inset: calc(-1 * var(--beyond-screen)) 0;
  background: ${color.overlay.stage};
`;

/** Where gestures happen. Slides sit side by side and move together. A photo that is pulled or zoomed goes on behind the address bar. */
const Stage = styled.div`
  position: absolute;
  inset: 0;
  overflow-x: clip;
  touch-action: none;
`;

/** One photo, offset by `--offset` screens from the current one (plus the drag). */
const Slide = styled.div`
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: ${space[16]} ${space[24]};
  container-type: size;
  transform: translate3d(calc(var(--offset) * (100% + ${space[6]}) + var(--drag, 0px)), 0, 0);
  ${transition('transform', 'slow', 'out')}

  ${Stage}[data-dragging] > & {
    transition: none;
  }

  ${media.down('md')`
    padding: ${space[16]} 0;
  `}
`;

/** The photo at fit size: as large as the slide allows, in the photo's own proportions. */
const Frame = styled.div`
  position: relative;
  width: min(100cqw, calc(100cqh * var(--ratio)));
  aspect-ratio: var(--ratio);
  cursor: zoom-in;

  ${Root}[data-zoomed] & {
    cursor: grab;
  }

  ${Stage}[data-gesture='pan'] & {
    cursor: grabbing;
  }
`;

/** Carries the zoom transform; the frame itself carries open/close and pull-to-close. */
const Zoom = styled.div`
  position: absolute;
  inset: 0;
  transform-origin: 50% 50%;
  ${transition('transform', 'slow', 'out')}

  img {
    -webkit-user-drag: none;
  }
`;

const Placeholder = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
`;

const Photo = styled(Image)<{ $loaded: boolean }>`
  opacity: ${({ $loaded }) => ($loaded ? 1 : 0)};
  ${transition('opacity', 'fast')}
`;

/** Controls float above the stage; only the controls themselves take pointer events. */
const Chrome = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;

  button {
    pointer-events: auto;
  }
`;

const TopBar = styled.div`
  position: absolute;
  inset: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: max(${space[4]}, env(safe-area-inset-top)) ${layout.gutter} 0;
`;

const Counter = styled.p`
  ${text.label}
  color: ${color.text.muted};
  font-variant-numeric: tabular-nums;
`;

/** Previous / next: beside the photo on larger screens, in the bottom corners on phones. */
const Side = styled.div`
  position: absolute;
  inset-block: 0;
  display: flex;
  align-items: center;

  &[data-side='left'] {
    left: max(${space[6]}, env(safe-area-inset-left, 0px));
  }

  &[data-side='right'] {
    right: max(${space[6]}, env(safe-area-inset-right, 0px));
  }

  button:disabled {
    opacity: 0;
  }

  ${media.down('md')`
    inset-block: auto max(${space[4]}, env(safe-area-inset-bottom));

    &[data-side='left'] {
      left: ${layout.gutter};
    }

    &[data-side='right'] {
      right: ${layout.gutter};
    }
  `}
`;

const Caption = styled.p`
  ${text.small}
  position: absolute;
  inset: auto ${space[24]} max(${space[5]}, env(safe-area-inset-bottom));
  color: ${color.text.muted};
  text-align: center;
  ${transition('opacity')}

  /* Zoomed in, the photo goes under it and it can't be read. */
  ${Root}[data-zoomed] & {
    opacity: 0;
  }

  ${media.down('md')`
    inset-inline: ${space[20]};
  `}
`;

const Status = styled.p`
  ${visuallyHidden}
`;
