import { useTheme } from '../theme/theme'
import darkBackgroundLogo from './achado-escuro.svg'
import lightBackgroundLogo from './achado-claro.svg'
import { LOGO_HEIGHT, LOGO_WIDTH } from './logoSize'

interface Props {
  /**
   * Fundo em que o logo aparece. 'theme' acompanha o tema atual (claro → versão de fundo claro);
   * 'dark' é para superfícies escuras nos dois temas, como a faixa grafite do cabeçalho.
   */
  background?: 'theme' | 'dark'
  className?: string
}

/** Logo do Achado (T-031e), lido como "Achado" por leitor de tela. */
export function Logo({ background = 'theme', className }: Props) {
  const theme = useTheme()
  const dark = background === 'dark' || theme === 'dark'

  return (
    <img
      src={dark ? darkBackgroundLogo : lightBackgroundLogo}
      alt="Achado"
      width={LOGO_WIDTH}
      height={LOGO_HEIGHT}
      className={className}
    />
  )
}
