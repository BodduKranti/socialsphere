const AI_PROVIDERS = [
    {
        name: 'OpenRouter',
        apiKey: () => process.env.OPENROUTER_API_KEY,
        model: () => process.env.OPENROUTER_MODEL || 'nvidia/nemotron-3.5-lightning:free',
        endpoint: 'https://openrouter.ai/api/v1/chat/completions'
    },
    {
        name: 'Groq',
        apiKey: () => process.env.GROQ_API_KEY,
        model: () => process.env.GROQ_MODEL || 'openai/gpt-oss-safeguard-20b',
        endpoint: 'https://api.groq.com/openai/v1/chat/completions'
    }
]

class AIRequestError extends Error {
    constructor(message, status) {
        super(message)
        this.status = status
    }
}

const requestProvider = async (provider, { systemInstruction, contents, maxOutputTokens }) => {
    let response
    try {
        response = await fetch(provider.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${provider.apiKey()}`,
                ...(provider.name === 'OpenRouter' && process.env.CLIENT_URL
                    ? { 'HTTP-Referer': process.env.CLIENT_URL }
                    : {}),
                ...(provider.name === 'OpenRouter'
                    ? { 'X-Title': 'SocialSphere' }
                    : {})
            },
            body: JSON.stringify({
                model: provider.model(),
                messages: [
                    { role: 'system', content: systemInstruction },
                    ...contents.map((item) => ({
                        role: item.role === 'model' ? 'assistant' : item.role,
                        content: item.parts.map((part) => part.text || '').join('')
                    }))
                ],
                temperature: 0.75,
                max_tokens: maxOutputTokens
            })
        })
    } catch (error) {
        console.error(`${provider.name} network request failed:`, error)
        throw new AIRequestError('AI service is currently unavailable.', 502)
    }

    let responseBody
    try {
        responseBody = await response.json()
    } catch (error) {
        console.error(`${provider.name} returned an unreadable response:`, error)
        throw new AIRequestError('AI service returned an invalid response.', 502)
    }

    if (!response.ok) {
        console.error(`${provider.name} request failed with status ${response.status}.`)
        throw new AIRequestError('AI service could not complete the request.', 502)
    }

    const content = responseBody.choices?.[0]?.message?.content
    const text = (typeof content === 'string'
        ? content
        : Array.isArray(content)
            ? content.map((part) => part.text || '').join('')
            : '').trim()

    if (!text) {
        throw new AIRequestError('AI service did not return generated text.', 502)
    }

    return text
}

const requestAI = async (payload) => {
    const configuredProviders = AI_PROVIDERS.filter((provider) => provider.apiKey())
    if (!configuredProviders.length) {
        throw new AIRequestError(
            'AI assistance is not configured. Add OPENROUTER_API_KEY or GROQ_API_KEY to the backend environment and restart the server.',
            503
        )
    }

    let lastError
    for (const provider of configuredProviders) {
        try {
            return await requestProvider(provider, payload)
        } catch (error) {
            lastError = error
        }
    }

    throw lastError
}

const sendAIError = (res, error) => {
    if (error instanceof AIRequestError) {
        return res.status(error.status).json({ message: error.message })
    }

    console.error('AI generation error:', error)
    return res.status(500).json({ message: 'Could not generate text.' })
}

export const generatePostCopy = async (req, res) => {
    const topic = typeof req.body.topic === 'string' ? req.body.topic.trim() : ''
    const platform = typeof req.body.platform === 'string' ? req.body.platform.trim() : 'General'
    const tone = typeof req.body.tone === 'string' ? req.body.tone.trim() : 'friendly'

    if (!topic || topic.length > 1500) {
        return res.status(400).json({ message: 'Enter a topic or draft of up to 1,500 characters.' })
    }

    try {
        const text = await requestAI({
            systemInstruction: 'Write original social media copy. Follow the requested tone and platform. Return only the finished post text; do not claim to publish it.',
            contents: [{
                role: 'user',
                parts: [{
                    text: `Platform: ${platform}\nTone: ${tone}\nTopic or draft:\n${topic}`
                }]
            }],
            maxOutputTokens: 700
        })
        return res.json({ text })
    } catch (error) {
        return sendAIError(res, error)
    }
}

export const assistChat = async (req, res) => {
    const request = typeof req.body.request === 'string' ? req.body.request.trim() : ''
    const history = req.body.history

    if (!request || request.length > 1500) {
        return res.status(400).json({ message: 'Enter an AI assistance request of up to 1,500 characters.' })
    }
    if (!Array.isArray(history) || history.length > 12) {
        return res.status(400).json({ message: 'Chat context must contain at most 12 recent messages.' })
    }

    const contents = []
    for (const item of history) {
        if (
            !item ||
            !['user', 'model'].includes(item.role) ||
            typeof item.text !== 'string' ||
            item.text.length > 2000
        ) {
            return res.status(400).json({ message: 'Chat context contains an invalid message.' })
        }
        contents.push({ role: item.role, parts: [{ text: item.text }] })
    }
    contents.push({ role: 'user', parts: [{ text: request }] })

    try {
        const text = await requestAI({
            systemInstruction: 'You are an AI writing helper inside a private chat. Give concise suggestions or drafts. Never send messages, contact users, or claim to be the human user.',
            contents,
            maxOutputTokens: 700
        })
        return res.json({ text })
    } catch (error) {
        return sendAIError(res, error)
    }
}
