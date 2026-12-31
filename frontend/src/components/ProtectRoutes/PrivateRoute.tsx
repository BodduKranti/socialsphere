import { Navigate, Outlet, useLocation } from 'react-router'
import { AuthUser } from '../../utils/AuthContext'
import { Loader2 } from 'lucide-react'
import LeftSidebar from '../LeftSidebar/LeftSidebar'
import Header from '../Header/Header'
import RightSidebar from '../RightSidebar/RightSidebar'
const PrivateRoute = () => {
    const { token, pageloading, isSidebarOpen, setSidebarOpen } = AuthUser()
    const location = useLocation()
    if (pageloading) return <Loader2 size={20} className=' animate-spin' />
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
                            <div className={`${location.pathname === '/' ? 'grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_260px]' : ''} ${location.pathname === '/chat' ? 'flex h-full min-h-0 flex-col' : ''}`}>
                                <Outlet />
                                {
                                    location?.pathname === '/' && <RightSidebar />
                                }

                            </div>
                        </div>
                    </div>

                </main>

            </div>

        </div>
    )
}
export default PrivateRoute