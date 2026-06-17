import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Loading from '../components/Loading'
import Modal from '../components/Modal'
import { useToast } from '../context/ToastContext'
import { customersApi, ordersApi, productsApi } from '../services/api'

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [customers, setCustomers] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [customerId, setCustomerId] = useState('')
  const [items, setItems] = useState([{ product_id: '', quantity: '' }])
  const [errors, setErrors] = useState({})
  const { showToast } = useToast()

  const fetchOrders = useCallback(() => {
    setLoading(true)
    ordersApi.list()
      .then((res) => setOrders(res.data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  useEffect(() => {
    fetchOrders()
    Promise.all([customersApi.list(), productsApi.list()])
      .then(([cRes, pRes]) => {
        setCustomers(cRes.data)
        setProducts(pRes.data)
      })
      .catch((err) => showToast(err.message, 'error'))
  }, [fetchOrders, showToast])

  const openCreate = () => {
    setCustomerId('')
    setItems([{ product_id: '', quantity: '' }])
    setErrors({})
    setModalOpen(true)
  }

  const validate = () => {
    const e = {}
    if (!customerId) e.customer = 'Select a customer'
    const validItems = items.filter((i) => i.product_id && i.quantity)
    if (validItems.length === 0) e.items = 'Add at least one product'
    items.forEach((item, idx) => {
      if (item.product_id && (!item.quantity || Number(item.quantity) <= 0)) {
        e[`qty_${idx}`] = 'Quantity must be greater than 0'
      }
    })
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    try {
      await ordersApi.create({
        customer_id: Number(customerId),
        items: items
          .filter((i) => i.product_id && i.quantity)
          .map((i) => ({ product_id: Number(i.product_id), quantity: Number(i.quantity) })),
      })
      showToast('Order created successfully')
      setModalOpen(false)
      fetchOrders()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this order? Stock will be restored.')) return
    try {
      await ordersApi.cancel(id)
      showToast('Order cancelled')
      fetchOrders()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const addItem = () => setItems([...items, { product_id: '', quantity: '' }])
  const removeItem = (idx) => setItems(items.filter((_, i) => i !== idx))
  const updateItem = (idx, field, value) => {
    const updated = [...items]
    updated[idx] = { ...updated[idx], [field]: value }
    setItems(updated)
  }

  if (loading) return <Loading />

  return (
    <div>
      <div className="page-header">
        <h1>Orders</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Create Order</button>
      </div>

      <div className="card">
        {orders.length === 0 ? (
          <div className="empty">No orders yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td><Link to={`/orders/${o.id}`}>#{o.id}</Link></td>
                    <td>{o.customer_name}</td>
                    <td>{o.item_count}</td>
                    <td>${Number(o.total_amount).toFixed(2)}</td>
                    <td>
                      <span className={`badge badge-${o.status}`}>{o.status}</span>
                    </td>
                    <td>{new Date(o.created_at).toLocaleDateString()}</td>
                    <td>
                      <Link to={`/orders/${o.id}`} className="btn btn-secondary btn-sm" style={{ marginRight: '0.5rem' }}>View</Link>
                      {o.status === 'active' && (
                        <button className="btn btn-danger btn-sm" onClick={() => handleCancel(o.id)}>Cancel</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <Modal title="Create Order" onClose={() => setModalOpen(false)}>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Customer</label>
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">Select customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.full_name} ({c.email})</option>
                ))}
              </select>
              {errors.customer && <div className="form-error">{errors.customer}</div>}
            </div>

            <label style={{ fontWeight: 500, fontSize: '0.875rem' }}>Order Items</label>
            {errors.items && <div className="form-error">{errors.items}</div>}
            {items.map((item, idx) => (
              <div key={idx} className="order-item-row">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <select value={item.product_id} onChange={(e) => updateItem(idx, 'product_id', e.target.value)}>
                    <option value="">Select product</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (stock: {p.quantity}) - ${Number(p.price).toFixed(2)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <input type="number" min="1" placeholder="Qty" value={item.quantity}
                    onChange={(e) => updateItem(idx, 'quantity', e.target.value)} />
                  {errors[`qty_${idx}`] && <div className="form-error">{errors[`qty_${idx}`]}</div>}
                </div>
                {items.length > 1 && (
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => removeItem(idx)}>✕</button>
                )}
              </div>
            ))}
            <button type="button" className="btn btn-secondary btn-sm" onClick={addItem} style={{ marginTop: '0.5rem' }}>
              + Add Item
            </button>

            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Create Order</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
