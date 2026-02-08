import { useState, useEffect } from 'react'
import { getItems, addToCart, getCarts, getOrders, checkout } from '../api'
import './Items.css'

function Items({ token, onLogout }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [addingId, setAddingId] = useState(null)
  const [cart, setCart] = useState(null)

  useEffect(() => {
    loadItems()
    loadCart()
  }, [])

  const loadItems = async () => {
    try {
      const data = await getItems(token)
      setItems(data)
    } catch (err) {
      window.alert(err.message || 'Failed to load items')
    } finally {
      setLoading(false)
    }
  }

  const loadCart = async () => {
    try {
      const carts = await getCarts(token)
      setCart(Array.isArray(carts) && carts.length > 0 ? carts[0] : null)
    } catch {
      setCart(null)
    }
  }

  const handleAddToCart = async (item) => {
    setAddingId(item.id)
    try {
      const updated = await addToCart(token, item.id)
      setCart(updated)
    } catch (err) {
      window.alert(err.message || 'Failed to add to cart')
    } finally {
      setAddingId(null)
    }
  }

  const handleShowCart = async () => {
    try {
      const carts = await getCarts(token)
      const userCart = Array.isArray(carts) && carts.length > 0 ? carts[0] : null
      if (!userCart || !userCart.cart_items || userCart.cart_items.length === 0) {
        window.alert('Your cart is empty')
        return
      }
      const lines = userCart.cart_items.map(
        (ci) => `Cart ID: ${userCart.id}, Item ID: ${ci.item_id}`
      )
      window.alert(lines.join('\n'))
    } catch (err) {
      window.alert(err.message || 'Failed to load cart')
    }
  }

  const handleShowOrders = async () => {
    try {
      const orders = await getOrders(token)
      if (!orders || orders.length === 0) {
        window.alert('No orders yet')
        return
      }
      const ids = orders.map((o) => `Order ID: ${o.id}`)
      window.alert(ids.join('\n'))
    } catch (err) {
      window.alert(err.message || 'Failed to load orders')
    }
  }

  const handleCheckout = async () => {
    try {
      const carts = await getCarts(token)
      const userCart = Array.isArray(carts) && carts.length > 0 ? carts[0] : null
      if (!userCart || !userCart.cart_items || userCart.cart_items.length === 0) {
        window.alert('Your cart is empty. Add some items first!')
        return
      }
      await checkout(token, userCart.id)
      setCart(null)
      loadCart()
      window.alert('Order successful')
    } catch (err) {
      window.alert(err.message || 'Checkout failed')
    }
  }

  if (loading) {
    return <div className="items-loading">Loading items...</div>
  }

  return (
    <div className="items-page">
      <header className="items-header">
        <h1>Shopping Portal</h1>
        <div className="header-actions">
          <button onClick={handleCheckout} className="btn-checkout">
            Checkout
          </button>
          <button onClick={handleShowCart} className="btn-cart">
            Cart
          </button>
          <button onClick={handleShowOrders} className="btn-orders">
            Order History
          </button>
          <button onClick={onLogout} className="btn-logout">
            Logout
          </button>
        </div>
      </header>

      <main className="items-grid">
        {items.map((item) => (
          <div key={item.id} className="item-card" onClick={() => handleAddToCart(item)}>
            <h3>{item.name}</h3>
            <p className="item-desc">{item.description}</p>
            <p className="item-price">${item.price?.toFixed(2)}</p>
            <button
              className="add-btn"
              disabled={addingId === item.id}
              onClick={(e) => {
                e.stopPropagation()
                handleAddToCart(item)
              }}
            >
              {addingId === item.id ? 'Adding...' : 'Add to Cart'}
            </button>
          </div>
        ))}
      </main>
    </div>
  )
}

export default Items
