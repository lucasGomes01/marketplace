import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { cartErrorMessage, checkoutErrorMessage } from '../api/cart'
import { useCart } from '../cart/context'
import { Price } from '../components/Price'

export function CartPage() {
  const { cart, changeQuantity, remove, checkout } = useCart()
  const navigate = useNavigate()
  const [busyProductId, setBusyProductId] = useState<string | null>(null)
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!cart) {
    return (
      <p className="muted" role="status">
        Carregando carrinho…
      </p>
    )
  }

  async function run(productId: string, operation: () => Promise<void>) {
    setBusyProductId(productId)
    setError(null)
    try {
      await operation()
    } catch (err) {
      setError(cartErrorMessage(err))
    } finally {
      setBusyProductId(null)
    }
  }

  async function placeOrder() {
    setPlacing(true)
    setError(null)
    try {
      const orderId = await checkout()
      navigate(`/pedidos/${orderId}`, { state: { placed: true } })
    } catch (err) {
      setError(checkoutErrorMessage(err))
      setPlacing(false)
    }
  }

  if (cart.items.length === 0) {
    return (
      <section className="panel">
        <h1>Carrinho</h1>
        <div className="empty-state">
          <p>Seu carrinho está vazio.</p>
          <Link to="/" className="button button--primary">
            Ver produtos
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="cart">
      <h1>Carrinho</h1>

      {error ? (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="cart__layout">
        <ul className="cart__items">
          {cart.items.map((item) => {
            const busy = busyProductId === item.productId
            return (
              <li key={item.productId} className="cart-item" aria-label={item.productName}>
                <div className="cart-item__thumb" aria-hidden="true">
                  {item.productName.charAt(0).toUpperCase()}
                </div>
                <div className="cart-item__info">
                  <Link to={`/produtos/${item.productId}`} className="cart-item__name">
                    {item.productName}
                  </Link>
                  <span className="muted"><Price amount={item.unitPrice} currency={item.currency} /> cada</span>
                </div>
                <div className="quantity" aria-label={`Quantidade de ${item.productName}`}>
                  <button
                    type="button"
                    className="quantity__button"
                    aria-label={`Diminuir quantidade de ${item.productName}`}
                    disabled={busy || item.quantity <= 1}
                    onClick={() => run(item.productId, () => changeQuantity(item.productId, item.quantity - 1))}
                  >
                    −
                  </button>
                  <output className="quantity__value" aria-live="polite">
                    {item.quantity}
                  </output>
                  <button
                    type="button"
                    className="quantity__button"
                    aria-label={`Aumentar quantidade de ${item.productName}`}
                    disabled={busy}
                    onClick={() => run(item.productId, () => changeQuantity(item.productId, item.quantity + 1))}
                  >
                    +
                  </button>
                </div>
                <strong className="cart-item__subtotal"><Price amount={item.subtotal} currency={item.currency} /></strong>
                <button
                  type="button"
                  className="link-button"
                  disabled={busy}
                  onClick={() => run(item.productId, () => remove(item.productId))}
                >
                  Remover
                </button>
              </li>
            )
          })}
        </ul>

        <aside className="cart__summary panel" aria-label="Resumo do pedido">
          <p className="cart__count">{cart.totalQuantity === 1 ? '1 item' : `${cart.totalQuantity} itens`}</p>
          <p className="cart__total">
            Total <strong data-testid="cart-total"><Price amount={cart.total} currency={cart.currency} /></strong>
          </p>
          <button
            type="button"
            className="button button--primary button--block"
            disabled={placing || busyProductId !== null}
            onClick={placeOrder}
          >
            {placing ? 'Finalizando…' : 'Finalizar pedido'}
          </button>
          <Link to="/" className="cart__continue">
            Continuar comprando
          </Link>
        </aside>
      </div>
    </section>
  )
}
