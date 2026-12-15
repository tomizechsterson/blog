// The light / dark / system menu in the header.
//
// The choice is stored in localStorage as 'theme': light | dark | system. The
// inline script in templates/base.html reads the same key before first paint,
// so the two must agree on the key and its values.
export function initThemeSwitch() {
  const button = document.querySelector('[data-theme-button]')
  const menu = document.querySelector('[data-theme-menu]')
  const systemDark = matchMedia('(prefers-color-scheme: dark)')

  button.addEventListener('click', (event) => {
    event.stopPropagation()
    menu.classList.toggle('hidden')
  })
  document.addEventListener('click', () => menu.classList.add('hidden'))
  menu.querySelectorAll('[data-theme-choice]').forEach((choice) => {
    choice.addEventListener('click', () => {
      localStorage.setItem('theme', choice.dataset.themeChoice)
      applyTheme()
    })
  })
  systemDark.addEventListener('change', applyTheme)
  applyTheme()

  function applyTheme() {
    const stored = localStorage.getItem('theme') || 'system'
    const dark = stored === 'dark' || (stored === 'system' && systemDark.matches)
    document.documentElement.classList.toggle('dark', dark)
    document.querySelector('[data-theme-icon="dark"]').classList.toggle('hidden', !dark)
    document.querySelector('[data-theme-icon="light"]').classList.toggle('hidden', dark)
  }
}
