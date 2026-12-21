export const DEFAULT_WHATSAPP_NUMBER = '50360711081'

function cleanPhone(phone) {
    return (phone || DEFAULT_WHATSAPP_NUMBER).replace(/\D/g, '')
}

export function buildWhatsAppUrl(message, phone = DEFAULT_WHATSAPP_NUMBER) {
    const digits = cleanPhone(phone)
    const text = encodeURIComponent(message || '')
    return `https://wa.me/${digits}?text=${text}`
}

export function buildMerchWhatsAppUrl({
    itemName,
    price,
    size,
    phone = DEFAULT_WHATSAPP_NUMBER,
}) {
    const sizePart = size ? ` (Talla: ${size})` : ''
    const pricePart = price != null ? ` - $${Number(price).toFixed(2)}` : ''
    const message = `Hola LesChamps95, quiero pedir: ${itemName}${sizePart}${pricePart}.`
    return buildWhatsAppUrl(message, phone)
}

export function buildEventTicketWhatsAppUrl({
    eventTitle,
    eventDate,
    phone = DEFAULT_WHATSAPP_NUMBER,
}) {
    const datePart = eventDate ? ` (${eventDate})` : ''
    const message = `Hola LesChamps95, quiero información/entradas para el evento: ${eventTitle}${datePart}.`
    return buildWhatsAppUrl(message, phone)
}