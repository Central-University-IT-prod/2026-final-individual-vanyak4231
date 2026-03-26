// Общий компонент медали - совместим с существующими стилями
// Поддерживает оба набора CSS-классов (`medal-icon` и `sidebar-medal`) чтобы
// не менять CSS в местах использования.
export default function MedalIcon({ place = 1, className = "" }) {
    const base =
        `material-symbols-outlined medal-icon sidebar-medal ${className}`.trim()
    const placeClasses = `medal-icon--${place} sidebar-medal--${place}`

    return <span className={`${base} ${placeClasses}`}>workspace_premium</span>
}
