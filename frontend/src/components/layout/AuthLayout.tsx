import type { ReactNode } from "react"
import { ArrowUpRight, Bot, ChartNoAxesCombined, Sparkles } from "lucide-react"

interface AuthLayoutProps {
    children: ReactNode
    title: string
    subtitle: string
}

const AuthLayout = ({ children, title, subtitle }: AuthLayoutProps) => (
    <div className="auth-layout min-h-screen bg-slate-50 lg:grid lg:grid-cols-[1.05fr_0.95fr]">
        <aside className="auth-brand-panel relative hidden min-h-screen overflow-hidden px-10 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-16 xl:py-12">
            <div className="absolute -left-36 top-1/4 h-96 w-96 rounded-full bg-violet-400/20 blur-3xl" />
            <div className="absolute -bottom-36 right-0 h-112 w-112 rounded-full border border-white/10" />
            <div className="absolute -bottom-24 right-12 h-88 w-88 rounded-full border border-white/10" />

            <div className="relative z-10 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-violet-200 shadow-lg backdrop-blur">
                    <Sparkles size={22} />
                </span>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        Social<span className="text-violet-300">AI</span>
                    </h1>
                    <p className="text-xs text-indigo-100/75">A smarter creator workspace</p>
                </div>
            </div>

            <div className="relative z-10 max-w-xl py-12">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-violet-100 backdrop-blur">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                    YOUR IDEAS, READY TO GROW
                </div>
                <h2 className="text-4xl font-semibold leading-[1.12] tracking-tight xl:text-5xl">
                    Create with purpose.
                    <br />
                    Connect with people.
                </h2>
                <p className="mt-5 max-w-lg text-base leading-7 text-indigo-100/85 xl:text-lg">
                    Plan content, find your community, and make every post count with a little help from AI.
                </p>

                <div className="mt-9 grid max-w-lg grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                        <Sparkles size={19} className="mb-3 text-violet-200" />
                        <p className="text-sm font-semibold">Create faster</p>
                        <p className="mt-1 text-xs leading-5 text-indigo-100/75">Turn a rough idea into a polished post.</p>
                    </div>
                    <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                        <ChartNoAxesCombined size={19} className="mb-3 text-violet-200" />
                        <p className="text-sm font-semibold">Grow together</p>
                        <p className="mt-1 text-xs leading-5 text-indigo-100/75">Build real connections around your work.</p>
                    </div>
                </div>

                <div className="mt-6 flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/20 px-4 py-3 text-sm text-indigo-100/85 backdrop-blur">
                    <Bot size={19} className="shrink-0 text-violet-200" />
                    Your creative tools and community, in one place.
                    <ArrowUpRight size={16} className="ml-auto shrink-0" />
                </div>
            </div>

            <p className="relative z-10 text-xs text-indigo-100/60">
                © 2026 SocialAI · Made for creators
            </p>
        </aside>

        <main className="auth-panel flex min-h-screen items-center justify-center px-5 py-10 sm:px-10 lg:px-12">
            <div className="w-full max-w-md">
                <div className="mb-7 flex items-center gap-3 lg:hidden">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500 text-white">
                        <Sparkles size={20} />
                    </span>
                    <div>
                        <h1 className="text-xl font-bold tracking-tight text-slate-900">
                            Social<span className="text-violet-500">AI</span>
                        </h1>
                        <p className="text-xs text-slate-500">A smarter creator workspace</p>
                    </div>
                </div>

                <section className="auth-card">
                    <div className="mb-7">
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-violet-500">
                            Your creator workspace
                        </p>
                        <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                            {title}
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-slate-500">
                            {subtitle}
                        </p>
                    </div>

                    {children}
                </section>

                <p className="mt-5 text-center text-xs text-slate-400">
                    Secure access to your SocialAI workspace
                </p>
            </div>
        </main>
    </div>
)

export default AuthLayout
