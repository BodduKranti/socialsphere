export const moderationAdmin = (req, res, next) => {
    const admins = (process.env.MODERATION_ADMIN_EMAILS || '')
        .split(',')
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean)

    if (!admins.length) {
        return res.status(503).json({ message: 'Moderation review access is not configured.' })
    }
    if (!admins.includes(String(req.user?.email || '').toLowerCase())) {
        return res.status(403).json({ message: 'You are not allowed to review flagged content.' })
    }

    return next()
}
