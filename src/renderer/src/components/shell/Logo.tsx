import { useId } from 'react'

/** Chatty mark: a purple speech bubble with two eyes. */
export default function Logo({ size = 34 }: { size?: number }): JSX.Element {
  const gradientId = useId()
  return (
    <svg width={size} height={(size * 36) / 40} viewBox="0 0 40 36" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a374ff" />
          <stop offset="1" stopColor="#6a3fc2" />
        </linearGradient>
      </defs>
      <path
        d="M9 1.5h22a7.5 7.5 0 0 1 7.5 7.5v13a7.5 7.5 0 0 1-7.5 7.5H21l-8.5 6v-6H9A7.5 7.5 0 0 1 1.5 22V9A7.5 7.5 0 0 1 9 1.5z"
        fill={`url(#${gradientId})`}
      />
      <circle cx="14.5" cy="15.5" r="2.7" fill="#fff" />
      <circle cx="25.5" cy="15.5" r="2.7" fill="#fff" />
    </svg>
  )
}
