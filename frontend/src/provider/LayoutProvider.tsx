import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { type ReactNode } from 'react'
import { AuthConextProvider } from '../utils/AuthContext'
import AppearanceProvider from './AppearanceProvider'
import RealtimeProvider from './RealtimeProvider'
const queryClient = new QueryClient()

const LayoutProvider = ({ children }: { children: ReactNode }) => {
    return (

        <QueryClientProvider client={queryClient}>
            <AuthConextProvider>
                <AppearanceProvider>
                    <RealtimeProvider>
                        {children}
                    </RealtimeProvider>
                </AppearanceProvider>
            </AuthConextProvider>

        </QueryClientProvider>
    )
}

export default LayoutProvider