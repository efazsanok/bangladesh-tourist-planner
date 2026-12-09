import { Link, Outlet } from 'react-router-dom'
import Navbar from './Navbar'

const links = [['/destinations', 'Destinations'], ['/weather', 'Weather'], ['/budget', 'Budget estimator'], ['/emergency', 'Emergency helplines']]

export default function Layout() {
    return (
        <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:py-10">
                <Outlet />
            </main>
            <footer className="bg-brand text-sm text-white/70">
                <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:grid-cols-2">
                    <div>
                        <p className="text-base font-bold text-white">BD Tourist Planner</p>
                        <p className="mt-2 max-w-sm">Plan trips across Bangladesh with live weather and realistic budgets.</p>
                    </div>
                    <ul className="grid grid-cols-2 gap-2 sm:justify-self-end">
                        {links.map(([to, label]) => <li key={to}><Link to={to} className="hover:text-white">{label}</Link></li>)}
                    </ul>
                </div>
                <p className="border-t border-white/10 px-4 py-4 text-center text-xs">SE331 Capstone · Daffodil International University</p>
            </footer>
        </div>
    )
}
