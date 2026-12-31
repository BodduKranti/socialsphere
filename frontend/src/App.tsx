import { RouterProvider } from "react-router"
import LayoutProvider from "./provider/LayoutProvider"
import { pageRoutes } from "./Routes/Routes"

const App = () => {
    return (
        <LayoutProvider>
            <RouterProvider router={pageRoutes} />
        </LayoutProvider>

    )
}

export default App