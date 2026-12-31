import { Navigate, Outlet, useLocation } from 'react-router'
import { AuthUser } from '../../utils/AuthContext'
import { Loader2 } from 'lucide-react'
import LeftSidebar from '../LeftSidebar/LeftSidebar'
import Header from '../Header/Header'
import RightSidebar from '../RightSidebar/RightSidebar'
import usePageTitle from '../../utils/usePageTitle'
import VoiceAssistant from '../VoiceAssistant/VoiceAssistant'
const PrivateRoute = () => {
    const { token, pageloading, isSidebarOpen, setSidebarOpen } = AuthUser()
    const location = useLocation()
    usePageTitle(location.pathname)
    if (pageloading) {
        return (
            <div className="flex min-h-dvh flex-col items-center justify-center bg-slate-950" role="status" aria-label="Loading SocialAI">
                <Loader2 size={48} strokeWidth={2.5} className="animate-spin text-violet-400" />
                <span className="mt-4 text-sm font-medium text-slate-300">Loading your space...</span>
            </div>
        )
    }
    if (!token) {
        return <Navigate to={"/login"} replace />
    }
    return (
        <div className="h-dvh overflow-hidden bg-slate-950 text-slate-800">
            <div className="flex h-full">
                <LeftSidebar isOpen={isSidebarOpen} onClose={() => setSidebarOpen(false)} />
                <main className="flex min-h-0 min-w-0 flex-1 flex-col">
                    <Header />
                    <div className={`min-h-0 flex-1 overscroll-contain ${location.pathname === '/chat' ? 'overflow-hidden' : 'overflow-y-auto'}`}>
                        <div className={`mx-auto px-4 sm:px-6 xl:px-10 ${location.pathname === '/chat'
                            ? 'h-full min-h-0 w-full max-w-362.5 pt-5 pb-0'
                            : 'max-w-362.5 py-7'}`}>
                            <div className={`${location.pathname === '/' ? 'flex flex-col gap-5 xl:grid xl:grid-cols-[minmax(0,1fr)_260px] xl:gap-6' : ''} ${location.pathname === '/chat' ? 'flex h-full min-h-0 flex-col' : ''}`}>
                                <div className={`${location.pathname === '/' ? 'order-2 min-w-0 xl:order-0' : ''} ${location.pathname === '/chat' ? 'flex h-full min-h-0 min-w-0 flex-col' : ''}`}>
                                    <Outlet />
                                </div>
                                {
                                    location?.pathname === '/' && <RightSidebar />
                                }

                            </div>
                        </div>
                    </div>

                </main>

            </div>
            <VoiceAssistant />
        </div>
    )
}
export default PrivateRoute