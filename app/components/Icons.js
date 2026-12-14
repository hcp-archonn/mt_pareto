import { html } from '../html.js';

function Svg({ className = 'icon-sm', children, ...rest }) {
  return html`
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      class=${className}
      ...${rest}
    >
      ${children}
    </svg>
  `;
}

export function Moon(props) {
  return html`<${Svg} ...${props}>
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </${Svg}>`;
}

export function Sun(props) {
  return html`<${Svg} ...${props}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2" />
    <path d="M12 20v2" />
    <path d="m4.93 4.93 1.41 1.41" />
    <path d="m17.66 17.66 1.41 1.41" />
    <path d="M2 12h2" />
    <path d="M20 12h2" />
    <path d="m6.34 17.66-1.41 1.41" />
    <path d="m19.07 4.93-1.41 1.41" />
  </${Svg}>`;
}

export function RotateCcw(props) {
  return html`<${Svg} ...${props}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </${Svg}>`;
}

export function ArrowDownRight(props) {
  return html`<${Svg} ...${props}>
    <path d="m7 7 10 10" />
    <path d="M17 7v10H7" />
  </${Svg}>`;
}

export function BookOpen(props) {
  return html`<${Svg} ...${props}>
    <path d="M12 7v14" />
    <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
  </${Svg}>`;
}

export function ChevronLeft(props) {
  return html`<${Svg} ...${props}><path d="m15 18-6-6 6-6" /></${Svg}>`;
}

export function ChevronRight(props) {
  return html`<${Svg} ...${props}><path d="m9 18 6-6-6-6" /></${Svg}>`;
}

export function ChevronDown(props) {
  return html`<${Svg} ...${props}><path d="m6 9 6 6 6-6" /></${Svg}>`;
}

export function ArrowDown(props) {
  return html`<${Svg} ...${props}>
    <path d="M12 5v14" />
    <path d="m19 12-7 7-7-7" />
  </${Svg}>`;
}

export function ArrowUp(props) {
  return html`<${Svg} ...${props}>
    <path d="m5 12 7-7 7 7" />
    <path d="M12 19V5" />
  </${Svg}>`;
}

export function SlidersHorizontal(props) {
  return html`<${Svg} ...${props}>
    <line x1="21" x2="14" y1="4" y2="4" />
    <line x1="10" x2="3" y1="4" y2="4" />
    <line x1="21" x2="12" y1="12" y2="12" />
    <line x1="8" x2="3" y1="12" y2="12" />
    <line x1="21" x2="16" y1="20" y2="20" />
    <line x1="12" x2="3" y1="20" y2="20" />
    <line x1="14" x2="14" y1="2" y2="6" />
    <line x1="8" x2="8" y1="10" y2="14" />
    <line x1="16" x2="16" y1="18" y2="22" />
  </${Svg}>`;
}

export function X(props) {
  return html`<${Svg} ...${props}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </${Svg}>`;
}

export function Columns3(props) {
  return html`<${Svg} ...${props}>
    <rect width="18" height="18" x="3" y="3" rx="2" />
    <path d="M9 3v18" />
    <path d="M15 3v18" />
  </${Svg}>`;
}

export function Check(props) {
  return html`<${Svg} ...${props}><path d="M20 6 9 17l-5-5" /></${Svg}>`;
}

export function AlertTriangle(props) {
  return html`<${Svg} ...${props}>
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </${Svg}>`;
}

export function CheckCircle2(props) {
  return html`<${Svg} ...${props}>
    <circle cx="12" cy="12" r="10" />
    <path d="m9 12 2 2 4-4" />
  </${Svg}>`;
}

export function RefreshCw(props) {
  return html`<${Svg} ...${props}>
    <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
    <path d="M8 16H3v5" />
  </${Svg}>`;
}

export function ArrowLeftRight(props) {
  return html`<${Svg} ...${props}>
    <path d="M8 3 4 7l4 4" />
    <path d="M4 7h16" />
    <path d="m16 21 4-4-4-4" />
    <path d="M20 17H4" />
  </${Svg}>`;
}

export function Search(props) {
  return html`<${Svg} ...${props}>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </${Svg}>`;
}
