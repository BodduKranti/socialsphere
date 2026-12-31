export enum Routes {

    //AUTH ROUTES
    GET_USER = `/auth/me`,
    GET_ALL_USER = `/auth/all-users`,
    EXPLORE_USERS = `/auth/explore`,
    UPDATE_USER = `/auth/me`,
    LOGIN_USER = `/auth/login`,
    REGISTER_USER = `/auth/register`,
    GOOGLE_LOGIN_REGISTER = "/auth/google",
    SEND_OTP = "/auth/send-otp",
    VERIFY_OTP = "/auth/verify-otp",
    CHANGE_PASSWORD = "/auth/change-password",
    USER_FOLLOW_UNFOLLOW = "/auth/",
    NOTIFICATIONS = "/notifications",

    //CHAT
    CHAT_CONVERSATIONS = "/chat/conversations",
    CHAT_AI_ASSIST = "/ai/chat-assist",
    AI_TRANSCRIBE = "/ai/transcribe",
    AI_VOICE_ASSISTANT = "/ai/voice-assistant",
    MODERATION_REVIEWS = "/moderation/reviews",
    CONNECTIONS = "/connections",

    //AI
    AI_GENERATE_POST = "/ai/generate-post",

    //POST
    CREATE_POST = "/post/create-post",
    GET_POST = "/post",
    GET_POST_BY_ID = "/post/",
    DELETE_POST_OR_MEDIA = "/post/",

}

// postRoutes.post('/create-post', protectedMiddleware, upload.array('media', 10), postService.createPost)
// postRoutes.get('/', protectedMiddleware, postService.getPost)
// postRoutes.get('/:id', protectedMiddleware, postService.getPostById)
// postRoutes.delete('/:id', protectedMiddleware, postService.deletePost)
// postRoutes.delete('/:id/media', protectedMiddleware, postService.deletePostMedia)