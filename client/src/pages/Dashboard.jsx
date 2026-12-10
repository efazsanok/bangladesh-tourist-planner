import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { PageHeader } from '../components/ui'
import { loadWidgets } from '../lib/widgets'
export const route = { path: '/dashboard', access: 'auth', nav: 'Dashboard', navOrder: 5 }
const widgets = loadWidgets(import.meta.glob('../components/dashboard-widgets/*.jsx', { eager: true }))
const quickLinks = [
    { to: '/trips/new', label: 'Plan a new trip', text: 'Set dates, group size and budget.' },
    { to: '/my-trips', label: 'My trips', text: 'Upcoming, ongoing and past trips.' },
    { to: '/destinations', label: 'Browse destinations', text: 'Beaches, hills, heritage and forests.' },
    { to: '/budget', label: 'Estimate a budget', text: 'Itemised costs in Taka.' },
    { to: '/recommendations', label: 'Find a destination for my budget', text: 'Ranked by price and weather.' },
    { to: '/weather', label: 'Check the weather', text: 'Live conditions and 7-day forecast.' },
    { to: '/memories', label: 'My trip memories', text: 'Photos and notes from your trips.' },
]
export default function Dashboard() {
    const { user } = useAuth()
    return (
        <div>
            <PageHeader title={`Welcome, ${user.name.split(' ')[0]}!`} subtitle="Your trips, alerts and planning tools in one place.">
                <Link to="/trips/new" className="btn-primary">+ New trip</Link>
            </PageHeader>
            <div className="space-y-6">
                {widgets.map(({ Component }, i) => <Component key={i} />)}
                <section>
                    <h2 className="mb-3 text-lg font-bold">Quick actions</h2>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {quickLinks.map((q, i) => (
                            <Link key={q.to} to={q.to} className="card group flex items-center gap-4 transition hover:-translate-y-0.5 hover:border-accent hover:shadow-md">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-olive-leaf/15 text-sm font-extrabold text-olive-leaf transition group-hover:bg-copperwood group-hover:text-white" aria-hidden="true">{i + 1}</span>
                                <span>
                                    <span className="block font-semibold text-slate-900">{q.label}</span>
                                    <span className="block text-sm text-slate-500">{q.text}</span>
                                </span>
                            </Link>
                        ))}
                    </div>
                </section>
            </div>
        </div>
    )
}
