import { createContext } from 'react'
import type { Socket } from 'socket.io-client'

export interface RealtimeSocketStore {
    getSnapshot: () => Socket | null
    subscribe: (listener: () => void) => () => void
    setSocket: (socket: Socket | null) => void
}

const emptyStore: RealtimeSocketStore = {
    getSnapshot: () => null,
    subscribe: () => () => undefined,
    setSocket: () => undefined
}

const RealtimeSocketContext = createContext(emptyStore)

export default RealtimeSocketContext
