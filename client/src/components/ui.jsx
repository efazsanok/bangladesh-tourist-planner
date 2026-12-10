import { Link } from 'react-router-dom'

export function Spinner({ label = 'Loading...' }) {
    return (
        <div className="flex items-center justify-center gap-3 py-10 text-slate-500" role="status">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-olive-leaf border-t-transparent" />
            <span className="text-sm">{label}</span>
        </div>
    )
}
export function ErrorBox({ children }) {
    if (!children) return null
    return <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{children}</div>
}
export function Notice({ tone = 'info', children }) {
    const tones = {
        info: 'border-sky-200 bg-sky-50 text-sky-800',
        warn: 'border-amber-200 bg-amber-50 text-amber-800',
        good: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        bad: 'border-red-200 bg-red-50 text-red-700',
    }
    return <div className={`rounded-lg border px-4 py-3 text-sm ${tones[tone]}`}>{children}</div>
}

/* Dark-green banner at the top of every page */
export function PageHeader({ title, subtitle, children }) {
    return (
        <div className="page-banner relative mb-8 overflow-hidden rounded-2xl px-6 py-7 shadow-md sm:px-8 sm:py-9">
            <span className="absolute inset-y-0 left-0 w-1.5 bg-sunlit-clay" aria-hidden="true" />
            <div className="relative flex flex-wrap items-end justify-between gap-4">
                <div className="max-w-3xl">
                    <h1 className="text-2xl font-extrabold text-cornsilk sm:text-3xl">{title}</h1>
                    {subtitle && <p className="mt-2 text-cornsilk/80">{subtitle}</p>}
                </div>
                {children}
            </div>
        </div>
    )
}

/* Friendly placeholder for lists with nothing in them yet */
export function EmptyState({ title, text, actionTo, actionLabel, children }) {
    return (
        <div className="rounded-2xl border-2 border-dashed border-olive-leaf/30 bg-white/60 px-6 py-12 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sunlit-clay/25 text-copperwood" aria-hidden="true">
                <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" />
                </svg>
            </span>
            <h2 className="mt-4 text-lg font-bold">{title}</h2>
            {text && <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">{text}</p>}
            {actionTo && <Link to={actionTo} className="btn-primary mt-5">{actionLabel}</Link>}
            {children}
        </div>
    )
}

export function Badge({ children, tone = 'slate' }) {
    const tones = {
        slate: 'bg-slate-100 text-slate-700',
        green: 'bg-emerald-100 text-emerald-800',
        amber: 'bg-amber-100 text-amber-800',
        red: 'bg-red-100 text-red-700',
        blue: 'bg-sky-100 text-sky-800',
    }
    return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>
}
export const ratingTone = (rating) => ({
    Good: 'green', Fair: 'amber', Caution: 'amber', Poor: 'red', Avoid: 'red',
}[rating] || 'slate')
