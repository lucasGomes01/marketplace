import { MoonIcon, SunIcon } from 'lucide-react'
import { saveTheme, useTheme } from './theme'

/** Botão do cabeçalho: nome fixo "Tema escuro", aria-pressed diz se o escuro está ligado. */
export function ThemeToggle() {
  const dark = useTheme() === 'dark'

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-pressed={dark}
      aria-label="Tema escuro"
      title={dark ? 'Voltar ao tema claro' : 'Usar o tema escuro'}
      onClick={() => saveTheme(dark ? 'light' : 'dark')}
    >
      {dark ? <SunIcon size={20} /> : <MoonIcon size={20} />}
    </button>
  )
}
