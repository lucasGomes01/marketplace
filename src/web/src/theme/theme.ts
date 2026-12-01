import { useEffect, useSyncExternalStore } from 'react'

/**
 * Tema claro/escuro. Fonte da verdade: o atributo data-theme na raiz do documento (o CSS do escuro vale sob
 * `:root[data-theme='dark']`). A escolha fica gravada no localStorage; sem escolha gravada, o tema é claro,
 * qualquer que seja o tema do sistema.
 *
 * O script síncrono no <head> do index.html repete a leitura (com a mesma chave) para pôr o atributo antes da
 * primeira pintura; este módulo é o que o React usa: `useTheme` lê o atributo e `saveTheme` o troca.
 */
export type Theme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'theme'

function readStoredTheme(): Theme {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
}

/** Troca o tema na raiz (quem usa `useTheme` re-renderiza) e grava a escolha para a próxima visita. */
export function saveTheme(theme: Theme) {
  applyTheme(theme)
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Sem localStorage (modo privado restrito): o tema vale só até recarregar.
  }
}

function documentTheme(): Theme {
  const theme = document.documentElement.dataset.theme
  if (theme === 'dark' || theme === 'light') return theme
  // Raiz ainda sem atributo (o script do <head> não rodou: testes, script bloqueado): vale a escolha gravada.
  return readStoredTheme()
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}

/** Tema atual, lido do data-theme da raiz; re-renderiza quando ele muda. */
export function useTheme(): Theme {
  const theme = useSyncExternalStore(subscribe, documentTheme, () => 'light' as const)

  // Garante o atributo se o script do <head> não rodou; com ele, a raiz já tem o tema e nada muda.
  useEffect(() => {
    if (!document.documentElement.dataset.theme) applyTheme(theme)
  }, [theme])

  return theme
}
