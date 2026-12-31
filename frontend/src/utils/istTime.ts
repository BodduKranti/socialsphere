const IST_TIME_ZONE = 'Asia/Kolkata'

const getIstParts = (date: Date) => {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: IST_TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(date)

    const getPart = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((part) => part.type === type)?.value ?? ''

    return {
        year: getPart('year'),
        month: getPart('month'),
        day: getPart('day'),
        hour: getPart('hour'),
        minute: getPart('minute')
    }
}

export const getIstDateKey = (date: Date) => {
    const parts = getIstParts(date)
    return `${parts.year}-${parts.month}-${parts.day}`
}

export const getIstDateTimeInputValue = (date: Date) => {
    const parts = getIstParts(date)
    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}

export const parseIstDateTimeInput = (value: string) => {
    const date = new Date(`${value}:00+05:30`)
    return Number.isNaN(date.getTime()) ? null : date
}

export const IST_TIME_ZONE_NAME = IST_TIME_ZONE
