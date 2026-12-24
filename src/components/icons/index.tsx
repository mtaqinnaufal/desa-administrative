import type { ReactNode, SVGProps } from 'react'

export type IconName =
  | 'activity' | 'alert' | 'arrow-left' | 'arrow-right' | 'arrow-up-right' | 'badge-check' | 'calendar'
  | 'check' | 'check-circle' | 'chevron-down' | 'chevron-right' | 'circle' | 'clock' | 'close' | 'document'
  | 'download' | 'edit' | 'external-link' | 'file-check' | 'file-warning' | 'fingerprint' | 'history' | 'home'
  | 'image-plus' | 'inbox' | 'info' | 'landmark' | 'loader' | 'lock' | 'log-out' | 'map-pin' | 'menu' | 'package'
  | 'printer' | 'qr-code' | 'refresh' | 'search' | 'shield-alert' | 'shield-check' | 'timer' | 'trash' | 'users'
  | 'user' | 'warning' | 'heart-hands' | 'megaphone' | 'tent' | 'armchair' | 'cooking-pot' | 'dumbbell' | 'speaker'
  | 'phone' | 'mail' | 'clipboard-check' | 'hourglass' | 'layers' | 'percent' | 'door-open' | 'mail-check'
  | 'calendar-check' | 'window' | 'plus' | 'archive' | 'clipboard-list' | 'bell' | 'arrow-down'
  | 'image' | 'user-check' | 'send' | 'file-plus' | 'message-circle' | 'map' | 'ban' | 'circle-alert' | 'shield'

