import styles from './ui.module.css';

export default function Table({
  columns,
  data,
  rowKey,
  empty,
  selectable = false,
  selected = [],
  onToggle,
  onToggleAll,
  mobileRender,
}) {
  const selectedSet = new Set(selected);
  const allSelected = data.length > 0 && data.every((row) => selectedSet.has(rowKey(row)));

  return (
    <div className={styles.card}>
      <div className={`${styles.tableWrap} ${mobileRender ? styles.tableDesktop : ''}`}>
        <table className={styles.table}>
          <thead>
            <tr>
              {selectable && (
                <th className={styles.checkCell}>
                  <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={allSelected}
                    onChange={() => onToggleAll && onToggleAll(data, !allSelected)}
                    aria-label="Select all rows"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  style={{
                    width: col.width,
                    textAlign: col.align,
                    verticalAlign: col.align ? 'middle' : undefined,
                  }}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row) => {
              const id = rowKey(row);
              const isSel = selectedSet.has(id);
              return (
                <tr key={id} className={isSel ? styles.rowSelected : undefined}>
                  {selectable && (
                    <td className={styles.checkCell}>
                      <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={isSel}
                        onChange={() => onToggle && onToggle(id)}
                        aria-label={`Select row ${id}`}
                      />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      style={{
                        textAlign: col.align,
                        verticalAlign: col.align ? 'middle' : undefined,
                      }}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {mobileRender && (
        <div className={styles.mobileCards}>
          {data.map((row) => mobileRender(row, { selected: selectedSet.has(rowKey(row)), onToggle }))}
        </div>
      )}

      {data.length === 0 && empty}
    </div>
  );
}