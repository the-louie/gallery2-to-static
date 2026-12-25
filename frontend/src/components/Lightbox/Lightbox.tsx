/**
 * Lightbox Component
 *
 * An accessible lightbox/modal component for full-screen image viewing with
 * proper focus management, keyboard support, ARIA attributes, and comprehensive
 * accessibility features.
 *
 * ## Features
 *
 * - Full-screen image display in modal overlay
 * - Focus trap for accessibility (focus stays within modal)
 * - Keyboard support (Escape to close, Tab to navigate, Arrow keys for navigation)
 * - ARIA attributes for screen readers (role="dialog", aria-modal)
 * - Image metadata display (title, description, summary, owner, dimensions, date)
 * - BBCode formatting support in image titles (e.g., [b]bold[/b], [i]italic[/i])
 * - Image navigation (Previous/Next buttons and keyboard)
 * - Image counter display (e.g., "3 of 15")
 * - Automatic preloading of adjacent images for smooth navigation
 * - Body scroll lock when modal is open
 * - Backdrop click-to-close
 * - Responsive design (mobile and desktop)
 * - Loading and error states
 * - Image zoom and pan functionality
 * - Mouse wheel: previous/next image
 * - Mouse wheel zoom (Ctrl/Cmd + scroll)
 * - Touch pinch zoom for mobile devices
 * - Touch swipe left/right - Navigate between images
 * - Touch swipe up/down - Close lightbox
 * - Zoom controls (zoom in, zoom out, reset)
 *
 * ## Usage
 *
 * ```tsx
 * import { Lightbox } from '@/components/Lightbox';
 *
 * <Lightbox
 *   isOpen={isOpen}
 *   image={imageData}
 *   onClose={() => setIsOpen(false)}
 *   albumContext={albumImages}
 *   albumId={albumId}
 *   onNext={navigateToNext}
 *   onPrevious={navigateToPrevious}
 * />
 * ```
 *
 * ## Keyboard Shortcuts
 *
 * - `Escape` - Close modal
 * - `Tab` - Navigate between focusable elements within modal
 * - `Enter` or `Space` - Activate close button
 * - `ArrowLeft` - Navigate to previous image (when navigation available)
 * - `ArrowRight` - Navigate to next image (when navigation available)
 * - `Mouse Wheel` - Previous/next image
 * - `Ctrl/Cmd + Mouse Wheel` - Zoom in/out
 * - `Mouse Drag` - Pan when zoomed
 * - `Touch Pinch` - Zoom on mobile devices
 * - `Touch Drag` - Pan on mobile devices
 * - `Touch Swipe Left/Right` - Navigate between images (when not zoomed)
 * - `Touch Swipe Up/Down` - Close lightbox (when not zoomed)
 *
 * ## Touch Gesture Behavior
 *
 * Swipe gestures require a minimum distance of 50px and minimum velocity of 0.3px/ms.
 * Swipe detection has a 30-degree angle tolerance from horizontal/vertical.
 * Swipe gestures are disabled when the image is zoomed (pan takes priority).
 * Swipe gestures are disabled during pinch zoom (pinch zoom takes priority).
 * Visual feedback is provided during swipe: horizontal swipes translate the image,
 * vertical swipes reduce backdrop opacity.
 *
 * @module frontend/src/components/Lightbox
 */

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faXmark,
  faChevronLeft,
  faChevronRight,
  faPlus,
  faMinus,
  faRotateRight,
  faImage,
} from "@fortawesome/free-solid-svg-icons";
import type { Image, BreadcrumbPath } from "@/types";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { parseBBCodeDecoded } from "@/utils/bbcode";
import { decodeHtmlEntities } from "@/utils/decodeHtmlEntities";
import { displayTitle } from "@/utils/displayTitle";
import { useImageNavigation } from "@/hooks/useImageNavigation";
import { useImagePreload } from "@/hooks/useImagePreload";
import { useImageZoom } from "@/hooks/useImageZoom";
import { useWheelNavigation } from "@/hooks/useWheelNavigation";
import { UPSCALE_MIN_SIDE } from "@/utils/imageUrl";
import { useProgressiveImage } from "@/hooks/useProgressiveImage";
import { useSwipeGesture } from "@/hooks/useSwipeGesture";
import "./Lightbox.css";

/**
 * Props for Lightbox component
 */
