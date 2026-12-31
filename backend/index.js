import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import dotenv from 'dotenv'
import cookieParser from 'cookie-parser'
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { Server } from 'socket.io'
import http from 'http'
import jwt from 'jsonwebtoken'

//DB Connection
import { dbConnect } from './config/DB.js'

//Routes
import authRoutes from './routes/auth.routes.js'
import imageRoute from './routes/image.route.js'
import postRoutes from './routes/post.route.js'
import chatRoutes from './routes/chat.routes.js'
import aiRoutes from './routes/ai.routes.js'
import connectionRoutes from './routes/connection.routes.js'
import notificationRoutes from './routes/notification.routes.js'
import { startScheduledPostPublisher } from './utils/ScheduledPosts.js'


dotenv.config({
    quiet: true
})
const app = express()
const allowedOrigins = new Set(
    (process.env.CLIENT_URL || '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
)
if (process.env.NODE_ENV !== 'production') {
    allowedOrigins.add('http://localhost:5173')
    allowedOrigins.add('http://127.0.0.1:5173')
    allowedOrigins.add('https://frontend-7k4q.vercel.app')

}
const corsOrigin = (origin, callback) => {
    if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true)
    }
    return callback(new Error('Origin is not allowed by the backend CORS configuration.'))
}

app.use('/api', rateLimit({
    windowMs: 60000,
    limit: 120,
    standardHeaders: 'draft-7',
    legacyHeaders: false
}));

app.use(express.json({ limit: '1mb' }));
app.use(helmet());
app.use(cors(
    {
        origin: corsOrigin,
        methods: ['POST', 'GET', 'PUT', 'DELETE', 'PATCH'],
        allowedHeaders: ["Content-Type", "Authorization"],
        credentials: true
    }
))
app.use(morgan('dev'))
app.use(cookieParser())

//Create Server
const server = http.createServer(app)
// socket
const io = new Server(server, {
    cors: {
        origin: corsOrigin,
        methods: ['POST', 'GET', 'PUT', 'DELETE', 'PATCH'],
        credentials: true
    }
})

io.use((socket, next) => {
    const token = socket.handshake.auth?.token
    if (typeof token !== 'string') {
        return next(new Error('Authentication required'))
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256']
        })
        if (typeof decoded === 'string' || typeof decoded.id !== 'string') {
            return next(new Error('Invalid or expired token'))
        }

        socket.data.userId = decoded.id
        return next()
    } catch {
        return next(new Error('Invalid or expired token'))
    }
})

app.set('io', io)

//socket connection
io.on('connection', (socket) => {
    console.log("User connected:", socket.id);
    socket.join('authenticated')
    socket.join(`user:${socket.data.userId}`)

    // Disconnect event
    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.id);
    });
})


const PORT = process.env.PORT || 8000

//Routes
app.get('/api', (req, res) => {
    res.send('api is running')
})

app.use('/api', async (req, res, next) => {
    try {
        await dbConnect()
        return next()
    } catch (error) {
        console.error(`MongoDB connection failed for ${req.method} ${req.path}:`, error.message)
        return res.status(503).json({
            success: false,
            message: 'Database unavailable. Verify MONGO_URL in the backend deployment settings and confirm MongoDB allows connections from Vercel.'
        })
    }
})

app.use('/api/auth', authRoutes)
app.use('/api/image-upload', imageRoute)
app.use("/api/post", postRoutes)
app.use('/api/chat', chatRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/connections', connectionRoutes)
app.use('/api/notifications', notificationRoutes)

server.listen(PORT, () => {
    console.log(`The social media server running on ${PORT}`)
    void dbConnect()
        .then(() => startScheduledPostPublisher(io))
        .catch((error) => {
            console.error('MongoDB startup connection failed. API requests will return 503 until the database is available:', error.message)
        })
})