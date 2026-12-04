import { Search, X } from 'lucide-react'
import styles from './SearchInput.module.css'

export default function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  className
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}): JSX.Element {
  return (
    <div className={[styles.wrap, className].filter(Boolean).join(' ')}>
      <Search size={15} className={styles.icon} />
      <input
        className={styles.input}
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onChange('')
        }}
      />
      {value && (
        <button type="button" className={styles.clear} aria-label="Clear search" onClick={() => onChange('')}>
          <X size={13} />
        </button>
      )}
    </div>
  )
}
