import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Loading from '../components/Loading'
import { useToast } from '../context/ToastContext'
import { dashboardApi } from '../services/api'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const { showToast } = useToast()

  useEffect(() => {
    dashboardApi.get()
      .then((res) => setStats(res.data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  if (loading) return <Loading />

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="label">Total Products</div>
          <div className="value">{stats?.total_products ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="label">Total Customers</div>
          <div className="value">{stats?.total_customers ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="label">Total Orders</div>
          <div className="value">{stats?.total_orders ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="label">Low Stock Items</div>
          <div className="value" style={{ color: 'var(--warning)' }}>
            {stats?.low_stock_products?.length ?? 0}
          </div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Low Stock Products</h2>
        {stats?.low_stock_products?.length === 0 ? (
          <div className="empty">All products are well stocked.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>SKU</th>
                  <th>Quantity</th>
                  <th>Price</th>
                </tr>
              </thead>
              <tbody>
                {stats?.low_stock_products?.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{p.sku}</td>
                    <td><span className="badge badge-low">{p.quantity}</span></td>
                    <td>${Number(p.price).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div style={{ marginTop: '1rem' }}>
          <Link to="/products">Manage Products →</Link>
        </div>
      </div>
    </div>
  )
}
