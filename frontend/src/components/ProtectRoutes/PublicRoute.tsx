import { Navigate, Outlet } from "react-router"
import { AuthUser } from "../../utils/AuthContext"
import { Loader2 } from "lucide-react"

const PublicRoute = () => {
    const { token, pageloading } = AuthUser()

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