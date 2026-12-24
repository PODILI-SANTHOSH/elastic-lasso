import styles from './ChatHeader.module.css';

export function ChatHeader({ selectionMode, selectedCount, onCancel, avatarRef }) {
  return (
    <header className={styles.header}>
      {selectionMode ? (
        <div className={styles.selectionBar}>
          <div className={styles.countWrap}>
            <span key={selectedCount} className={styles.rollingCount}>
              {selectedCount}
            </span>
            <span>Selected</span>
          </div>
          <button
            type="button"
            className={styles.cancelBtn}
            onClick={onCancel}
          >
            Cancel
          </button>
        </div>
      ) : (
        <>
          <div className={styles.left}>
            <button type="button" className={styles.iconBtn} aria-label="Back">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <div className={styles.avatar} ref={avatarRef}>
              AB
            </div>
            <div className={styles.meta}>
              <span className={styles.name}>Alicia Brown</span>
              <span className={styles.status}>last seen just now</span>
            </div>
          </div>

          <div className={styles.right}>
            <button type="button" className={styles.iconBtn} aria-label="Video Call">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="23 7 16 12 23 17 23 7" />
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
              </svg>
            </button>
            <button type="button" className={styles.iconBtn} aria-label="Voice Call">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </button>
          </div>
        </>
      )}
    </header>
  );
}
