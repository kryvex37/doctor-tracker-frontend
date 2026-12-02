import styles from './ui.module.css';

export default function BarChart({ data, labelKey, valueKey, emptyLabel = 'No data available' }) {
  const max = data.reduce((acc, item) => Math.max(acc, Number(item[valueKey]) || 0), 0);

  if (!data.length || max === 0) {
    return <div className={styles.card}><div className={styles.chartEmpty}>{emptyLabel}</div></div>;
  }

  return (
    <div className={styles.card}>
      <div className={styles.chart}>
        {data.map((item, i) => {
          const value = Number(item[valueKey]) || 0;
          const width = Math.round((value / max) * 100);
          return (
            <div className={styles.chartRow} key={`${item[labelKey]}-${i}`}>
              <span className={styles.chartLabel} title={String(item[labelKey])}>
                {item[labelKey]}
              </span>
              <div className={styles.chartTrack}>
                <div className={styles.chartBar} style={{ width: `${width}%` }} />
              </div>
              <span className={styles.chartValue}>{value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}