const paths: Record<IconName, ReactNode> = {
  activity: <path d="M3 12h4l3-8 4 16 3-8h4" />,
  alert: <><path d="M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3l-7.5-13a2 2 0 0 0-3.4-.1Z" /><path d="M12 9v4m0 3h.01" /></>,
  'arrow-left': <><path d="m14 5-7 7 7 7" /><path d="M7 12h13" /></>,
  'arrow-right': <><path d="M4 12h15" /><path d="m13 5 7 7-7 7" /></>,
  'arrow-up-right': <><path d="M7 17 17 7" /><path d="M8 7h9v9" /></>,
  'badge-check': <><path d="m12 3 2.2 1.4 2.6-.1 1.2 2.3 2.3 1.2-.1 2.6L21.5 13l-1.4 2.2.1 2.6-2.3 1.2-1.2 2.3-2.6-.1L12 22.5l-2.2-1.4-2.6.1L6 18.9l-2.3-1.2.1-2.6L2.5 13l1.4-2.2-.1-2.6 2.3-1.2 1.2-2.3 2.6.1L12 3Z" /><path d="m8.5 12.5 2.2 2.2 4.8-5" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  'check-circle': <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></>,
  'chevron-down': <path d="m6 9 6 6 6-6" />,
  'chevron-right': <path d="m9 6 6 6-6 6" />,
  circle: <circle cx="12" cy="12" r="8" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  document: <><path d="M6 3h8l5 5v13H6z" /><path d="M14 3v6h5M9 13h7M9 17h7" /></>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5" /><path d="M4 17v3h16v-3" /></>,
  edit: <><path d="m4 16-.8 4.8L8 20l11.5-11.5a2.1 2.1 0 0 0-3-3L5 17" /><path d="m14.5 6.5 3 3" /></>,
  'external-link': <><path d="M13 5h6v6M19 5l-9 9" /><path d="M18 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></>,
  'file-check': <><path d="M6 3h8l5 5v13H6z" /><path d="M14 3v6h5m-10 5 2 2 4-4" /></>,
  'file-warning': <><path d="M6 3h8l5 5v13H6z" /><path d="M14 3v6h5m-5 3v4m0 3h.01" /></>,
  fingerprint: <><path d="M12 11a2 2 0 0 0-2 2c0 3.5-.5 5.5-1.5 7M12 7a6 6 0 0 0-6 6c0 2.5-.4 4.5-1.2 6M12 3a10 10 0 0 0-10 10m10-2a2 2 0 0 1 2 2c0 4 .8 6.2 2 8m-4-14a6 6 0 0 1 6 6c0 2.7.5 5 1.5 7" /></>,
  history: <><path d="M4 11a8 8 0 1 1 2.2 6" /><path d="M4 5v6h6m2-4v5l3 2" /></>,
  home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9m-9 11v-6h4v6" /></>,
  'image-plus': <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9" r="1.5" /><path d="m21 15-5-5L5 20m13-8v6m-3-3h6" /></>,
  inbox: <><path d="M4 4h16l2 12v4H2v-4L4 4Z" /><path d="M2 15h6l1.5 2h5L16 15h6" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></>,
  landmark: <><path d="m3 9 9-6 9 6M4 10h16M5 20h14M7 10v10m5-10v10m5-10v10" /></>,
  loader: <><path d="M20 12a8 8 0 0 1-8 8" /><path d="M4 12a8 8 0 0 1 8-8" /></>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3" /></>,
  'log-out': <><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 4h7a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-7" /></>,
  'map-pin': <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  package: <><path d="m12 3 9 4.5v9L12 21l-9-4.5v-9L12 3Z" /><path d="m3 7.5 9 4.5 9-4.5M12 12v9m-4-16 9 4.5" /></>,
  printer: <><path d="M7 8V4h10v4M6 17H4V9h16v8h-2" /><path d="M7 14h10v6H7zM17 11h.01" /></>,
  'qr-code': <><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zm4 0h2v6h-2zm-4 4h2v2h-2z" /></>,
  refresh: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></>,
  'shield-alert': <><path d="M12 3 20 6v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3Z" /><path d="M12 8v4m0 3h.01" /></>,
  'shield-check': <><path d="M12 3 20 6v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3Z" /><path d="m8.5 12 2.3 2.3 4.7-4.8" /></>,
  timer: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 3h6m-3 0v2" /></>,
  trash: <><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" /></>,
  users: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1H3Zm13-9a3 3 0 1 0-1-5.8M18 14a5 5 0 0 1 3 5v1h-3" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  warning: <><path d="m12 3 9 17H3l9-17Z" /><path d="M12 9v5m0 3h.01" /></>,
  'heart-hands': <><path d="M12 8c-2-3-7-2-7 2 0 3 5 6 7 8 2-2 7-5 7-8 0-4-5-5-7-2Z" /><path d="M3 15c2-1 4 0 6 2l2 2h5l5-4c1-1 0-3-2-2l-4 2h-3" /></>,
  megaphone: <><path d="m4 11 14-5v12L4 13v-2Zm0 2 2 6h4l-2-5M18 9l3-2v10l-3-2" /></>,
  tent: <><path d="m3 20 9-17 9 17H3Z" /><path d="m9 20 3-7 3 7m-3-7v7" /></>,
  armchair: <><path d="M6 12V8a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4" /><path d="M5 11a2 2 0 0 0-2 2v4h18v-4a2 2 0 0 0-2-2M6 17v4m12-4v4" /></>,
  'cooking-pot': <><path d="M4 10h16l-1 10H5L4 10Zm-2 0h20M9 6h6M12 6v4m-5 5h.01m5 0h.01m5 0h.01" /></>,
  dumbbell: <path d="M3 9v6m4-9v12m10-12v12m4-9v6M7 12h10" />,
  speaker: <><rect x="5" y="3" width="14" height="18" rx="2" /><circle cx="12" cy="14" r="3" /><circle cx="12" cy="7" r="1" /></>,
  phone: <><path d="M7 3h10v18H7z" /><path d="M10 6h4m-3 12h2" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></>,
  'clipboard-check': <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1m-7 8 2.5 2.5L16 9" /></>,
  hourglass: <><path d="M6 3h12M6 21h12M7 3c0 5 5 5 5 9s-5 4-5 9m10-18c0 5-5 5-5 9s5 4 5 9" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5m-18 4 9 5 9-5" /></>,
  percent: <><circle cx="7" cy="7" r="2.5" /><circle cx="17" cy="17" r="2.5" /><path d="m19 5-14 14" /></>,
  'door-open': <><path d="M5 21V4a2 2 0 0 1 1.7-2L18 4v17M3 21h18m-8-9h.01" /></>,
  'mail-check': <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 8 6 4-3m1 7 2 2 4-5" /></>,
  'calendar-check': <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4m8-4v4M3 10h18m-13 5 2 2 4-4" /></>,
  window: <><rect x="3" y="4" width="18" height="16" rx="1" /><path d="M3 9h18M9 9v11" /></>,
  plus: <path d="M12 4v16m-8-8h16" />,
  archive: <><path d="M3 4h18v4H3zM5 8v12h14V8M10 12h4" /><path d="M8 4V2h8v2" /></>,
  'clipboard-list': <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1M9 10h6m-6 4h6m-6 4h3" /></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
  'arrow-down': <><path d="M12 4v15m-6-6 6 6 6-6" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9" r="1.5" /><path d="m21 15-5-5L5 20" /></>,
  'user-check': <><circle cx="9" cy="8" r="4" /><path d="M3 21a6 6 0 0 1 12 0m2-7 2 2 4-4" /></>,
  send: <><path d="m22 2-7 20-4-9-9-4 20-7Z" /><path d="M22 2 11 13" /></>,
  'file-plus': <><path d="M6 3h8l5 5v13H6z" /><path d="M14 3v6h5M9 14h7m-3.5-3.5v7" /></>,
  'message-circle': <><path d="M20 11a8 8 0 0 1-8 8 8.5 8.5 0 0 1-4-.9L3 20l1.7-4A8 8 0 1 1 20 11Z" /><path d="M8 11h.01M12 11h.01M16 11h.01" /></>,
  map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" /><path d="M9 3v15m6-12v15" /></>,
  ban: <><circle cx="12" cy="12" r="9" /><path d="m5.6 5.6 12.8 12.8" /></>,
  'circle-alert': <><circle cx="12" cy="12" r="9" /><path d="M12 8v5m0 3h.01" /></>,
  shield: <path d="M12 3 20 6v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3Z" />,
}

export function AppIcon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>{paths[name]}</svg>
}

