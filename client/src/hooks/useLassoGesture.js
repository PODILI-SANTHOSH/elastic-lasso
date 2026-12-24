import { useCallback, useEffect, useRef, useState } from 'react';
import { createSpring, stepSpring } from '../physics/spring';
import { playTick } from '../utils/sound';

const LONG_PRESS_MS = 350;
const MOVE_CANCEL_PX = 10;
const RAIL_X = 22;
const SNAP_THRESHOLD_PX = 34;

export function useLassoGesture({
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
}) {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [autoPlaying, setAutoPlaying] = useState(false);

  const selectionModeRef = useRef(false);
  const selectedIdsRef = useRef(new Set());
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  // Gesture state kept in refs for 60fps zero-re-render animation
  const gestureRef = useRef({
    pressing: false,
    dragging: false,
    retracting: false,
    pointerId: null,
    pressTimer: null,
    startX: 0,
    startY: 0,
    pointerX: 0,
    pointerY: 0,
    originX: RAIL_X,
    originY: 0,
    anchorIndex: -1,
    lastHoverIndex: -1,
    activeBubbleId: null,
    baseSelection: new Set(),
    cursorVisible: false,
    cursorPressed: false,
    cursorX: 0,
    cursorY: 0,
    autoTiltTargetX: 0,
    autoTiltTargetY: 0
  });

  // Springs updated every frame in one rAF loop
  const springsRef = useRef({
    tipX: createSpring(RAIL_X, 400, 28),
    tipY: createSpring(0, 400, 28),
    ctrlX: createSpring(RAIL_X, 240, 22),
    ctrlY: createSpring(0, 240, 22),
    orbScale: createSpring(0, 450, 26),
    cursorScale: createSpring(1, 500, 28),
    tiltX: createSpring(0, 120, 18),
    tiltY: createSpring(0, 120, 18),
    actionPulse: createSpring(1, 420, 20),
    rowBounces: new Map(), // id -> spring
    bubbleScales: new Map() // id -> { spring, target }
  });

  // Particle effects on canvas
  const particlesRef = useRef({
    ripples: [],
    sparks: []
  });

  const syncSelected = useCallback((nextSet) => {
    selectedIdsRef.current = nextSet;
    setSelectedIds(new Set(nextSet));
    if (orbCountRef.current) {
      orbCountRef.current.textContent = String(nextSet.size);
    }
  }, [orbCountRef]);

  const spawnEffects = useCallback((x, y, isSelect) => {
    const p = particlesRef.current;
    p.ripples.push({
      x,
      y,
      radius: 4,
      maxRadius: isSelect ? 36 : 24,
      alpha: isSelect ? 0.7 : 0.45,
      color: isSelect ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 180, 180, 0.85)'
    });

    const count = isSelect ? 10 : 5;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = (isSelect ? 65 : 40) + Math.random() * 85;
      p.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.32 + Math.random() * 0.16,
        size: 1.8 + Math.random() * 2.2,
        color: isSelect
          ? i % 2 === 0
            ? '#FFFFFF'
            : '#A7F3D0'
          : '#FCA5A5'
      });
    }
  }, []);

  const triggerRowBounce = useCallback((id, impulse = 8) => {
    const map = springsRef.current.rowBounces;
    let sp = map.get(id);
    if (!sp) {
      sp = createSpring(0, 480, 22);
      map.set(id, sp);
    }
    sp.value = impulse;
    sp.velocity = impulse * 12;
  }, []);

  const setBubbleScaleTarget = useCallback((id, initial, target) => {
    const map = springsRef.current.bubbleScales;
    let entry = map.get(id);
    if (!entry) {
      entry = { spring: createSpring(initial, 520, 26), target };
      map.set(id, entry);
    } else {
      if (initial !== null) entry.spring.value = initial;
      entry.target = target;
    }
  }, []);

  const getViewportCoords = useCallback((clientX, clientY) => {
    const vp = viewportRef.current;
    if (!vp) return { x: 0, y: 0 };
    const rect = vp.getBoundingClientRect();
    const scaleX = rect.width / vp.offsetWidth || 1;
    const scaleY = rect.height / vp.offsetHeight || 1;
    return {
      x: (clientX - rect.left) / scaleX,
      y: (clientY - rect.top) / scaleY
    };
  }, [viewportRef]);

  const getRowMidpointY = useCallback((msgId) => {
    const vp = viewportRef.current;
    const row = rowRefs.current.get(msgId);
    if (!vp || !row) return 0;
    const listOffset = row.offsetParent && row.offsetParent !== vp ? row.offsetParent.offsetTop : 0;
    return row.offsetTop + listOffset + row.offsetHeight / 2 - vp.scrollTop;
  }, [viewportRef, rowRefs]);

  const findIndexAtY = useCallback((localY) => {
    const list = messagesRef.current;
    if (!list.length) return -1;

    let closestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < list.length; i++) {
      const midY = getRowMidpointY(list[i].id);
      const dist = Math.abs(localY - midY);
      if (dist < bestDist) {
        bestDist = dist;
        closestIdx = i;
      }
    }
    return closestIdx;
  }, [getRowMidpointY]);

  const activateSelectionAt = useCallback((msgId, localX, localY) => {
    const list = messagesRef.current;
    const idx = list.findIndex((m) => m.id === msgId);
    if (idx === -1) return;

    const g = gestureRef.current;
    const sp = springsRef.current;

    selectionModeRef.current = true;
    setSelectionMode(true);

    g.dragging = true;
    g.retracting = false;
    g.anchorIndex = idx;
    g.lastHoverIndex = idx;

    const midY = getRowMidpointY(msgId);
    g.originX = RAIL_X;
    g.originY = midY;
    g.pointerX = localX;
    g.pointerY = localY;

    sp.tipX.value = RAIL_X;
    sp.tipY.value = midY;
    sp.ctrlX.value = RAIL_X;
    sp.ctrlY.value = midY;
    sp.orbScale.value = 0.2;

    const base = new Set(selectedIdsRef.current);
    g.baseSelection = new Set(base);
    base.add(msgId);
    syncSelected(base);

    setBubbleScaleTarget(msgId, 0.97, 1);
    triggerRowBounce(msgId, 8);
    spawnEffects(RAIL_X, midY, true);
    playTick(true);
  }, [getRowMidpointY, setBubbleScaleTarget, spawnEffects, syncSelected, triggerRowBounce]);

  const updateSweepToY = useCallback((localY) => {
    const g = gestureRef.current;
    const list = messagesRef.current;
    if (!g.dragging || g.anchorIndex < 0 || !list.length) return;

    const hoverIdx = findIndexAtY(localY);
    if (hoverIdx === -1 || hoverIdx === g.lastHoverIndex) return;

    const prevHover = g.lastHoverIndex;
    g.lastHoverIndex = hoverIdx;

    const minRange = Math.min(g.anchorIndex, hoverIdx);
    const maxRange = Math.max(g.anchorIndex, hoverIdx);
    const prevMin = Math.min(g.anchorIndex, prevHover);
    const prevMax = Math.max(g.anchorIndex, prevHover);

    const next = new Set(g.baseSelection);
    for (let i = minRange; i <= maxRange; i++) {
      next.add(list[i].id);
    }

    // Trigger bounce, ripple, sparks & tick for newly crossed items
    for (let i = 0; i < list.length; i++) {
      const id = list[i].id;
      const inNow = i >= minRange && i <= maxRange;
      const inPrev = i >= prevMin && i <= prevMax;
      if (inNow && !inPrev) {
        const midY = getRowMidpointY(id);
        triggerRowBounce(id, 8);
        spawnEffects(RAIL_X, midY, true);
        playTick(true);
      } else if (!inNow && inPrev && !g.baseSelection.has(id)) {
        const midY = getRowMidpointY(id);
        triggerRowBounce(id, -5);
        spawnEffects(RAIL_X, midY, false);
        playTick(false);
      }
    }

    syncSelected(next);
  }, [findIndexAtY, getRowMidpointY, spawnEffects, syncSelected, triggerRowBounce]);

  const beginPress = useCallback((msgId, clientX, clientY, pointerId = null, isSimulated = false) => {
    const g = gestureRef.current;
    if (g.pressTimer) {
      clearTimeout(g.pressTimer);
      g.pressTimer = null;
    }

    const { x, y } = isSimulated
      ? { x: clientX, y: clientY }
      : getViewportCoords(clientX, clientY);

    g.pressing = true;
    g.pointerId = pointerId;
    g.startX = x;
    g.startY = y;
    g.pointerX = x;
    g.pointerY = y;
    g.activeBubbleId = msgId;
    g.cursorVisible = true;
    g.cursorPressed = true;
    g.cursorX = x;
    g.cursorY = y;

    setBubbleScaleTarget(msgId, 1, 0.97);

    if (selectionModeRef.current) {
      // Immediate drag-lasso in selection mode if user drags
      const idx = messagesRef.current.findIndex((m) => m.id === msgId);
      if (idx !== -1) {
        g.pressTimer = setTimeout(() => {
          activateSelectionAt(msgId, g.pointerX, g.pointerY);
        }, 120);
      }
      return;
    }

    g.pressTimer = setTimeout(() => {
      g.pressTimer = null;
      if (g.pressing) {
        activateSelectionAt(msgId, g.pointerX, g.pointerY);
      }
    }, LONG_PRESS_MS);
  }, [activateSelectionAt, getViewportCoords, setBubbleScaleTarget]);

  const movePointer = useCallback((clientX, clientY, isSimulated = false) => {
    const g = gestureRef.current;
    const { x, y } = isSimulated
      ? { x: clientX, y: clientY }
      : getViewportCoords(clientX, clientY);

    g.cursorX = x;
    g.cursorY = y;
    g.pointerX = x;
    g.pointerY = y;

    if (g.pressing && !g.dragging && g.pressTimer) {
      const dist = Math.hypot(x - g.startX, y - g.startY);
      if (dist > MOVE_CANCEL_PX) {
        clearTimeout(g.pressTimer);
        g.pressTimer = null;
        g.pressing = false;
        g.cursorPressed = false;
        if (g.activeBubbleId != null) {
          setBubbleScaleTarget(g.activeBubbleId, null, 1);
        }
      }
    }

    if (g.dragging) {
      updateSweepToY(y);
    }
  }, [getViewportCoords, setBubbleScaleTarget, updateSweepToY]);

  const endPointer = useCallback(() => {
    const g = gestureRef.current;
    if (g.pressTimer) {
      clearTimeout(g.pressTimer);
      g.pressTimer = null;
    }

    if (g.activeBubbleId != null) {
      setBubbleScaleTarget(g.activeBubbleId, null, 1);
    }

    // If tapped in selection mode without dragging, toggle that message
    if (g.pressing && !g.dragging && selectionModeRef.current && g.activeBubbleId != null) {
      const id = g.activeBubbleId;
      const next = new Set(selectedIdsRef.current);
      const willSelect = !next.has(id);
      if (willSelect) next.add(id);
      else next.delete(id);
      syncSelected(next);
      triggerRowBounce(id, willSelect ? 8 : -5);
      spawnEffects(RAIL_X, getRowMidpointY(id), willSelect);
      playTick(willSelect);
    }

    if (g.dragging) {
      g.dragging = false;
      g.retracting = true;
      // Pulse the action bar on release
      springsRef.current.actionPulse.value = 1.045;
      springsRef.current.actionPulse.velocity = 1.2;
    }

    g.pressing = false;
    g.pointerId = null;
    g.activeBubbleId = null;
    g.cursorPressed = false;
  }, [getRowMidpointY, setBubbleScaleTarget, spawnEffects, syncSelected, triggerRowBounce]);

  const cancelSelection = useCallback(() => {
    const g = gestureRef.current;
    if (g.pressTimer) {
      clearTimeout(g.pressTimer);
      g.pressTimer = null;
    }
    g.pressing = false;
    g.dragging = false;
    g.retracting = false;
    selectionModeRef.current = false;
    setSelectionMode(false);
    syncSelected(new Set());
  }, [syncSelected]);

  // Single unified 60fps requestAnimationFrame loop with delta time
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const g = gestureRef.current;
      const sp = springsRef.current;

      // 1. Elastic Bezier Lasso + Liquid Glass Orb
      if (g.dragging || g.retracting) {
        const targetX = g.dragging ? g.pointerX : g.originX;
        const targetY = g.dragging ? g.pointerY : g.originY;

        const tx = stepSpring(sp.tipX, targetX, dt);
        const ty = stepSpring(sp.tipY, targetY, dt);
        const cx = stepSpring(sp.ctrlX, (g.originX + tx) * 0.5, dt);
        const cy = stepSpring(sp.ctrlY, g.originY + (ty - g.originY) * 0.38, dt);
        const orbS = stepSpring(sp.orbScale, g.dragging ? 1 : 0, dt);

        const dx = tx - g.originX;
        const dy = ty - g.originY;
        const dist = Math.hypot(dx, dy);

        // Snap straight when near the selection rail
        const isSnapped = Math.abs(dx) < SNAP_THRESHOLD_PX;
        const cp1x = isSnapped ? g.originX : g.originX + (cx - g.originX) * 0.45;
        const cp1y = isSnapped ? g.originY + dy * 0.35 : g.originY + (cy - g.originY) * 0.2;
        const cp2x = isSnapped ? tx : cx + (tx - cx) * 0.45;
        const cp2y = isSnapped ? g.originY + dy * 0.72 : ty - (ty - cy) * 0.25;

        const d = `M ${g.originX.toFixed(2)} ${g.originY.toFixed(2)} C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${tx.toFixed(2)} ${ty.toFixed(2)}`;

        if (lassoPathRef.current) {
          lassoPathRef.current.setAttribute('d', d);
          lassoPathRef.current.style.opacity = orbS > 0.02 ? '1' : '0';
        }
        if (lassoGlowRef.current) {
          lassoGlowRef.current.setAttribute('d', d);
          lassoGlowRef.current.style.opacity = orbS > 0.02 ? '0.45' : '0';
        }

        if (orbRef.current) {
          const angle = Math.atan2(dy, dx) * (180 / Math.PI);
          const stretch = g.dragging ? Math.min(1 + dist * 0.0014, 1.32) : 1;
          const squash = 1 / Math.sqrt(stretch);
          orbRef.current.style.opacity = orbS > 0.03 ? '1' : '0';
          orbRef.current.style.transform = `translate3d(${(tx - 21).toFixed(2)}px, ${(ty - 21).toFixed(2)}px, 0) scale(${orbS.toFixed(3)}) rotate(${angle.toFixed(1)}deg) scale(${stretch.toFixed(3)}, ${squash.toFixed(3)})`;
          if (orbCountRef.current) {
            orbCountRef.current.style.transform = `rotate(${(-angle).toFixed(1)}deg)`;
          }
        }

        if (g.retracting && dist < 0.8 && orbS < 0.02) {
          g.retracting = false;
          if (lassoPathRef.current) lassoPathRef.current.style.opacity = '0';
          if (lassoGlowRef.current) lassoGlowRef.current.style.opacity = '0';
          if (orbRef.current) orbRef.current.style.opacity = '0';
        }
      }

      // 2. Row horizontal 8px bounce springs
      sp.rowBounces.forEach((rowSpring, id) => {
        const val = stepSpring(rowSpring, 0, dt);
        const el = rowRefs.current.get(id);
        if (el) {
          el.style.transform = val !== 0 ? `translate3d(${val.toFixed(2)}px, 0, 0)` : '';
        }
      });

      // 3. Bubble press scale springs (0.97 -> 1)
      sp.bubbleScales.forEach((entry, id) => {
        const val = stepSpring(entry.spring, entry.target, dt);
        const el = bubbleRefs.current.get(id);
        if (el) {
          el.style.transform = Math.abs(val - 1) > 0.0005 ? `scale(${val.toFixed(4)})` : '';
        }
      });

      // 4. Action bar pulse on release
      if (actionBarRef.current) {
        const pulse = stepSpring(sp.actionPulse, 1, dt);
        actionBarRef.current.style.transform =
          Math.abs(pulse - 1) > 0.0005 ? `scale(${pulse.toFixed(4)})` : '';
      }

      // 5. Circular touch cursor
      if (cursorRef.current) {
        const cScale = stepSpring(sp.cursorScale, g.cursorPressed ? 0.82 : 1, dt);
        cursorRef.current.style.opacity = g.cursorVisible ? '1' : '0';
        cursorRef.current.style.transform = `translate3d(${(g.cursorX - 18).toFixed(2)}px, ${(g.cursorY - 18).toFixed(2)}px, 0) scale(${cScale.toFixed(3)})`;
      }

      // 6. Subtle 3D camera tilt during Auto-Play
      if (phoneTiltRef.current) {
        const rx = stepSpring(sp.tiltX, g.autoTiltTargetX, dt);
        const ry = stepSpring(sp.tiltY, g.autoTiltTargetY, dt);
        phoneTiltRef.current.style.transform =
          Math.abs(rx) > 0.01 || Math.abs(ry) > 0.01
            ? `perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`
            : 'perspective(1200px) rotateX(0deg) rotateY(0deg)';
      }

      // 7. Canvas ripples & sparks
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const p = particlesRef.current;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (let i = p.ripples.length - 1; i >= 0; i--) {
          const r = p.ripples[i];
          r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 11);
          r.alpha -= dt * 2.1;
          if (r.alpha <= 0) {
            p.ripples.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
          ctx.strokeStyle = r.color;
          ctx.globalAlpha = Math.max(0, r.alpha);
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        for (let i = p.sparks.length - 1; i >= 0; i--) {
          const s = p.sparks[i];
          s.life += dt;
          if (s.life >= s.maxLife) {
            p.sparks.splice(i, 1);
            continue;
          }
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vx *= 0.92;
          s.vy *= 0.92;
          const alpha = 1 - s.life / s.maxLife;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2);
          ctx.fillStyle = s.color;
          ctx.globalAlpha = alpha;
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    actionBarRef,
    bubbleRefs,
    canvasRef,
    cursorRef,
    lassoGlowRef,
    lassoPathRef,
    orbCountRef,
    orbRef,
    phoneTiltRef,
    rowRefs
  ]);

  return {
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
  };
}
