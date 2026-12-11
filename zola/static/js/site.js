// Replaces next-themes, @headlessui/react, and body-scroll-lock for the header,
// and pliny's <Pre> copy button for code blocks.
// Uses the same localStorage key and values as next-themes ('theme': light | dark | system).

initThemeSwitch()
initMobileNav()
initCopyButtons()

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

// A copy button over each code block, visible while the block is hovered.
function initCopyButtons() {
  const clipboard =
    'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2'
  const clipboardChecked = clipboard + 'm-6 9l2 2 4-4'

  document.querySelectorAll('.prose pre').forEach((pre) => {
    const wrapper = document.createElement('div')
    wrapper.className = 'relative'
    pre.replaceWith(wrapper)
    wrapper.append(pre)

    const button = document.createElement('button')
    button.setAttribute('aria-label', 'Copy code')
    button.className =
      'absolute top-2 right-2 hidden h-8 w-8 rounded border-2 border-gray-300 bg-gray-700 p-1 dark:bg-gray-800'
    button.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke="currentColor" fill="none" class="text-gray-300"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${clipboard}" /></svg>`
    wrapper.append(button)
    const icon = button.querySelector('svg')
    const path = button.querySelector('path')

    const showCopied = (copied) => {
      button.classList.toggle('border-green-400', copied)
      button.classList.toggle('border-gray-300', !copied)
      icon.classList.toggle('text-green-400', copied)
      icon.classList.toggle('text-gray-300', !copied)
      path.setAttribute('d', copied ? clipboardChecked : clipboard)
    }

    wrapper.addEventListener('mouseenter', () => button.classList.remove('hidden'))
    wrapper.addEventListener('mouseleave', () => {
      button.classList.add('hidden')
      showCopied(false)
    })
    button.addEventListener('click', () => {
      navigator.clipboard.writeText(pre.textContent)
      showCopied(true)
      setTimeout(() => showCopied(false), 2000)
    })
  })
}
