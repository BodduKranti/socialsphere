import { createBrowserRouter } from "react-router";
import PublicRoute from "../components/ProtectRoutes/PublicRoute";
import Login from "../pages/auth/Login/Login";
import Register from "../pages/auth/Register/Register";
import ForgotPassword from "../pages/auth/ForgotPassword/ForgotPassword";
import PrivateRoute from "../components/ProtectRoutes/PrivateRoute";
import Feeds from "../pages/Feeds/Feeds";
import Chat from "../pages/Chat/Chat";
import Explore from "../pages/Explore/Explore";
import AiStudio from "../pages/Ai-Studio/AiStudio";
import Profile from "../pages/Profile/Profile";
import Settings from "../pages/Settings/Settings";
import Notifications from "../pages/Notifications/Notifications";
import ModerationQueue from "../pages/Moderation/ModerationQueue";

export const pageRoutes = createBrowserRouter([
    {
        element: <PublicRoute />,
        children: [
            {
                path: '/login',
                element: <Login />
            },
            {
                path: '/register',
                element: <Register />
            },
            {
                path: "/forgot-password",
                element: <ForgotPassword />
            }
        ]
    },
    {
        element: <PrivateRoute />,
        children: [
            {
                path: '/',
                element: <Feeds />
            },
            {
                path: '/chat',
                element: <Chat />
            },
            {
                path: '/explore',
                element: <Explore />
            },
            {
                path: '/ai-studio',
                element: <AiStudio />
            },
            {
                path: '/profile',
                element: <Profile />
            },
            {
                path: '/settings',
                element: <Settings />
            },
            {
                path: '/notifications',
                element: <Notifications />
            },
            {
                path: '/moderation',
                element: <ModerationQueue />
            }
        ]
    }
])