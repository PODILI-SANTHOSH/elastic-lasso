import styles from './PhoneFrame.module.css';

export function PhoneFrame({ phoneTiltRef, children }) {
  return (
    <div className={styles.stage}>
      <div className={styles.tiltWrapper} ref={phoneTiltRef}>
        <div className={styles.phone}>
          <div className={styles.screen}>
            <div className={styles.statusBar}>
              <span>09:41</span>
              <div className={styles.dynamicIsland}>
                <div className={styles.cameraLens} />
              </div>
              <div className={styles.statusIcons} aria-hidden="true">
                <svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor">
                  <rect x="0" y="7" width="2.5" height="4" rx="0.8" />
                  <rect x="4" y="5" width="2.5" height="6" rx="0.8" />
                  <rect x="8" y="2.5" width="2.5" height="8.5" rx="0.8" />
                  <rect x="12" y="0" width="2.5" height="11" rx="0.8" />
                </svg>
                <svg width="15" height="11" viewBox="0 0 15 11" fill="currentColor">
                  <path d="M7.5 8.8a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Zm-3-2.3a4.5 4.5 0 0 1 6 0l-1.1 1.1a3 3 0 0 0-3.8 0L4.5 6.5Zm-2.8-2.8a8.5 8.5 0 0 1 11.6 0l-1.1 1.1a7 7 0 0 0-9.4 0L1.7 3.7Z" />
                </svg>
                <svg width="24" height="12" viewBox="0 0 24 12" fill="none">
                  <rect x="0.75" y="0.75" width="20" height="10.5" rx="3" stroke="currentColor" strokeWidth="1.2" />
                  <rect x="2.2" y="2.2" width="17" height="7.6" rx="1.6" fill="currentColor" />
                  <path d="M22 4v4a1.5 1.5 0 0 0 0-4Z" fill="currentColor" />
                </svg>
              </div>
            </div>

            {children}

            <div className={styles.homeIndicator} />
          </div>
        </div>
      </div>
    </div>
  );
}
