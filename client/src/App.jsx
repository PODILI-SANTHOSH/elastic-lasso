import { useCallback, useEffect, useRef, useState } from 'react';
import { PhoneFrame } from './components/PhoneFrame';
import { ChatHeader } from './components/ChatHeader';
import { MessageList } from './components/MessageList';
import { LassoOverlay } from './components/LassoOverlay';
import { ComposerBar } from './components/ComposerBar';
import { DemoControls } from './components/DemoControls';
import { Toast } from './components/Toast';
import { useLassoGesture } from './hooks/useLassoGesture';
import { FALLBACK_MESSAGES } from './data/fallbackMessages';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function App() {
  const hideControls = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('clean');
  const [initialMessages, setInitialMessages] = useState(FALLBACK_MESSAGES);
  const [messages, setMessages] = useState(FALLBACK_MESSAGES);
  const [deletingIds, setDeletingIds] = useState(() => new Set());
  const [forwardingIds, setForwardingIds] = useState(() => new Set());
  const [toast, setToast] = useState('');

  const viewportRef = useRef(null);
  const rowRefs = useRef(new Map());
  const bubbleRefs = useRef(new Map());
  const lassoPathRef = useRef(null);
  const lassoGlowRef = useRef(null);
  const orbRef = useRef(null);
  const orbCountRef = useRef(null);
  const canvasRef = useRef(null);
  const cursorRef = useRef(null);
  const phoneTiltRef = useRef(null);
  const actionBarRef = useRef(null);
  const deleteBtnRef = useRef(null);
  const avatarRef = useRef(null);
  const toastTimerRef = useRef(null);
  const autoPlayRunIdRef = useRef(0);

  const showToast = useCallback((text) => {
    setToast(text);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 2200);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/messages')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Failed'))))
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setInitialMessages(data);
          setMessages(data);
        }
      })
      .catch(() => {
        // Fallback messages already loaded
      });
    return () => {
      active = false;
    };
  }, []);

  const {
    selectionMode,
    selectedIds,
    autoPlaying,
    setAutoPlaying,
    gestureRef,
    beginPress,
    movePointer,
    endPointer,
    cancelSelection,
    syncSelected
  } = useLassoGesture({
    messages,
    viewportRef,
    rowRefs,
    bubbleRefs,
    lassoPathRef,
    lassoGlowRef,
    orbRef,
    orbCountRef,
    canvasRef,
    cursorRef,
    phoneTiltRef,
    actionBarRef
  });

  const handleBubblePointerDown = useCallback(
    (msgId, e) => {
      if (autoPlaying) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
      beginPress(msgId, e.clientX, e.clientY, e.pointerId, false);
    },
    [autoPlaying, beginPress]
  );

  const handleViewportPointerMove = useCallback(
    (e) => {
      if (autoPlaying) return;
      const g = gestureRef.current;
      if (!g.pressing && !g.dragging) return;
      movePointer(e.clientX, e.clientY, false);
    },
    [autoPlaying, gestureRef, movePointer]
  );

  const handleViewportPointerUp = useCallback(() => {
    if (autoPlaying) return;
    endPointer();
    setTimeout(() => {
      if (!gestureRef.current.pressing && !gestureRef.current.dragging) {
        gestureRef.current.cursorVisible = false;
      }
    }, 180);
  }, [autoPlaying, endPointer, gestureRef]);

  const handleDelete = useCallback(() => {
    const ids = new Set(selectedIds);
    if (ids.size === 0) return;

    setDeletingIds(ids);
    setTimeout(() => {
      setMessages((prev) => prev.filter((m) => !ids.has(m.id)));
      setDeletingIds(new Set());
      cancelSelection();
      showToast(`Deleted ${ids.size} message${ids.size > 1 ? 's' : ''}`);
    }, 410);
  }, [cancelSelection, selectedIds, showToast]);

  const handleForward = useCallback(() => {
    const ids = new Set(selectedIds);
    if (ids.size === 0) return;

    setForwardingIds(ids);
    setTimeout(() => {
      setForwardingIds(new Set());
      cancelSelection();
      showToast(`Forwarded ${ids.size} message${ids.size > 1 ? 's' : ''}`);
    }, 480);
  }, [cancelSelection, selectedIds, showToast]);

  const handleCopy = useCallback(() => {
    const ids = new Set(selectedIds);
    if (ids.size === 0) return;

    const text = messages
      .filter((m) => ids.has(m.id))
      .map((m) => m.text)
      .join('\n');

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    cancelSelection();
    showToast(`Copied ${ids.size} message${ids.size > 1 ? 's' : ''}`);
  }, [cancelSelection, messages, selectedIds, showToast]);

  const animateSweep = useCallback(
    (fromX, fromY, toX, toY, durationMs, runId) =>
      new Promise((resolve) => {
        const start = performance.now();
        const step = (now) => {
          if (autoPlayRunIdRef.current !== runId) {
            resolve(false);
            return;
          }
          const t = Math.min(1, (now - start) / durationMs);
          const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const x = fromX + (toX - fromX) * eased;
          const y = fromY + (toY - fromY) * eased;
          movePointer(x, y, true);
          if (t < 1) {
            requestAnimationFrame(step);
          } else {
            resolve(true);
          }
        };
        requestAnimationFrame(step);
      }),
    [movePointer]
  );

  const handleReset = useCallback(() => {
    autoPlayRunIdRef.current += 1;
    setAutoPlaying(false);
    gestureRef.current.autoTiltTargetX = 0;
    gestureRef.current.autoTiltTargetY = 0;
    gestureRef.current.cursorVisible = false;
    gestureRef.current.cursorPressed = false;
    setDeletingIds(new Set());
    setForwardingIds(new Set());
    setMessages(initialMessages);
    syncSelected(new Set());
    cancelSelection();
    if (viewportRef.current) {
      viewportRef.current.scrollTop = 0;
    }
  }, [cancelSelection, gestureRef, initialMessages, setAutoPlaying, syncSelected]);

  const handleAutoPlay = useCallback(async () => {
    handleReset();
    await sleep(80);

    const runId = ++autoPlayRunIdRef.current;
    const isAlive = () => autoPlayRunIdRef.current === runId;

    setAutoPlaying(true);

    const list = initialMessages;
    if (list.length < 8) {
      setAutoPlaying(false);
      return;
    }

    const vp = viewportRef.current;
    const getMid = (idx) => {
      const row = rowRefs.current.get(list[idx].id);
      if (!row || !vp) return { x: 180, y: 260 };
      const listOffset = row.offsetParent && row.offsetParent !== vp ? row.offsetParent.offsetTop : 0;
      return {
        x: 135,
        y: row.offsetTop + listOffset + row.offsetHeight / 2 - vp.scrollTop
      };
    };

    const pStart = getMid(2); // 3rd message

    // Subtle 3D camera tilt
    gestureRef.current.autoTiltTargetX = 3.5;
    gestureRef.current.autoTiltTargetY = -4.5;

    // 1. Long-press 3rd message (350ms + slight buffer)
    beginPress(list[2].id, pStart.x, pStart.y, null, true);
    await sleep(430);
    if (!isAlive()) return;

    // Recompute target midpoints after checkbox rail slides in
    const pDown = getMid(7); // 8th message -> 6 selected (3..8)

    // 2. Sweep down to select 6 messages
    gestureRef.current.autoTiltTargetX = -2.5;
    gestureRef.current.autoTiltTargetY = 3.8;
    const ok1 = await animateSweep(pStart.x, pStart.y, pDown.x + 25, pDown.y, 920, runId);
    if (!ok1) return;
    await sleep(220);
    if (!isAlive()) return;

    // 3. Reverse 1 message up (to 7th message -> 5 selected)
    const pReverse = getMid(6);
    const ok2 = await animateSweep(pDown.x + 25, pDown.y, pReverse.x + 15, pReverse.y, 380, runId);
    if (!ok2) return;
    await sleep(200);
    if (!isAlive()) return;

    // 4. Release lasso -> snaps back & action bar pulses
    endPointer();
    gestureRef.current.autoTiltTargetX = 2.0;
    gestureRef.current.autoTiltTargetY = 1.5;
    await sleep(420);
    if (!isAlive()) return;

    // 5. Move cursor to Delete button and tap
    const deleteX = 305;
    const deleteY = 795;
    await animateSweep(pReverse.x + 15, pReverse.y, deleteX, deleteY, 420, runId);
    if (!isAlive()) return;

    gestureRef.current.cursorPressed = true;
    await sleep(130);
    if (!isAlive()) return;
    gestureRef.current.cursorPressed = false;

    deleteBtnRef.current?.click();
    await sleep(550);
    if (!isAlive()) return;

    gestureRef.current.autoTiltTargetX = 0;
    gestureRef.current.autoTiltTargetY = 0;
    gestureRef.current.cursorVisible = false;
    setAutoPlaying(false);
  }, [
    animateSweep,
    beginPress,
    endPointer,
    gestureRef,
    handleReset,
    initialMessages,
    setAutoPlaying
  ]);

  return (
    <>
      <PhoneFrame phoneTiltRef={phoneTiltRef}>
        <ChatHeader
          selectionMode={selectionMode}
          selectedCount={selectedIds.size}
          onCancel={cancelSelection}
          avatarRef={avatarRef}
        />

        <Toast message={toast} />

        <MessageList
          messages={messages}
          selectionMode={selectionMode}
          selectedIds={selectedIds}
          deletingIds={deletingIds}
          forwardingIds={forwardingIds}
          viewportRef={viewportRef}
          rowRefs={rowRefs}
          bubbleRefs={bubbleRefs}
          isDragging={gestureRef.current.dragging}
          onBubblePointerDown={handleBubblePointerDown}
          onViewportPointerMove={handleViewportPointerMove}
          onViewportPointerUp={handleViewportPointerUp}
        />

        <LassoOverlay
          lassoPathRef={lassoPathRef}
          lassoGlowRef={lassoGlowRef}
          orbRef={orbRef}
          orbCountRef={orbCountRef}
          canvasRef={canvasRef}
          cursorRef={cursorRef}
        />

        <ComposerBar
          selectionMode={selectionMode}
          selectedCount={selectedIds.size}
          actionBarRef={actionBarRef}
          deleteBtnRef={deleteBtnRef}
          onForward={handleForward}
          onCopy={handleCopy}
          onDelete={handleDelete}
        />
      </PhoneFrame>

      {!hideControls && (
        <DemoControls
          autoPlaying={autoPlaying}
          onAutoPlay={handleAutoPlay}
          onReset={handleReset}
        />
      )}
    </>
  );
}
