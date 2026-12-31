import { LogOut } from "lucide-react"
import { AuthUser } from "../../utils/AuthContext"

const LogoutBtn = () => {
    const { logoutFun } = AuthUser()

    return (
        <div className="dark:text-border cursor-pointer text-slate-500 flex gap-1 items-center"
            onClick={logoutFun}
        >
            <LogOut /> Logout
        </div>
    )
}

export default LogoutBtn