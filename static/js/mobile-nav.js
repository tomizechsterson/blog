// The full-screen navigation panel shown on narrow screens.
export function initMobileNav() {
  const panel = document.querySelector('[data-nav-panel]')
  document.querySelectorAll('[data-nav-toggle]').forEach((toggle) => {
    toggle.addEventListener('click', () => {
      const open = panel.classList.toggle('hidden') === false
      document.body.style.overflow = open ? 'hidden' : ''
    })
  })
}
