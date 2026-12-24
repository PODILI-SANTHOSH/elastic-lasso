import styles from './LassoOverlay.module.css';

export function LassoOverlay({
  lassoPathRef,
  lassoGlowRef,
  orbRef,
  orbCountRef,
  canvasRef,
  cursorRef
}) {
  return (
    <div className={styles.overlay} aria-hidden="true">
      <canvas
        ref={canvasRef}
        width={371}
        height={830}
        className={styles.canvas}
      />

      <svg className={styles.svg} viewBox="0 0 371 830" preserveAspectRatio="none">
        <defs>
          <linearGradient id="lassoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        <path
          ref={lassoGlowRef}
          d=""
          fill="none"
          stroke="rgba(96, 165, 250, 0.55)"
          strokeWidth="10"
          strokeLinecap="round"
          style={{ opacity: 0, filter: 'blur(4px)' }}
        />
        <path
          ref={lassoPathRef}
          d=""
          fill="none"
          stroke="url(#lassoGrad)"
          strokeWidth="3.5"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />
      </svg>

      <div ref={orbRef} className={styles.orb}>
        <span ref={orbCountRef} className={styles.orbCount}>0</span>
      </div>

      <div ref={cursorRef} className={styles.cursor} />
    </div>
  );
}
