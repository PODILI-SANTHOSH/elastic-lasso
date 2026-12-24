import styles from './DemoControls.module.css';

export function DemoControls({ autoPlaying, onAutoPlay, onReset }) {
  return (
    <div className={styles.controls}>
      <button
        type="button"
        className={`${styles.btn} ${styles.primary}`}
        onClick={onAutoPlay}
        disabled={autoPlaying}
      >
        {autoPlaying ? 'Playing Demo…' : 'Auto-Play Demo'}
      </button>
      <button
        type="button"
        className={styles.btn}
        onClick={onReset}
      >
        Reset Demo
      </button>
    </div>
  );
}
