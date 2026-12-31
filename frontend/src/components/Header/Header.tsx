import { LogOut, Menu, Settings, UserRound } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Link } from "react-router"
import { AuthUser } from "../../utils/AuthContext"
import { useLocation } from "react-router"
import NotificationsBell from "./NotificationsBell"

const pageTitles: Record<string, string> = {
    "/": "Home feed",
    "/chat": "Messages",
    "/explore": "Explore",
    "/ai-studio": "AI Studio",
    "/profile": "Profile",
    "/settings": "Settings",
    "/notifications": "Notifications",
    "/moderation": "Moderation review",
}

const Header = () => {
    const { setSidebarOpen, user, logoutFun } = AuthUser()
    const location = useLocation()
    const pageTitle = pageTitles[location.pathname] || "SocialSphere"
    const [menuOpen, setMenuOpen] = useState(false)
    const menuRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!menuOpen) return

        const closeOnOutsideClick = (event: PointerEvent) => {
            if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
                setMenuOpen(false)
            }
        }
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") setMenuOpen(false)
        }

        document.addEventListener("pointerdown", closeOnOutsideClick)
        document.addEventListener("keydown", closeOnEscape)
        return () => {
            document.removeEventListener("pointerdown", closeOnOutsideClick)
            document.removeEventListener("keydown", closeOnEscape)
        }
    }, [menuOpen])

    return (
        <header className="h-20.5 bg-white border-b border-slate-100 px-6 lg:px-10 flex justify-between items-center">
            <div className="flex items-center gap-3">
                <button
                    onClick={() => setSidebarOpen(true)}
                    aria-label="Open menu"
                    className=" flex md:hidden rounded-lg text-slate-500 hover:bg-slate-50"
                >
                    <Menu size={22} />
                </button>

                <div>
                    <p className="text-[9px] font-bold tracking-[2px] text-slate-400 uppercase">
                        Your creative universe
                    </p>
                    <h1 className="text-xl font-bold mt-1">
                        <span className="text-violet-600">#</span> {pageTitle}
                    </h1>
                </div>
            </div>

            <div className="flex items-center gap-5">
                <NotificationsBell />
                <span className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    Live
                </span>
                <div className="relative" ref={menuRef}>
                    <button
                        type="button"
                        aria-label="Open account menu"
                        aria-haspopup="menu"
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen((open) => !open)}
                        className="h-10 w-10 overflow-hidden rounded-full bg-linear-to-br from-violet-400 to-indigo-600 text-white flex items-center justify-center font-semibold ring-2 ring-violet-400/20 transition hover:ring-violet-400/60"
                    >
                        {user?.avatar ? (
                            <img src={user.avatar} alt="" className="h-full w-full object-cover" />
                        ) : (
                            user?.name?.trim()?.[0]?.toUpperCase() || "U"
                        )}
                    </button>

                    {menuOpen && (
                        <div
                            role="menu"
                            aria-label="Account menu"
                            className="absolute right-0 top-full z-50 mt-3 w-64 rounded-2xl border border-slate-100 bg-white p-2 shadow-2xl"
                        >
                            <div className="border-b border-slate-100 px-3 py-3">
                                <p className="truncate text-sm font-semibold text-slate-900">{user?.name || "Your account"}</p>
                                <p className="truncate text-xs text-slate-500">{user?.email || ""}</p>
                            </div>
                            <Link
                                role="menuitem"
                                to="/profile"
                                onClick={() => setMenuOpen(false)}
                                className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50"
                            >
                                <UserRound size={17} />
                                Profile
                            </Link>
                            <Link
                                role="menuitem"
                                to="/settings"
                                onClick={() => setMenuOpen(false)}
                                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50"
                            >
                                <Settings size={17} />
                                Settings
                            </Link>
                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                    setMenuOpen(false)
                                    logoutFun()
                                }}
                                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-rose-400 transition hover:bg-rose-500/10"
                            >
                                <LogOut size={17} />
                                Log out
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    )
}

export default Header