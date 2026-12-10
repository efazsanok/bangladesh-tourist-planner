import { Link, Outlet } from 'react-router-dom'
import Navbar from './Navbar'

const explore = [['/destinations', 'Destinations'], ['/weather', 'Weather'], ['/budget', 'Budget estimator'], ['/transport', 'Transport']]
const help = [['/emergency', 'Emergency helplines'], ['/login', 'Log in'], ['/register', 'Sign up']]

const Column = ({ title, links }) => (
    <div>
        <p className="font-bold text-sunlit-clay">{title}</p>
        <ul className="mt-3 space-y-2">
            {links.map(([to, label]) => <li key={to}><Link to={to} className="hover:text-white">{label}</Link></li>)}
        </ul>
    </div>
)

export default function Layout() {
    return (
        <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:py-10">
                <Outlet />
            </main>
            <footer className="border-t-4 border-sunlit-clay bg-brand text-sm text-cornsilk/70">
                <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="lg:col-span-2">
                        <p className="text-base font-bold text-cornsilk">BD<span className="text-sunlit-clay">.</span> Tourist Planner</p>
                        <p className="mt-2 max-w-sm">Plan trips across Bangladesh with live weather and realistic budgets, from the Sundarbans to the hill districts.</p>
                    </div>
                    <Column title="Explore" links={explore} />
                    <Column title="Help" links={help} />
                </div>
                <p className="border-t border-white/10 px-4 py-4 text-center text-xs">SE331 Capstone · Daffodil International University</p>
            </footer>
        </div>
    )
}
