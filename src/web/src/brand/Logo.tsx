import { useSyncExternalStore } from 'react'
import { readStoredTheme, type Theme } from '../theme/theme'
import logoClaro from './achado-claro.svg'
import logoEscuro from './achado-escuro.svg'

interface Props {
  /**
   * Fundo em que o logo aparece. 'tema' acompanha o tema atual (claro → versão de fundo claro);
   * 'escuro' é para superfícies escuras nos dois temas, como a faixa grafite do cabeçalho.
   */
  fundo?: 'tema' | 'escuro'
  className?: string
}

/** Logo do Achado (T-031e), lido como "Achado" por leitor de tela. */
export function Logo({ fundo = 'tema', className }: Props) {
  const theme = useDocumentTheme()
  const dark = fundo === 'escuro' || theme === 'dark'

  return <img src={dark ? logoEscuro : logoClaro} alt="Achado" width={181} height={48} className={className} />
}

/** Tema atual lido do data-theme da raiz (fonte da verdade, posta pelo script do <head> e pelo botão de tema). */
function useDocumentTheme(): Theme {
  return useSyncExternalStore(subscribeToTheme, currentTheme, () => 'light')
}

function currentTheme(): Theme {
  const theme = document.documentElement.dataset.theme
  if (theme === 'dark' || theme === 'light') return theme
  // Raiz ainda sem atributo (o botão de tema ainda não montou): vale a escolha gravada.
  return readStoredTheme()
}

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}
