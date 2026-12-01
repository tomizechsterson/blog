// Replaces next-themes, @headlessui/react, and body-scroll-lock for the header.
// Uses the same localStorage key and values as next-themes ('theme': light | dark | system).

initThemeSwitch()
initMobileNav()

function initThemeSwitch() {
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

function initMobileNav() {
  const panel = document.querySelector('[data-nav-panel]')
  document.querySelectorAll('[data-nav-toggle]').forEach((toggle) => {
    toggle.addEventListener('click', () => {
      const open = panel.classList.toggle('hidden') === false
      document.body.style.overflow = open ? 'hidden' : ''
    })
  })
}
