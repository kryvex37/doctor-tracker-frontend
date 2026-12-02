import styles from './ui.module.css';

export default function FilterBar({ children, onReset }) {
  return (
    <div className={`filterBar ${styles.filterBar}`}>
      {children}
      {onReset && (
        <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={onReset}>
          Reset
        </button>
      )}
    </div>
  );
}