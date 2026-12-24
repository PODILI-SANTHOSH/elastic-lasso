import styles from './MessageList.module.css';

export function MessageList({
  messages,
  selectionMode,
  selectedIds,
  deletingIds,
  forwardingIds,
  viewportRef,
  rowRefs,
  bubbleRefs,
  isDragging,
  onBubblePointerDown,
  onViewportPointerMove,
  onViewportPointerUp,
  children
}) {
  return (
    <div
      ref={viewportRef}
      className={`${styles.wallpaper} ${isDragging ? styles.wallpaperDragging : ''}`}
      onPointerMove={onViewportPointerMove}
      onPointerUp={onViewportPointerUp}
      onPointerCancel={onViewportPointerUp}
    >
      <div className={styles.list}>
        {messages.map((msg) => {
          const isMe = msg.sender === 'me';
          const isSelected = selectedIds.has(msg.id);
          const isDeleting = deletingIds.has(msg.id);
          const isForwarding = forwardingIds.has(msg.id);

          return (
            <div
              key={msg.id}
              data-msg-id={msg.id}
              ref={(el) => {
                if (el) rowRefs.current.set(msg.id, el);
                else rowRefs.current.delete(msg.id);
              }}
              className={[
                styles.row,
                isSelected ? styles.rowSelected : '',
                isDeleting ? styles.rowDeleting : '',
                isForwarding ? styles.rowForwarding : ''
              ].join(' ')}
            >
              <div
                className={`${styles.checkboxRail} ${
                  selectionMode ? styles.checkboxRailVisible : ''
                }`}
              >
                <div
                  className={`${styles.checkbox} ${
                    isSelected ? styles.checkboxChecked : ''
                  }`}
                >
                  {isSelected && (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </div>
              </div>

              <div
                className={`${styles.bubbleWrap} ${
                  isMe ? styles.bubbleWrapMe : styles.bubbleWrapIncoming
                }`}
              >
                <div
                  ref={(el) => {
                    if (el) bubbleRefs.current.set(msg.id, el);
                    else bubbleRefs.current.delete(msg.id);
                  }}
                  className={`${styles.bubble} ${
                    isMe ? styles.bubbleMe : styles.bubbleIncoming
                  }`}
                  onPointerDown={(e) => onBubblePointerDown(msg.id, e)}
                >
                  <span className={styles.text}>{msg.text}</span>
                  <span className={styles.meta}>
                    <span>{msg.time}</span>
                    {isMe && msg.read && <span className={styles.checks}>✓✓</span>}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {children}
    </div>
  );
}
