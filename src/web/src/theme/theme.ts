/**
 * Tema claro/escuro. Fonte da verdade: o atributo data-theme na raiz do documento (o CSS do escuro vale sob
 * `:root[data-theme='dark']`). A escolha fica gravada no localStorage; sem escolha gravada, o tema é claro,
 * qualquer que seja o tema do sistema.
 *
 * O script síncrono no <head> do index.html repete a leitura (com a mesma chave) para pôr o atributo antes da
 * primeira pintura; este módulo é o que o React usa.
 */
export type Theme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'theme'

export function readStoredTheme(): Theme {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
}

export function saveTheme(theme: Theme) {
  applyTheme(theme)
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Sem localStorage (modo privado restrito): o tema vale só até recarregar.
  }
}
