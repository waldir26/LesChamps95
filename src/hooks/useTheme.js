import { createContext, useContext } from 'react'

export const ThemeContext = createContext()

export function useTheme() {
    const context = useContext(ThemeContext)
    if (!context) {
        throw new Error('useTheme debe usarse dentro de un ThemeProvider')
    }
    return context
}