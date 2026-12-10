import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export const route = { path: '/', access: 'public', nav: 'Home', navOrder: 0 }

const stats = [
  ['8', 'Divisions covered'],
  ['7-day', 'Live weather forecast'],
  ['৳ BDT', 'Itemised budgets'],
  ['Free', 'Open weather data'],
]
const places = [
  ['Cox’s Bazar', 'coxsbazar', 'World’s longest sea beach'],
  ['Sylhet', 'sylhet', 'Tea gardens and waterfalls'],
  ['Bandarban', 'bandarban', 'Clouds, hills and tribal culture'],
  ['Sundarbans', 'sundarbans', 'The largest mangrove forest'],
  ['Saint Martin’s', 'stmartin', 'Coral island in the Bay of Bengal'],
  ['Rangamati', 'rangamati', 'Lake town in the hill tracts'],
]
const features = [
  ['Weather-smart', '7-day forecasts with clear ratings and storm or heat alerts for your dates.'],
  ['Budget-smart', 'Itemised estimates, expense tracking and warnings before you overspend.'],
  ['Flexible itinerary', 'Plan day by day and swap outdoor plans when the weather turns.'],
  ['Right season', 'Best-time guidance and recommendations that fit your budget.'],
]
const steps = [
  ['1', 'Pick a destination', 'Browse beaches, hills, heritage sites and forests, and filter by season or budget.'],
  ['2', 'Check weather and cost', 'See the forecast and an itemised estimate in Taka before you commit.'],
  ['3', 'Build your plan', 'Create an itinerary, track expenses and keep your trip memories in one place.'],
]
const seasons = [
  ['Winter', 'Nov – Feb', 'Cool, dry and ideal for Sylhet, Sundarbans and heritage sites.', 'bg-olive-leaf text-cornsilk'],
  ['Summer', 'Mar – May', 'Hot and sunny. Head for the hills and the lakes of Rangamati.', 'bg-sunlit-clay text-black-forest'],
  ['Monsoon', 'Jun – Oct', 'Lush and green. Great for Sylhet waterfalls, but check storm alerts.', 'bg-copperwood text-cornsilk'],
]

export default function Home() {
  const { user } = useAuth()
  return (
    <div className="space-y-16">
      {/* Hero + stats strip */}
      <div>
        <section className="relative overflow-hidden rounded-3xl bg-brand">
          <img src="/images/hero.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-brand/95 via-brand/75 to-brand/30" />
          <div className="relative max-w-2xl px-6 py-16 sm:px-12 sm:py-24">
            <span className="inline-block rounded-full bg-sunlit-clay px-3 py-1 text-xs font-bold uppercase tracking-wide text-black-forest">Weather &amp; budget smart</span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight text-cornsilk sm:text-5xl">Plan your Bangladesh trip with confidence</h1>
            <p className="mt-4 text-cornsilk/85 sm:text-lg">Live weather, honest budgets and day-by-day plans, from the Sundarbans to the hill districts.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/trips/new" className="btn-primary px-6">Plan a trip</Link>
              <Link to="/destinations" className="btn-secondary px-6">Explore destinations</Link>
            </div>
          </div>
        </section>
        <div className="relative mx-4 -mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-olive-leaf/20 shadow-lg ring-1 ring-olive-leaf/20 sm:mx-10 lg:grid-cols-4">
          {stats.map(([big, small]) => (
            <div key={small} className="bg-white px-4 py-5 text-center">
              <p className="text-2xl font-extrabold text-copperwood">{big}</p>
              <p className="mt-1 text-xs font-medium text-slate-600 sm:text-sm">{small}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Popular places */}
      <section>
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">Popular places</h2>
            <p className="mt-1 text-slate-600">Start with a favourite, or browse them all.</p>
          </div>
          <Link to="/destinations" className="text-sm font-semibold text-copperwood hover:underline">View all →</Link>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {places.map(([name, file, tag]) => (
            <Link key={file} to="/destinations" className="group relative h-60 overflow-hidden rounded-2xl shadow-md">
              <img src={`/images/${file}.jpg`} alt={name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black-forest/90 to-transparent p-4 pt-14 text-cornsilk">
                <span className="block text-lg font-bold">{name}</span>
                <span className="block text-sm text-cornsilk/80">{tag}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Features */}
      <section>
        <h2 className="text-center text-2xl font-bold">Everything you need in one planner</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(([title, text]) => (
            <div key={title} className="card border-t-4 border-t-accent">
              <h3 className="font-bold">{title}</h3>
              <p className="mt-2 text-sm">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="rounded-3xl bg-olive-leaf/10 px-6 py-10 sm:px-10">
        <h2 className="text-center text-2xl font-bold">How it works</h2>
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {steps.map(([n, title, text]) => (
            <div key={n} className="text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-copperwood text-lg font-extrabold text-white shadow">{n}</span>
              <h3 className="mt-4 font-bold">{title}</h3>
              <p className="mx-auto mt-2 max-w-xs text-sm">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Seasons */}
      <section>
        <h2 className="text-2xl font-bold">When to go</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {seasons.map(([name, months, text, tone]) => (
            <div key={name} className={`rounded-2xl p-6 shadow-md ${tone}`}>
              <p className="text-sm font-semibold opacity-80">{months}</p>
              <h3 className="mt-1 text-xl font-extrabold !text-current">{name}</h3>
              <p className="mt-2 text-sm opacity-90">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Call to action */}
      <section className="page-banner relative overflow-hidden rounded-3xl px-6 py-12 text-center sm:px-12">
        <h2 className="text-2xl font-extrabold text-cornsilk sm:text-3xl">Ready for your next adventure?</h2>
        <p className="mx-auto mt-3 max-w-xl text-cornsilk/80">
          {user ? 'Jump back in and start planning your next trip.' : 'Create a free account to save trips, track expenses and keep your memories.'}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          {user
            ? <Link to="/trips/new" className="btn-primary px-6">Plan a trip</Link>
            : <Link to="/register" className="btn-primary px-6">Create free account</Link>}
          <Link to="/budget" className="btn-secondary px-6">Estimate a budget</Link>
        </div>
      </section>
    </div>
  )
}