export interface LightboxProps {
  /** Whether the modal is open */
  isOpen: boolean;
  /** Image data to display */
  image: Image | null;
  /** Callback function when modal should close */
  onClose: () => void;
  /** Optional CSS class name */
  className?: string;
  /** Optional array of images in album context for navigation */
  albumContext?: Image[];
  /** Optional album ID for navigation context */
  albumId?: number | null;
  /** Optional callback function for next image navigation */
  onNext?: () => void;
  /** Optional callback function for previous image navigation */
  onPrevious?: () => void;
  /** Optional breadcrumb path for album hierarchy; when provided, breadcrumbs are shown at top of overlay (e.g. from ImageDetailPage). */
  breadcrumbPath?: BreadcrumbPath | null;
  /**
   * The picture's describing text for search engines and screen readers, as the static photo page
   * gives it ("Fredag, DreamHack Summer 2008, bild 3 av 39" for a photo titled like its file).
   * Without it the photo's title or description is used.
   */
  alt?: string;
}

/**
 * Lightbox component
 *
 * Displays a full-screen image in an accessible modal overlay with focus trap,
 * keyboard support, and ARIA attributes for screen readers.
 *
 * @param props - Component props
 * @returns React component
 */
export function Lightbox({
  isOpen,
  image,
  onClose,
  className,
  albumContext = [],
  albumId: _albumId = null,
  onNext,
  onPrevious,
  breadcrumbPath,
  alt,
}: LightboxProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const thumbnailImgRef = useRef<HTMLImageElement>(null);
  const fullImgRef = useRef<HTMLImageElement>(null);
  const [domFullImageLoaded, setDomFullImageLoaded] = useState(false);

  // Immersive view: a click on the image hides all chrome (breadcrumb, nav, zoom,
  // metadata, counter, close) so the full-bleed image fills the viewport; clicking
  // again brings it back. Persisted across image navigation so arrow keys keep the
  // same view style.
  const [chromeHidden, setChromeHidden] = useState(false);
  // Tracks whether a pointer moved (pan drag / touch move) between press and release,
  // so the click that ends a drag or swipe does not toggle the chrome.
  const pointerMovedRef = useRef(false);

  // Visual feedback state for swipe gestures
  const [swipeFeedback, setSwipeFeedback] = useState<{
    translateX: number;
    translateY: number;
    opacity: number;
  }>({
    translateX: 0,
    translateY: 0,
    opacity: 1,
  });

  // Use progressive image loading hook
  const progressiveImage = useProgressiveImage(image, true);

  // Drag state for pan
  const dragStateRef = useRef<{
    isDragging: boolean;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
  }>({
    isDragging: false,
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
  });

  // Touch state for pinch zoom
  const touchStateRef = useRef<{
    touches: Map<number, { x: number; y: number }>;
    initialDistance: number;
    initialZoom: number;
    initialPan: { x: number; y: number };
  }>({
    touches: new Map(),
    initialDistance: 0,
    initialZoom: 100,
    initialPan: { x: 0, y: 0 },
  });

  // Use image navigation hook for next/previous functionality
  const navigation = useImageNavigation(albumContext, image?.id || null);

  // Preload adjacent images for smooth navigation (uses full image URLs)
  useImagePreload(image, albumContext);

  // Get image dimensions for zoom
  const imageWidth = image?.width || 0;
  const imageHeight = image?.height || 0;

  // Get container dimensions for zoom calculations
  const [containerDimensions, setContainerDimensions] = useState<{
    width: number;
    height: number;
  }>({ width: 0, height: 0 });

  // Update container dimensions
  useEffect(() => {
    if (!imageContainerRef.current) {
      return;
    }

    const updateDimensions = () => {
      if (imageContainerRef.current) {
        const rect = imageContainerRef.current.getBoundingClientRect();
        setContainerDimensions({
          width: rect.width,
          height: rect.height,
        });
      }
    };

    updateDimensions();
    window.addEventListener("resize", updateDimensions);

    return () => {
      window.removeEventListener("resize", updateDimensions);
    };
  }, [isOpen]);

  // Use zoom hook
  const zoom = useImageZoom(
    imageWidth,
    imageHeight,
    containerDimensions.width,
    containerDimensions.height
  );
  // Stable members of the zoom API, so hook dependency lists name exactly what each hook uses
  const { zoom: zoomLevel, setZoom, setPan, resetZoom } = zoom;

  // Determine if navigation is available
  const canNavigate = useMemo(() => {
    return (
      albumContext.length > 1 && (navigation.hasNext || navigation.hasPrevious)
    );
  }, [albumContext.length, navigation.hasNext, navigation.hasPrevious]);

  // Determine if swipe gestures should be enabled
  // Swipe is disabled when zoomed (pan takes priority)
  const swipeEnabled = useMemo(() => {
    return !zoom.isZoomed;
  }, [zoom.isZoomed]);

  // Swipe gesture handlers for navigation and close
  const swipeHandlers = useSwipeGesture({
    onSwipeLeft: useCallback(() => {
      if (canNavigate && onNext && navigation.hasNext) {
        onNext();
      }
      setSwipeFeedback({ translateX: 0, translateY: 0, opacity: 1 });
    }, [canNavigate, onNext, navigation.hasNext]),
    onSwipeRight: useCallback(() => {
      if (canNavigate && onPrevious && navigation.hasPrevious) {
        onPrevious();
      }
      setSwipeFeedback({ translateX: 0, translateY: 0, opacity: 1 });
    }, [canNavigate, onPrevious, navigation.hasPrevious]),
    onSwipeUp: useCallback(() => {
      onClose();
      setSwipeFeedback({ translateX: 0, translateY: 0, opacity: 1 });
    }, [onClose]),
    onSwipeDown: useCallback(() => {
      onClose();
      setSwipeFeedback({ translateX: 0, translateY: 0, opacity: 1 });
    }, [onClose]),
    onSwipeStart: useCallback(() => {
      setSwipeFeedback({ translateX: 0, translateY: 0, opacity: 1 });
    }, []),
    onSwipeCancel: useCallback(() => {
      setSwipeFeedback({ translateX: 0, translateY: 0, opacity: 1 });
    }, []),
    onSwipeProgress: useCallback(
      ({
        dx,
        dy,
        direction,
      }: {
        dx: number;
        dy: number;
        distance: number;
        direction: "left" | "right" | "up" | "down" | null;
      }) => {
        // Only update feedback if direction is determined
        if (!direction) {
          return;
        }

        if (direction === "left" || direction === "right") {
          // Horizontal swipe: translate image
          const maxTranslate = 100;
          const translateX = Math.max(
            -maxTranslate,
            Math.min(maxTranslate, dx * 0.5)
          );
          setSwipeFeedback(
            (prev: {
              translateX: number;
              translateY: number;
              opacity: number;
            }) => ({
              ...prev,
              translateX,
            })
          );
        } else if (direction === "up" || direction === "down") {
          // Vertical swipe: reduce backdrop opacity
          const maxDistance = 200;
          const progress = Math.min(1, Math.abs(dy) / maxDistance);
          const opacity = Math.max(0.5, 1 - progress * 0.5);
          setSwipeFeedback(
            (prev: {
              translateX: number;
              translateY: number;
              opacity: number;
            }) => ({
              ...prev,
              opacity,
            })
          );
        }
      },
      []
    ),
    enabled: swipeEnabled && isOpen,
    enableHorizontal: canNavigate,
    enableVertical: true,
  });

  // Alt text: the describing text when the page gives one, else the title or description (plain text, no BBCode)
  const altText = useMemo(() => {
    if (!image) {
      return "Image";
    }
    const raw = alt || image.title || image.description || "Image";
    return decodeHtmlEntities(raw);
  }, [image, alt]);

  // Parse BBCode in image title for display
  const imageTitle = image?.title;
  const parsedTitle = useMemo(() => {
    if (!imageTitle) {
      return null;
    }
    // TITLE-01: photos are usually named by their filename; clean it for display.
    return parseBBCodeDecoded(displayTitle(imageTitle));
  }, [imageTitle]);

  // Format date from timestamp
  const formattedDate = useMemo(() => {
    if (!image || !image.timestamp) {
      return null;
    }
    try {
      const date = new Date(image.timestamp * 1000);
      return date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return null;
    }
  }, [image]);

  // Format dimensions
  const dimensions = useMemo(() => {
    if (!image || !image.width || !image.height) {
      return null;
    }
    return `${image.width} × ${image.height}`;
  }, [image]);

  // Calculate image counter text (1-based for display)
  const imageCounter = useMemo(() => {
    // Don't show counter for single image or empty context
    if (albumContext.length <= 1) {
      return null;
    }
    // Don't show counter if current image is not found in context
    if (navigation.currentIndex < 0) {
      return null;
    }
    const currentPosition = navigation.currentIndex + 1;
    const total = navigation.totalImages;
    // Ensure we have valid values
    if (total > 0 && currentPosition > 0) {
      return `${currentPosition} of ${total}`;
    }
    return null;
  }, [albumContext.length, navigation.currentIndex, navigation.totalImages]);

  // Determine loading and error states from progressive image hook
  const isLoading =
    progressiveImage.state === "thumbnail" ||
    progressiveImage.state === "thumbnail-loaded";
  const isFullLoaded = progressiveImage.state === "full-loaded";
  // While the full image loads, the blurred thumbnail fills the box the full image will take
  // (same aspect ratio, same size limits), instead of showing at its own 400 px size.
  // Small originals (longest side under 768px) take a 768px box: upscaled, never smaller than the
  // thumbnail they were opened from (operator, 2026-10-26); the export's Lanczos copy is loaded when
  // it exists (getDisplayImageUrl), else the browser scales the original.
  const shownWidth = useMemo(() => {
    if (!image?.width || !image?.height) return null;
    const longest = Math.max(image.width, image.height);
    return longest < UPSCALE_MIN_SIDE
      ? Math.round((image.width * UPSCALE_MIN_SIDE) / longest)
      : image.width;
  }, [image?.width, image?.height]);
  const thumbnailPlaceholderStyle = useMemo<
    React.CSSProperties | undefined
  >(() => {
    if (!image?.width || !image?.height || shownWidth === null)
      return undefined;
    return {
      aspectRatio: `${image.width} / ${image.height}`,
      width: `min(100%, ${shownWidth}px, calc(100vh * ${image.width / image.height}))`,
      height: "auto",
    };
  }, [image?.width, image?.height, shownWidth]);
  const upscaledStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (
      !image?.width ||
      !image?.height ||
      shownWidth === null ||
      shownWidth === image.width
    )
      return undefined;
    return {
      width: `min(100%, ${shownWidth}px, calc(100vh * ${image.width / image.height}))`,
      height: "auto",
    };
  }, [image?.width, image?.height, shownWidth]);
  const hasError = progressiveImage.hasError;

  // Debug: log when image or progressive state changes (DEV only)
  const debugLoggedRef = useRef<{ imageId: number | undefined; state: string }>(
    { imageId: undefined, state: "" }
  );
  if (typeof import.meta !== "undefined" && import.meta.env?.DEV && image) {
    const prev = debugLoggedRef.current;
    if (prev.imageId !== image.id || prev.state !== progressiveImage.state) {
      debugLoggedRef.current = {
        imageId: image.id,
        state: progressiveImage.state,
      };
      console.log("[Lightbox]", {
        imageId: image.id,
        state: progressiveImage.state,
        isFullLoaded,
        hasError,
        hasFullUrl: Boolean(progressiveImage.fullImageUrl),
        fullUrlTail: progressiveImage.fullImageUrl?.slice(-50),
      });
    }
  }

  // Reset DOM image load state when image changes
  // Keyed on the identifying fields, not the object: a new object for the same image must not reset.
  // Adjusted during render, so the new image never renders with the previous load state (REFAC-01)
  const imageKey =
    image == null
      ? null
      : `${image.id}|${image.pathComponent}|${image.urlPath}`;
  const [stateImageKey, setStateImageKey] = useState(imageKey);
  if (stateImageKey !== imageKey) {
    setStateImageKey(imageKey);
    if (imageKey !== null) setDomFullImageLoaded(false);
  }

  // Reset the immersive chrome state when the lightbox opens (kept across image
  // navigation so adjacent images show in the same view style). Done in render,
  // not an effect, so a reopen never paints one frame with the previous state.
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) setChromeHidden(false);
  }

  // Reset zoom when image ID changes (separate effect to avoid dependency issues)
  const imageId = image?.id;
  useEffect(() => {
    if (isOpen && imageId !== undefined) {
      resetZoom();
    }
  }, [isOpen, imageId, resetZoom]);

  // Handle body scroll lock when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      // Store original overflow style
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      // Restore on cleanup
      return () => {
        // Only restore if body element still exists
        if (document.body) {
          document.body.style.overflow = originalOverflow;
        }
      };
    }
  }, [isOpen]);

  // Handle focus trap and focus management
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    // Store the element that had focus before modal opened
    previousActiveElementRef.current =
      (document.activeElement as HTMLElement) || null;

    // Focus the close button when modal opens
    const timer = setTimeout(() => {
      if (closeButtonRef.current) {
        closeButtonRef.current.focus();
      }
    }, 0);

    // Handle focus trap - keep focus within modal
    const handleFocusTrap = (event: KeyboardEvent) => {
      if (event.key !== "Tab") {
        return;
      }

      const modal = modalRef.current;
      if (!modal) {
        return;
      }

      // Find all focusable elements within modal
      const focusableElements = modal.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );

      const firstFocusable = focusableElements[0];
      const lastFocusable = focusableElements[focusableElements.length - 1];

      // If Shift+Tab on first element, focus last element
      if (event.shiftKey && document.activeElement === firstFocusable) {
        event.preventDefault();
        lastFocusable?.focus();
      }
      // If Tab on last element, focus first element
      else if (!event.shiftKey && document.activeElement === lastFocusable) {
        event.preventDefault();
        firstFocusable?.focus();
      }
    };

    document.addEventListener("keydown", handleFocusTrap);

    // Cleanup
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleFocusTrap);

      // Restore focus to previous element when modal closes
      if (previousActiveElementRef.current) {
        try {
          // Check if element is still in the DOM and focusable
          if (
            document.body.contains(previousActiveElementRef.current) &&
            typeof previousActiveElementRef.current.focus === "function"
          ) {
            previousActiveElementRef.current.focus();
          }
        } catch {
          // Silently fail if focus restoration fails (element may be removed from DOM)
        }
      }
    };
  }, [isOpen]);

  // Handle Escape key to close modal and arrow keys for navigation
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        // In focus mode (chrome hidden), Escape exits focus mode and brings the
        // chrome back instead of closing the viewer and returning to the album.
        if (chromeHidden) {
          setChromeHidden(false);
        } else {
          onClose();
        }
      } else if (event.key === "ArrowRight" && onNext && navigation.hasNext) {
        event.preventDefault();
        onNext();
      } else if (
        event.key === "ArrowLeft" &&
        onPrevious &&
        navigation.hasPrevious
      ) {
        event.preventDefault();
        onPrevious();
      }
    };

    document.addEventListener("keydown", handleKeyboard);

    return () => {
      document.removeEventListener("keydown", handleKeyboard);
    };
  }, [
    isOpen,
    onClose,
    onNext,
    onPrevious,
    navigation.hasNext,
    navigation.hasPrevious,
    chromeHidden,
  ]);

  // Scroll wheel: previous/next image (VIEW-03). Off while zoomed in, so a stray turn does not lose the spot.
  useWheelNavigation({
    enabled: isOpen && canNavigate && !zoom.isZoomed,
    onPrevious: navigation.hasPrevious ? onPrevious : undefined,
    onNext: navigation.hasNext ? onNext : undefined,
  });

  // Handle mouse wheel zoom (Ctrl/Cmd + scroll)
  useEffect(() => {
    if (!isOpen || !imageContainerRef.current) {
      return;
    }

    const handleWheel = (event: WheelEvent) => {
      // Only zoom if Ctrl (Windows/Linux) or Cmd (Mac) is pressed
      if (!event.ctrlKey && !event.metaKey) {
        return;
      }

      event.preventDefault();

      // Get mouse position relative to image container
      const rect = imageContainerRef.current?.getBoundingClientRect();
      if (!rect) {
        return;
      }

      const centerX = event.clientX - rect.left;
      const centerY = event.clientY - rect.top;

      // Get current zoom state
      const currentZoom = zoomLevel;

      // Calculate zoom delta from wheel delta
      const zoomDelta = -event.deltaY * 0.5; // Adjust sensitivity
      const newZoom = Math.max(100, Math.min(400, currentZoom + zoomDelta));

      setZoom(newZoom, centerX, centerY);
    };

    const container = imageContainerRef.current;
    container.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      container.removeEventListener("wheel", handleWheel);
    };
  }, [isOpen, zoomLevel, setZoom]);

  // Handle mouse drag pan
  const handleMouseDown = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      // Only pan if zoomed
      if (!zoom.isZoomed) {
        return;
      }

      // Don't start drag if clicking on buttons or other controls
      if (
        (event.target as HTMLElement).closest("button") ||
        (event.target as HTMLElement).closest(".lightbox-counter")
      ) {
        return;
      }

      event.preventDefault();
      pointerMovedRef.current = false;
      dragStateRef.current = {
        isDragging: true,
        startX: event.clientX,
        startY: event.clientY,
        startPanX: zoom.pan.x,
        startPanY: zoom.pan.y,
      };

      // Change cursor to grabbing
      if (imageContainerRef.current) {
        imageContainerRef.current.style.cursor = "grabbing";
      }
    },
    [zoom.isZoomed, zoom.pan]
  );

  const handleMouseMove = useCallback(
    (event: MouseEvent) => {
      if (!dragStateRef.current.isDragging) {
        return;
      }

      event.preventDefault();

      const deltaX = event.clientX - dragStateRef.current.startX;
      const deltaY = event.clientY - dragStateRef.current.startY;
      if (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4) {
        pointerMovedRef.current = true;
      }

      zoom.setPan(
        dragStateRef.current.startPanX + deltaX,
        dragStateRef.current.startPanY + deltaY
      );
    },
    [zoom]
  );

  const handleMouseUp = useCallback(() => {
    if (dragStateRef.current.isDragging) {
      dragStateRef.current.isDragging = false;
      if (imageContainerRef.current) {
        imageContainerRef.current.style.cursor = zoom.isZoomed
          ? "grab"
          : "default";
      }
    }
  }, [zoom.isZoomed]);

  // Add mouse event listeners for pan
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isOpen, handleMouseMove, handleMouseUp]);

  // Handle touch events for pinch zoom and pan
  const handleTouchStart = useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      const touches = Array.from(event.touches);

      // Always call swipe handler first (it will check if it should handle it)
      swipeHandlers.onTouchStart(event);

      if (touches.length === 1) {
        // Single touch - pan if zoomed, otherwise swipe handles it
        if (!zoom.isZoomed) {
          // Swipe will handle this - swipe handler will prevent default when needed
          // Don't prevent default here to allow swipe handler to decide
          return;
        }

        event.preventDefault();
        const touch = touches[0] as Touch;
        dragStateRef.current = {
          isDragging: true,
          startX: touch.clientX,
          startY: touch.clientY,
          startPanX: zoom.pan.x,
          startPanY: zoom.pan.y,
        };
      } else if (touches.length === 2) {
        // Two touches - pinch zoom (takes priority over swipe)
        event.preventDefault();

        const touch1 = touches[0] as Touch;
        const touch2 = touches[1] as Touch;

        const distance = Math.hypot(
          touch2.clientX - touch1.clientX,
          touch2.clientY - touch1.clientY
        );

        const rect = imageContainerRef.current?.getBoundingClientRect();
        if (rect) {
          touchStateRef.current = {
            touches: new Map([
              [touch1.identifier, { x: touch1.clientX, y: touch1.clientY }],
              [touch2.identifier, { x: touch2.clientX, y: touch2.clientY }],
            ]),
            initialDistance: distance,
            initialZoom: zoom.zoom,
            initialPan: { ...zoom.pan },
          };
        }
      }
    },
    [zoom.isZoomed, zoom.pan, zoom.zoom, swipeHandlers]
  );

  const handleTouchMove = useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      const touches = Array.from(event.touches);

      // Call swipe handler for visual feedback (handles progress internally)
      swipeHandlers.onTouchMove(event);

      // Any finger movement means this gesture is a drag/swipe, not a tap, so the
      // synthetic click that may follow must not toggle the immersive chrome.
      pointerMovedRef.current = true;

      if (touches.length === 1 && dragStateRef.current.isDragging) {
        // Single touch pan
        event.preventDefault();
        const touch = touches[0] as Touch;
        const deltaX = touch.clientX - dragStateRef.current.startX;
        const deltaY = touch.clientY - dragStateRef.current.startY;

        setPan(
          dragStateRef.current.startPanX + deltaX,
          dragStateRef.current.startPanY + deltaY
        );
      } else if (touches.length === 2) {
        // Two touch pinch zoom
        event.preventDefault();

        const touch1 = touches[0] as Touch;
        const touch2 = touches[1] as Touch;

        const distance = Math.hypot(
          touch2.clientX - touch1.clientX,
          touch2.clientY - touch1.clientY
        );

        if (touchStateRef.current.initialDistance > 0) {
          const scale = distance / touchStateRef.current.initialDistance;
          const newZoom = Math.max(
            100,
            Math.min(400, touchStateRef.current.initialZoom * scale)
          );

          const centerX = (touch1.clientX + touch2.clientX) / 2;
          const centerY = (touch1.clientY + touch2.clientY) / 2;

          const rect = imageContainerRef.current?.getBoundingClientRect();
          if (rect) {
            const relativeX = centerX - rect.left;
            const relativeY = centerY - rect.top;
            setZoom(newZoom, relativeX, relativeY);
          }
        }
      }
    },
    [setPan, setZoom, swipeHandlers]
  );

  const handleTouchEnd = useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      swipeHandlers.onTouchEnd(event);
      dragStateRef.current.isDragging = false;
      touchStateRef.current = {
        touches: new Map(),
        initialDistance: 0,
        initialZoom: 100,
        initialPan: { x: 0, y: 0 },
      };
      // Reset visual feedback
      setSwipeFeedback({ translateX: 0, translateY: 0, opacity: 1 });
    },
    [swipeHandlers]
  );

  const handleTouchCancel = useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      swipeHandlers.onTouchCancel(event);
      dragStateRef.current.isDragging = false;
      touchStateRef.current = {
        touches: new Map(),
        initialDistance: 0,
        initialZoom: 100,
        initialPan: { x: 0, y: 0 },
      };
      // Reset visual feedback
      setSwipeFeedback({ translateX: 0, translateY: 0, opacity: 1 });
    },
    [swipeHandlers]
  );

  // Calculate image transform style (includes zoom, pan, and swipe feedback)
  const imageTransform = useMemo(() => {
    const transforms: string[] = [];

    // Add swipe feedback transform (horizontal swipe)
    if (swipeFeedback.translateX !== 0) {
      transforms.push(`translateX(${swipeFeedback.translateX}px)`);
    }

    // Add zoom and pan transform
    if (zoom.isZoomed) {
      transforms.push(`scale(${zoom.zoom / 100})`);
      transforms.push(`translate(${zoom.pan.x}px, ${zoom.pan.y}px)`);
    }

    return transforms.length > 0 ? transforms.join(" ") : undefined;
  }, [zoom.zoom, zoom.pan, zoom.isZoomed, swipeFeedback.translateX]);

  // Handle thumbnail image load
  const handleThumbnailLoad = useCallback(() => {
    // Thumbnail loaded - progressive loading hook handles state
  }, []);

  // Handle full image load
  const handleFullImageLoad = useCallback(() => {
    if (typeof import.meta !== "undefined" && import.meta.env?.DEV) {
      console.log("[Lightbox] full image onLoad fired");
    }
    setDomFullImageLoaded(true);
  }, []);

  // Handle image error (fallback to error state)
  const handleImageError = useCallback(() => {
    if (typeof import.meta !== "undefined" && import.meta.env?.DEV) {
      console.log("[Lightbox] image onError fired");
    }
  }, []);

  // Handle backdrop click (close modal if clicking backdrop, not content)
  const handleBackdropClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget) {
        onClose();
      }
    },
    [onClose]
  );

  // Handle a click on the image area: toggle the immersive chrome (unless the click
  // ended a pan/swipe, or landed on a control such as the counter).
  const handleImageAreaClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if ((event.target as HTMLElement).closest("button")) {
        return;
      }
      if (pointerMovedRef.current) {
        pointerMovedRef.current = false;
        return;
      }
      setChromeHidden((hidden) => !hidden);
    },
    []
  );

  // Handle close button click
  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  // Handle close button keyboard events
  const handleCloseKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onClose();
      }
    },
    [onClose]
  );

  // Don't render if modal is closed or no image
  if (!isOpen || !image) {
    return null;
  }

  // Determine if metadata section exists for ARIA attributes
  const hasMetadata =
    image.title ||
    image.description ||
    (typeof image.summary === "string" && image.summary.trim()) ||
    (typeof image.ownerName === "string" && image.ownerName.trim()) ||
    dimensions ||
    formattedDate;

  return (
    <ErrorBoundary>
      <div
        className={
          className ? `lightbox-overlay ${className}` : "lightbox-overlay"
        }
        onClick={handleBackdropClick}
        role="dialog"
        aria-modal="true"
        aria-labelledby={parsedTitle ? "lightbox-title" : undefined}
        aria-describedby={hasMetadata ? "lightbox-metadata" : undefined}
        aria-label={!image.title ? altText : undefined}
        style={{
          opacity: swipeFeedback.opacity,
          transition:
            swipeFeedback.opacity !== 1 ? "opacity 0.2s ease-out" : undefined,
        }}
      >
        <div
          className={`lightbox-container${chromeHidden ? " lightbox-chrome-hidden" : ""}`}
          ref={modalRef}
        >
          {/* Close Button – first in DOM for focus order (Close → Breadcrumbs → Nav) */}
          <button
            ref={closeButtonRef}
            className="lightbox-close"
            onClick={handleClose}
            onKeyDown={handleCloseKeyDown}
            aria-label="Close image viewer"
            type="button"
          >
            <FontAwesomeIcon
              icon={faXmark}
              className="lightbox-close-icon"
              aria-hidden
            />
          </button>
          {/* Breadcrumb row – album location when viewing single image */}
          {breadcrumbPath && breadcrumbPath.length > 1 && (
            <div
              className="lightbox-breadcrumb-row"
              aria-label="Album location"
            >
              <Breadcrumbs
                path={breadcrumbPath}
                className="breadcrumbs-lightbox"
              />
            </div>
          )}

          {/* Navigation Buttons */}
          {canNavigate && onNext && onPrevious && (
            <>
              <button
                className="lightbox-nav lightbox-nav-previous"
                onClick={onPrevious}
                disabled={!navigation.hasPrevious}
                aria-label="Previous image"
                type="button"
              >
                <FontAwesomeIcon
                  icon={faChevronLeft}
                  className="lightbox-nav-icon"
                  aria-hidden
                />
              </button>
              <button
                className="lightbox-nav lightbox-nav-next"
                onClick={onNext}
                disabled={!navigation.hasNext}
                aria-label="Next image"
                type="button"
              >
                <FontAwesomeIcon
                  icon={faChevronRight}
                  className="lightbox-nav-icon"
                  aria-hidden
                />
              </button>
            </>
          )}

          {/* Zoom Controls */}
          <div className="lightbox-zoom-controls">
            <button
              className="lightbox-zoom-btn lightbox-zoom-in"
              onClick={() => zoom.zoomIn()}
              disabled={!zoom.canZoomIn}
              aria-label="Zoom in"
              type="button"
            >
              <FontAwesomeIcon
                icon={faPlus}
                className="lightbox-zoom-icon"
                aria-hidden
              />
            </button>
            <button
              className="lightbox-zoom-btn lightbox-zoom-out"
              onClick={() => zoom.zoomOut()}
              disabled={!zoom.canZoomOut}
              aria-label="Zoom out"
              type="button"
            >
              <FontAwesomeIcon
                icon={faMinus}
                className="lightbox-zoom-icon"
                aria-hidden
              />
            </button>
            {zoom.isZoomed && (
              <button
                className="lightbox-zoom-btn lightbox-zoom-reset"
                onClick={() => zoom.resetZoom()}
                aria-label="Reset zoom"
                type="button"
              >
                <FontAwesomeIcon
                  icon={faRotateRight}
                  className="lightbox-zoom-icon"
                  aria-hidden
                />
              </button>
            )}
          </div>

          {/* Image Container */}
          <div
            className="lightbox-image-container"
            ref={imageContainerRef}
            onClick={handleImageAreaClick}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchCancel}
            style={{
              cursor: zoom.isZoomed ? "grab" : "default",
            }}
          >
            {hasError ? (
              <div className="lightbox-error" role="img" aria-label={altText}>
                <FontAwesomeIcon
                  icon={faImage}
                  className="lightbox-error-icon"
                  aria-hidden
                />
                <span className="lightbox-error-text">Image unavailable</span>
              </div>
            ) : (
              <>
                {isLoading && (
                  <div className="lightbox-loading" aria-hidden="true">
                    <div className="lightbox-skeleton" />
                  </div>
                )}
                {/* Thumbnail image (blurred background) */}
                {progressiveImage.thumbnailUrl && (
                  <img
                    ref={thumbnailImgRef}
                    src={progressiveImage.thumbnailUrl}
                    alt=""
                    className={`lightbox-image lightbox-image-thumb${isFullLoaded ? "" : " lightbox-image-thumb-placeholder"}`}
                    style={thumbnailPlaceholderStyle}
                    onLoad={handleThumbnailLoad}
                    onError={handleImageError}
                    loading="eager"
                    decoding="async"
                    aria-hidden="true"
                    crossOrigin="anonymous"
                  />
                )}
                {/* Full image (visible as soon as rendered; onLoad used only for optional fade) */}
                {isFullLoaded && progressiveImage.fullImageUrl && (
                  <img
                    ref={fullImgRef}
                    src={progressiveImage.fullImageUrl}
                    alt={altText}
                    className={`lightbox-image lightbox-image-full ${domFullImageLoaded ? "lightbox-image-loaded" : ""}`}
                    onLoad={handleFullImageLoad}
                    onError={handleImageError}
                    loading="eager"
                    decoding="async"
                    style={{
                      ...upscaledStyle,
                      transform: imageTransform,
                      transformOrigin: "center center",
                    }}
                  />
                )}
              </>
            )}
            {/* Image Counter */}
            {imageCounter && (
              <div
                className="lightbox-counter"
                aria-label={`Image ${imageCounter}`}
              >
                {imageCounter}
              </div>
            )}
          </div>

          {/* Metadata Section */}
          {(image.title ||
            image.description ||
            (typeof image.summary === "string" && image.summary.trim()) ||
            (typeof image.ownerName === "string" && image.ownerName.trim()) ||
            (typeof image.photographer === "string" &&
              image.photographer.trim()) ||
            dimensions ||
            formattedDate) && (
            <div className="lightbox-metadata" id="lightbox-metadata">
              {(parsedTitle || dimensions || formattedDate) && (
                <div className="lightbox-title-row">
                  {parsedTitle && (
                    <h2 className="lightbox-title" id="lightbox-title">
                      {parsedTitle}
                    </h2>
                  )}
                  {(formattedDate || dimensions) && (
                    <span className="lightbox-details">
                      {formattedDate && (
                        <span className="lightbox-date">{formattedDate}</span>
                      )}
                      {dimensions && (
                        <span className="lightbox-dimensions">{dimensions}</span>
                      )}
                    </span>
                  )}
                </div>
              )}
              {image.description && (
                <p className="lightbox-description">
                  {decodeHtmlEntities(image.description)}
                </p>
              )}
              {typeof image.summary === "string" && image.summary.trim() && (
                <p className="lightbox-summary">
                  {decodeHtmlEntities(image.summary.trim())}
                </p>
              )}
              {((typeof image.ownerName === "string" &&
                image.ownerName.trim()) ||
                (typeof image.photographer === "string" &&
                  image.photographer.trim())) && (
                <div className="lightbox-credits">
                  {typeof image.ownerName === "string" &&
                    image.ownerName.trim() && (
                      <span className="lightbox-owner">
                        Owner: {decodeHtmlEntities(image.ownerName.trim())}
                      </span>
                    )}
                  {typeof image.photographer === "string" &&
                    image.photographer.trim() && (
                      <span className="lightbox-photographer">
                        Fotograf:{" "}
                        {decodeHtmlEntities(image.photographer.trim())}
                      </span>
                    )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
}
