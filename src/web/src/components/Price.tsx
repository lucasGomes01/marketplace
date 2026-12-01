import { formatPrice } from '../utils/money'

interface PriceProps {
  amount: number
  currency: string
}

/** Preço na tela: `.price` usa números de largura fixa, para os valores alinharem de um cartão para o outro. */
export function Price({ amount, currency }: PriceProps) {
  return <span className="price">{formatPrice(amount, currency)}</span>
}
