import { useEffect } from "react"

const pageTitles: Record<string, string> = {
    "/": "Socialsphare-Feed",
    "/chat": "Socialsphare-Message",
    "/explore": "Socialsphare-Explore",
    "/ai-studio": "Socialsphare-Ai-Studio",
    "/profile": "Socialsphare-Profile",
    "/settings": "Socialsphare-Settings",
    "/notifications": "Socialsphare-Notifications",
    "/moderation": "Socialsphare-Moderation",
    "/login": "Socialsphare-Login",
    "/register": "Socialsphare-Register",
    "/forgot-password": "Socialsphare-Forgot-password",
}

const usePageTitle = (pathname: string) => {
    useEffect(() => {
        document.title = pageTitles[pathname] ?? "Socialsphare"
    }, [pathname])
}

export default usePageTitle
