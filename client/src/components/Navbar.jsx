import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { navItems } from '../routes'

const MAIN = ['/destinations', '/weather', '/budget', '/transport']

const visible = (item, user) => {
  if (item.access === 'public') return true
  if (item.access === 'guest') return !user
  if (item.access === 'admin') return user?.role === 'admin'
  return !!user
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const items = navItems.filter((i) => i.path !== '/' && visible(i, user))
  const main = items.filter((i) => MAIN.includes(i.path))
  const more = items.filter((i) => !MAIN.includes(i.path))

  useEffect(() => setOpen(false), [pathname])

  const linkClass = ({ isActive }) =>
    `block rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-white/15 text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'}`
  const link = (i, extra = '') => (
    <li key={i.path} className={extra}><NavLink to={i.path} end className={linkClass}>{i.nav}</NavLink></li>
  )

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-30 bg-brand text-white shadow-md">
      <nav className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3" aria-label="Main navigation">
        <Link to="/" className="mr-auto text-lg font-extrabold tracking-tight">
          BD<span className="text-sunlit-clay">.</span> Tourist Planner
        </Link>
        <ul className="hidden gap-1 lg:flex">{main.map((i) => link(i))}</ul>
        <button className="rounded-lg border border-white/25 px-3 py-2 text-sm font-medium hover:bg-white/10"
          onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? 'Close' : 'Menu'}
        </button>
        <div className="hidden items-center gap-3 sm:flex">
          {user ? (
            <Link to="/profile" className="text-sm font-medium">{user.name.split(' ')[0]}</Link>
          ) : (
            <>
              <Link to="/login" className="text-sm font-medium">Log in</Link>
              <Link to="/register" className="btn-primary">Sign up</Link>
            </>
          )}
        </div>
      </nav>

      {open && (
        <div className="max-h-[75vh] overflow-y-auto border-t border-white/10">
          <div className="mx-auto max-w-7xl px-4 py-4">
            <ul className="grid gap-1 sm:grid-cols-3 lg:grid-cols-4">
              {main.map((i) => link(i, 'lg:hidden'))}
              {more.map((i) => link(i))}
            </ul>
            <div className="mt-3 flex gap-3 border-t border-white/10 pt-3">
              {user ? (
                <>
                  <Link to="/profile" className="btn-secondary">My profile</Link>
                  <button className="btn-primary" onClick={handleLogout}>Log out</button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn-secondary">Log in</Link>
                  <Link to="/register" className="btn-primary">Sign up</Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
