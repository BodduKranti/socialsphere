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

export class AIRequestError extends Error {
    constructor(message, status) {
        super(message)
        this.status = status
    }
}

const requestProvider = async (provider, {
    systemInstruction,
    contents,
    maxOutputTokens,
    temperature,
    responseFormat
}) => {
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
                temperature: temperature ?? 0.75,
                max_tokens: maxOutputTokens,
                ...(responseFormat ? { response_format: { type: responseFormat } } : {})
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

export const requestAI = async (payload) => {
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
