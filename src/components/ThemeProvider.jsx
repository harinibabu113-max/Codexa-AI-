import { createContext, useContext, useEffect, useState } from 'react'

const ThemeContext = createContext({
  theme: 'dark',
  resolvedTheme: 'dark'
})

const FONT_SIZE_MAP = {
  small: '13px',
  medium: '14px',
  large: '15.5px'
}

export function ThemeProvider({ theme = 'dark', fontSize = 'medium', codeFontSize = 12, children }) {
  const [systemPrefersDark, setSystemPrefersDark] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (event) => setSystemPrefersDark(event.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const resolvedTheme = theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : theme

  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-theme', resolvedTheme)
    root.style.colorScheme = resolvedTheme
    root.style.setProperty('--chat-font-size', FONT_SIZE_MAP[fontSize] || FONT_SIZE_MAP.medium)
    root.style.setProperty('--code-font-size', `${Number(codeFontSize) || 12}px`)

    const themeMeta = document.querySelector('meta[name="theme-color"]')
    if (themeMeta) {
      themeMeta.setAttribute('content', resolvedTheme === 'light' ? '#f7f5fc' : '#0a0911')
    }
  }, [resolvedTheme, fontSize, codeFontSize])

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
