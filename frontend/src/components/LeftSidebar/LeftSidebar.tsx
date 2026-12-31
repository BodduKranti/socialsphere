import LogoutBtn from '../Fields/LogoutBtn';
import { Bell, Compass, Home, MessageCircle, Settings, ShieldAlert, Sparkles, UserRound, X, type LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router';
import { AuthUser } from '../../utils/AuthContext';

interface pageNav {
    icon: LucideIcon,
    href: string,
    label: string,
    badge: string
}

interface LeftSidebarProps {
    /** Controls the slide-in drawer on mobile/tablet. Ignored at `lg` and up. */
    isOpen: boolean;
    /** Called when the backdrop, a nav link, or the close button is clicked on mobile. */
    onClose: () => void;
}

const navigation: pageNav[] = [
    {
        icon: Home,
        href: "/",
        label: `Feed`,
        badge: ""
    },
    {
        icon: MessageCircle,
        href: "/chat",
        label: `Messages`,
        badge: ""
    },
    {
        icon: Compass,
        href: "/explore",
        label: "Explore",
        badge: ""
    },
    {
        icon: Bell,
        href: "/notifications",
        label: "Notifications",
        badge: ""
    },
    {
        label: "AI Studio",
        href: "/ai-studio",
        icon: Sparkles,
        badge: "NEW"
    },
    {
        icon: UserRound,
        label: "Profile",
        href: "/profile",
        badge: ''
    },
    {
        icon: Settings,
        label: "Settings",
        href: "/settings",
        badge: ''
    },
]

const LeftSidebar = ({ isOpen, onClose }: LeftSidebarProps) => {
    const { user } = AuthUser()
    const moderationAdmins = (import.meta.env.VITE_MODERATION_ADMIN_EMAILS || '')
        .split(',')
        .map((email: string) => email.trim().toLowerCase())
    const isModerator = moderationAdmins.includes(user?.email?.toLowerCase() || '')
    const navigationItems = isModerator
        ? [...navigation, { icon: ShieldAlert, href: '/moderation', label: 'Moderation', badge: 'REVIEW' }]
        : navigation
    return (
        <>
            {/* BACKDROP — mobile/tablet only, fades in behind the drawer */}
            <div
                onClick={onClose}
                aria-hidden="true"
                className={`fixed inset-0 z-40 bg-slate-900/40 transition-opacity duration-300 lg:hidden
                ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
            />

            {/* LEFT SIDEBAR */}
            <aside
                className={`app-sidebar fixed inset-y-0 left-0 z-50 w-80 md:w-56.25 shrink-0 bg-white border-r border-slate-100 flex flex-col px-4 py-6
                transition-transform duration-300 ease-in-out
                ${isOpen ? 'translate-x-0' : '-translate-x-full'}
                lg:static lg:z-auto lg:flex lg:translate-x-0 lg:transition-none`}
            >
                <div className="flex items-center gap-3 px-2 mb-12">
                    <div className="w-9 h-9 rounded-xl bg-linear-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white">
                        <Sparkles size={21} />
                    </div>
                    <div className="font-bold text-xl tracking-tight">
                        social<span className="text-violet-600">sphere</span>
                        <span className="ml-1 text-[9px] bg-violet-100 text-violet-600 px-1 rounded">AI</span>
                    </div>

                    {/* Close button — mobile/tablet only */}
                    <button
                        onClick={onClose}
                        aria-label="Close menu"
                        className="ml-auto lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-600"
                    >
                        <X size={18} />
                    </button>
                </div>

                <p className="text-[10px] uppercase tracking-[2px] font-bold text-slate-400 px-3 mb-4">
                    Workspace
                </p>

                <nav className="space-y-2">
                    {navigationItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                to={item?.href}
                                key={item.label}
                                onClick={onClose}
                                className={({ isActive }) => `w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition 
                                ${isActive ? 'bg-violet-50 text-violet-600' : 'text-slate-500 hover:bg-slate-50'}`}
                            >
                                <Icon size={19} />
                                {item.label}

                                {item.badge && (
                                    <span className="ml-auto text-[9px] bg-violet-500 text-white px-2 py-1 rounded-md">
                                        {item.badge}
                                    </span>
                                )}
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="mt-auto border-t border-slate-100 pt-5">
                    <div className="flex items-center gap-3 px-2">
                        <div className="w-10 h-10 rounded-full shrink-0 bg-linear-to-br from-violet-400 to-indigo-600 text-white flex items-center justify-center font-bold">
                            {user?.avatar ? (
                                <img src={user.avatar} alt={user?.name || 'user'} className="h-full w-full rounded-full object-cover" />
                            ) : (
                                user?.name?.trim()?.[0]?.toUpperCase() || 'U'
                            )}
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold">
                                {user?.name || ''}
                            </p>
                            <p className="text-xs text-slate-400 truncate">
                                {user?.email ?? ''}
                            </p>
                        </div>
                    </div>

                    <button className="flex items-center gap-3 text-sm text-slate-500 mt-6 px-2">
                        <LogoutBtn />
                    </button>
                </div>
            </aside>
        </>
    )
}

export default LeftSidebar