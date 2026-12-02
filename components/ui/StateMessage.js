import styles from './ui.module.css';

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className={styles.card}>
      <div className={styles.state}>
        <div className={styles.spinner} aria-hidden="true" />
        <span>{label}</span>
      </div>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className={styles.card}>
      <div className={styles.state}>
        <h3>Something went wrong</h3>
        <span>{message}</span>
        {onRetry && (
          <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={onRetry}>
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', message, action }) {
  return (
    <div className={styles.card}>
      <div className={styles.state}>
        <h3>{title}</h3>
        {message && <span>{message}</span>}
        {action}
      </div>
    </div>
  );
}