import { useEffect, useState } from 'react'
import { applyTheme, readStoredTheme, saveTheme, type Theme } from './theme'

/** Botão do cabeçalho: nome fixo "Tema escuro", aria-pressed diz se o escuro está ligado. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(readStoredTheme)

  // Garante o atributo mesmo se o script do <head> não rodou (testes, script bloqueado).
  useEffect(() => applyTheme(theme), [theme])

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    saveTheme(next)
    setTheme(next)
  }

  const dark = theme === 'dark'

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-pressed={dark}
      aria-label="Tema escuro"
      title={dark ? 'Voltar ao tema claro' : 'Usar o tema escuro'}
      onClick={toggle}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}

// SVG simples até a T-031c trocar para lucide (mesmo traço do Icon atual).
const svgProps = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
} as const

function SunIcon() {
  return (
    <svg {...svgProps}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg {...svgProps}>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  )
}
