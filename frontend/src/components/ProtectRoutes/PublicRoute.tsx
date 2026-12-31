import { Navigate, Outlet, useLocation } from "react-router"
import { AuthUser } from "../../utils/AuthContext"
import { Loader2 } from "lucide-react"
import usePageTitle from "../../utils/usePageTitle"

const PublicRoute = () => {
    const { token, pageloading } = AuthUser()
    const location = useLocation()
    usePageTitle(location.pathname)

    if (pageloading) return <Loader2 className=" animate-spin" size={20} />

    if (token) {
        return <Navigate to="/" replace />
    }

    return (
        <div>
            <Outlet />
        </div>
    )
}

export default PublicRoute