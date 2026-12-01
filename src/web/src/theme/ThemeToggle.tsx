import { MoonIcon, SunIcon } from 'lucide-react'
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
      {dark ? <SunIcon size={20} /> : <MoonIcon size={20} />}
    </button>
  )
}
