export function InstagramIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function SpotifyIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 1.8A10.2 10.2 0 1 0 22.2 12 10.21 10.21 0 0 0 12 1.8Zm4.72 14.74a.8.8 0 0 1-1.1.26c-3-1.83-6.78-2.25-11.23-1.23a.8.8 0 0 1-.36-1.56c4.87-1.11 9.05-.64 12.43 1.43a.8.8 0 0 1 .26 1.06Zm1.26-2.8a1 1 0 0 1-1.37.33c-3.43-2.11-8.66-2.72-12.72-1.49a1 1 0 1 1-.58-1.91c4.64-1.41 10.4-.72 14.34 1.7a1 1 0 0 1 .33 1.37Zm.11-2.92C14 8.37 7.26 8.15 3.36 9.33a1.2 1.2 0 0 1-.7-2.3c4.48-1.36 11.93-1.1 16.65 1.7a1.2 1.2 0 0 1-1.22 2.09Z" />
    </svg>
  )
}

export function YoutubeIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M21.6 7.2a2.95 2.95 0 0 0-2.08-2.1C17.68 4.6 12 4.6 12 4.6s-5.68 0-7.52.5A2.95 2.95 0 0 0 2.4 7.2 31 31 0 0 0 1.9 12a31 31 0 0 0 .5 4.8 2.95 2.95 0 0 0 2.08 2.1c1.84.5 7.52.5 7.52.5s5.68 0 7.52-.5a2.95 2.95 0 0 0 2.08-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM10 15.1V8.9l5.3 3.1-5.3 3.1Z" />
    </svg>
  )
}