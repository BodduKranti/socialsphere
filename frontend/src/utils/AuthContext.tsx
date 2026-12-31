import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useGetUser } from "../hooks/userHook";


export const UserContext = createContext<any>(null)


export const AuthConextProvider = ({ children }: { children: ReactNode }) => {

    const [user, setUser] = useState<any>(null)
    const [token, setToken] = useState<any>(null)
    const [pageloading, setPageloading] = useState<boolean>(true)
    const [isSidebarOpen, setSidebarOpen] = useState(false);


    const { data, isLoading } = useGetUser(token)


    useEffect(() => {
        const token = localStorage.getItem('accessToken')
        if (token) {
            setToken(token)
        }
        else {
            setToken(null)
        }

    }, [token])

    useEffect(() => {
        if (!isLoading) {
            setPageloading(false)
            setUser(data)

        } else {
            setPageloading(true)
            setUser(null)

        }
    }, [isLoading, data])

    const logoutFun = () => {
        localStorage.removeItem('accessToken');
        setToken(null)
    }

    const value = {
        user,
        setUser,
        token,
        setToken,
        logoutFun,
        pageloading,
        isSidebarOpen, setSidebarOpen
    }


    return (
        <UserContext.Provider value={value}>
            {children}
        </UserContext.Provider>
    )
}

export const AuthUser = () => {
    const context = useContext(UserContext)
    if (!context) {
        throw new Error("useAuthContext must be used within AuthContextprovider");
    }
    return context;
}
