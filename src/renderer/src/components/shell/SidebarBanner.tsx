import { Sparkles } from 'lucide-react'
import styles from './SidebarBanner.module.css'

/** Decorative purple wave with the tagline, pinned to the bottom of the sidebar. */
export default function SidebarBanner(): JSX.Element {
  return (
    <div className={styles.banner} aria-hidden="true">
      <svg className={styles.wave} viewBox="0 0 224 90" preserveAspectRatio="none">
        <path
          d="M0 34C34 10 70 8 108 26s72 22 116 2V90H0z"
          fill="rgba(139,92,246,0.22)"
        />
        <path d="M0 48C40 26 80 28 118 44s66 14 106-4V90H0z" fill="rgba(106,63,194,0.55)" />
      </svg>
      <div className={styles.content}>
        <Sparkles size={22} className={styles.sparkle} />
        <span className={styles.text}>
          Your chats.
          <br />
          Your way.
        </span>
      </div>
    </div>
  )
}
