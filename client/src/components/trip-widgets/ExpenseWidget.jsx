import { useCallback, useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import api, { errMsg } from '../../api'
import { cap, fmtDate, fmtMoney, todayStr } from '../../lib/format'
import { ErrorBox, Notice, Spinner } from '../ui'

export const order = 40
const CATEGORIES = ['transport', 'accommodation', 'food', 'activities', 'other']

// Expense Tracker & Budget Monitoring 
export default function ExpenseWidget({ trip }) {
    const [data, setData] = useState(null)
    const [error, setError] = useState('')
    const [form, setForm] = useState({ category: 'food', amount: '', description: '', spent_on: todayStr() })
    const [editId, setEditId] = useState(null)
    const [busy, setBusy] = useState(false)

    const load = useCallback(() => {
        api.get(`/trips/${trip.id}/expenses`).then((r) => setData(r.data)).catch((e) => setError(errMsg(e)))
    }, [trip.id])
    useEffect(() => { load() }, [load, trip.total_budget])

    const change = (e) => setForm({ ...form, [e.target.name]: e.target.value })

    const submit = async (e) => {
        e.preventDefault()
        setError('')
        if (!(Number(form.amount) > 0)) return setError('Enter an amount greater than 0')
        setBusy(true)
        try {
            const payload = { ...form, amount: Number(form.amount) }
            const res = editId ? await api.put(`/trips/${trip.id}/expenses/${editId}`, payload) : await
                api.post(`/trips/${trip.id}/expenses`, payload)
            setData(res.data)
            setEditId(null)
            setForm({ ...form, amount: '', description: '' })
        } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
    }

    const edit = (x) => {
        setEditId(x.id); setForm({
            category: x.category, amount: x.amount, description:
                x.description || '', spent_on: x.spent_on
        })
    }

    const remove = async (x) => {
        if (!window.confirm('Delete this expense?')) return
        try { const res = await api.delete(`/trips/${trip.id}/expenses/${x.id}`); setData(res.data) } catch
        (err) { setError(errMsg(err)) }
    }

    if (!data) return error ? <ErrorBox>{error}</ErrorBox> : <Spinner />
    const { summary: s, expenses } = data
    const barColor = s.status === 'exceeded' ? 'bg-red-500' : s.status === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'
    const chart = CATEGORIES.map((c) => ({ name: cap(c), spent: s.byCategory[c] }))

    return (
        <section className="card space-y-5">
            <h2 className="text-lg font-semibold">Expenses &amp; budget</h2>
            {s.status === 'exceeded' && <Notice tone="bad">🚨 You are over budget by {fmtMoney(
                s.remaining)}.</Notice>}
            {s.status === 'warning' && <Notice tone="warn">⚠️ You have used {s.percentUsed}% of your budget -
                only {fmtMoney(s.remaining)} left.</Notice>}
            {s.status === 'no_budget' && <Notice>Set a total budget on the trip to monitor spending.</Notice>}

            <div>
                <div className="mb-1 flex justify-between text-sm"><span>Spent
                    {fmtMoney(s.total)}</span><span>Budget {fmtMoney(s.planned)}</span></div>
                <div className="h-4 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria
                    valuenow={Math.min(s.percentUsed, 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Budget used">
                    <div className={`h-full ${barColor}`} style={{ width: `${Math.min(s.percentUsed, 100)}%` }} />
                </div>
                <p className="mt-1 text-sm text-slate-600">{s.percentUsed}% used · remaining
                    {fmtMoney(Math.max(s.remaining, 0))}</p>
            </div>

            <div className="h-56" role="img" aria-label="Spending by category">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis
                    /><Tooltip formatter={(v) => fmtMoney(v)} /><Legend />
                        <Bar dataKey="spent" name="Spent (৳)" fill="#606c38" radius={[4, 4, 0, 0]} /></BarChart>
                </ResponsiveContainer>
            </div>

            <form onSubmit={submit} className="grid gap-3 sm:grid-cols-5" noValidate>
                <select name="category" aria-label="Category" className="input" value={form.category}
                    onChange={change}>{CATEGORIES.map((c) => <option key={c} value={c}>{cap(c)}</option>)}</select>
                <input name="amount" type="number" min="1" placeholder="Amount ৳" aria-label="Amount"
                    className="input" value={form.amount} onChange={change} />
                <input name="description" placeholder="Description" aria-label="Description" className="input"
                    value={form.description} onChange={change} />
                <input name="spent_on" type="date" aria-label="Date" className="input" value={form.spent_on}
                    onChange={change} />
                <div className="flex gap-2">
                    <button className="btn-primary flex-1" disabled={busy}>{editId ? 'Update' : 'Add'}</button>
                    {editId && <button type="button" className="btn-secondary" onClick={() => {
                        setEditId(null);
                        setForm({ ...form, amount: '', description: '' })
                    }}>×</button>}
                </div>
            </form>
            <ErrorBox>{error}</ErrorBox>

            {expenses.length === 0 ? <p className="text-sm text-slate-500">No expenses recorded yet.</p> : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="text-slate-500">
                            <tr>
                                <th className="py-1">Date</th>
                                <th>Category</th>
                                <th>Description</th>
                                <th className="text-right">Amount</th><th />
                            </tr>
                        </thead>
                        <tbody>
                            {expenses.map((x) => (
                                <tr key={x.id} className="border-t border-slate-100">
                                    <td className="py-2">{fmtDate(x.spent_on)}</td>
                                    <td>{cap(x.category)}</td>
                                    <td>{x.description}</td>
                                    <td className="text-right">{fmtMoney(x.amount)}</td>
                                    <td className="space-x-2 text-right">
                                        <button className="text-emerald-700 hover:underline"
                                            onClick={() => edit(x)}>Edit</button>
                                        <button className="text-red-600 hover:underline" onClick={() =>
                                            remove(x)}>Delete</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    )
}