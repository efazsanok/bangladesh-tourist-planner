import { Link } from 'react-router-dom'

export const route = { path: '/', access: 'public', nav: 'Home', navOrder: 0 }

const features = [
  ['Weather-smart', '7-day forecasts with clear ratings and storm or heat alerts for your dates.'],
  ['Budget-smart', 'Itemised estimates, expense tracking and warnings before you overspend.'],
  ['Flexible itinerary', 'Plan day by day and swap outdoor plans when the weather turns.'],
  ['Right season', 'Best-time guidance and recommendations that fit your budget.'],
]
const places = [['Cox’s Bazar', 'coxsbazar'], ['Sylhet', 'sylhet'], ['Bandarban', 'bandarban']]

export default function Home() {
  return (
    <div className="space-y-14">
      <section className="relative overflow-hidden rounded-3xl bg-brand">
        <img src="/images/hero.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-brand/95 via-brand/75 to-brand/30" />
        <div className="relative max-w-2xl px-6 py-16 sm:px-12 sm:py-24">
          <h1 className="text-3xl font-extrabold leading-tight text-white sm:text-5xl">Plan your Bangladesh trip with confidence</h1>
          <p className="mt-4 text-white/85 sm:text-lg">Live weather, honest budgets and day-by-day plans, from the Sundarbans to the hill districts.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/trips/new" className="btn-primary px-6">Plan a trip</Link>
            <Link to="/destinations" className="btn-secondary px-6">Explore destinations</Link>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold">Popular places</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {places.map(([name, file]) => (
            <Link key={file} to="/destinations" className="group relative h-56 overflow-hidden rounded-2xl">
              <img src={`/images/${file}.jpg`} alt={name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 p-4 pt-10 font-bold text-white">{name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(([title, text]) => (
          <div key={title} className="card border-t-4 border-t-accent">
            <h2 className="font-bold">{title}</h2>
            <p className="mt-2 text-sm">{text}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
