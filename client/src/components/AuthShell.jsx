/* Two-column layout for Login / Register: photo panel + form */
export default function AuthShell({ title, subtitle, children, footer }) {
    return (
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-black-forest/10 ring-1 ring-olive-leaf/15 md:grid-cols-2">
            <div className="relative hidden min-h-[460px] md:block">
                <img src="/images/hero.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-brand via-brand/60 to-olive-leaf/30" />
                <div className="relative flex h-full flex-col justify-end p-8 text-cornsilk">
                    <span className="mb-4 h-1 w-12 rounded bg-sunlit-clay" />
                    <p className="text-2xl font-extrabold leading-snug">Weather-smart, budget-smart trips across Bangladesh.</p>
                    <ul className="mt-4 space-y-1 text-sm text-cornsilk/85">
                        <li>• 7-day forecasts for every destination</li>
                        <li>• Itemised budgets in Taka</li>
                        <li>• Day-by-day itinerary builder</li>
                    </ul>
                </div>
            </div>
            <div className="p-6 sm:p-10">
                <h1 className="text-2xl font-bold">{title}</h1>
                {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
                {children}
                {footer && <p className="mt-5 text-center text-sm text-slate-600">{footer}</p>}
            </div>
        </div>
    )
}
