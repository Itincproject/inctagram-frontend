export const getTimeAgo = (createdAt: string = ''): string => {
    const now = Date.now()
    const created = new Date(createdAt).getTime()
    const diff = now - created

    if (!Number.isFinite(created) || diff < 0) {
        return ""
    }

    const minute = 1000 * 60
    const hour = minute * 60
    const day = hour * 24

    const formatter = new Intl.RelativeTimeFormat('en', {
        numeric: 'always',
    })

    const format = (value: number, unit: Intl.RelativeTimeFormatUnit) => {
        return formatter.format(-value, unit)
    }

    if (diff < minute) return 'just now'

    if (diff < hour) {
        const value = Math.floor(diff / minute)
        return format(value, value === 1 ? 'minute' : 'minutes')
    }

    if (diff < day) {
        const value = Math.floor(diff / hour)
        return format(value, value === 1 ? 'hour' : 'hours')
    }

    if (diff < day * 30) {
        const value = Math.floor(diff / day)
        return format(value, value === 1 ? 'day' : 'days')
    }

    if (diff < day * 365) {
        const value = Math.floor(diff / (day * 30))
        return format(value, value === 1 ? 'month' : 'months')
    }

    const value = Math.floor(diff / (day * 365))
    return format(value, value === 1 ? 'year' : 'years')
}
