export function getTimeRemaining(targetDate) {
    const target = new Date(targetDate).getTime()
    const now = Date.now()
    const diff = target - now

    if (Number.isNaN(target) || diff <= 0) {
        return {
            isExpired: true,
            days: 0,
            hours: 0,
            minutes: 0,
            seconds: 0,
        }
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24)
    const minutes = Math.floor((diff / (1000 * 60)) % 60)
    const seconds = Math.floor((diff / 1000) % 60)

    return {
        isExpired: false,
        days,
        hours,
        minutes,
        seconds,
    }
}

export function padNumber(value) {
    return String(value).padStart(2, '0')
}