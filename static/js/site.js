// All of the site's client-side behavior: theme menu, mobile navigation,
// code copy buttons, and search. No dependencies and no build step.
//
// The theme is stored in localStorage as 'theme': light | dark | system. The
// inline script in templates/base.html reads the same key before first paint.

initThemeSwitch()
initMobileNav()
initCopyButtons()
initSearch()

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
  const clipboardChecked = `${clipboard}m-6 9l2 2 4-4`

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

// Site search: a dialog opened by the header button or Ctrl/Cmd+K. The index
// Zola builds is fetched on first open, then every keystroke filters it here.
function initSearch() {
  const dialog = document.querySelector('[data-search-dialog]')
  const input = dialog.querySelector('[data-search-input]')
  const results = dialog.querySelector('[data-search-results]')
  const activeItem = ['bg-primary-600', 'text-gray-100']
  const idleItem = ['bg-transparent', 'text-gray-700', 'dark:text-gray-100']
  let documents = null
  let links = []
  let active = 0

  document.querySelector('[data-search-open]').addEventListener('click', open)
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      if (dialog.open) dialog.close()
      else open()
    }
  })
  // A click on the dialog element itself is a click on the backdrop.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close()
  })
  input.addEventListener('input', render)
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') move(1, event)
    if (event.key === 'ArrowUp') move(-1, event)
    if (event.key === 'Enter' && links[active]) links[active].click()
  })

  async function open() {
    input.value = ''
    dialog.showModal()
    render()
    if (documents === null) {
      documents = await loadDocuments()
      render()
    }
  }

  function render() {
    const terms = input.value.toLowerCase().split(/\s+/).filter(Boolean)
    links = []
    active = 0
    if (documents === null) return showMessage('Loading...')
    if (terms.length === 0) return results.replaceChildren()

    const matches = search(documents, terms)
    if (matches.length === 0) return showMessage('No results for your search...')

    const heading = document.createElement('div')
    heading.className =
      'text-primary-600 block border-t border-gray-100 px-4 pt-6 pb-2 text-xs font-semibold uppercase dark:border-gray-800'
    heading.textContent = 'Content'
    links = matches.map(resultLink)
    results.replaceChildren(heading, ...links)
    highlight()
  }

  function showMessage(text) {
    const message = document.createElement('div')
    message.className =
      'block border-t border-gray-100 px-4 py-8 text-center text-gray-400 dark:border-gray-800 dark:text-gray-600'
    message.textContent = text
    results.replaceChildren(message)
  }

  function resultLink(doc, index) {
    const link = document.createElement('a')
    link.href = doc.path
    link.className = 'block cursor-pointer px-4 py-2'
    const summary = document.createElement('div')
    summary.className = 'text-xs'
    summary.textContent = doc.description
    const title = document.createElement('div')
    title.textContent = doc.title
    link.append(summary, title)
    link.addEventListener('mousemove', () => {
      active = index
      highlight()
    })
    return link
  }

  function move(step, event) {
    event.preventDefault()
    if (links.length === 0) return
    active = (active + step + links.length) % links.length
    highlight()
    links[active].scrollIntoView({ block: 'nearest' })
  }

  function highlight() {
    links.forEach((link, index) => {
      const isActive = index === active
      for (const name of activeItem) link.classList.toggle(name, isActive)
      for (const name of idleItem) link.classList.toggle(name, !isActive)
      link.firstChild.classList.toggle('text-gray-200', isActive)
      link.firstChild.classList.toggle('text-gray-400', !isActive)
    })
  }
}

// Zola lists a page once per section above it and includes untitled section
// stubs, so keep the first entry per path and drop anything without a title.
async function loadDocuments() {
  const response = await fetch('/search_index.en.json')
  const seen = new Set()
  return (await response.json())
    .filter((doc) => doc.title && !seen.has(doc.path) && seen.add(doc.path))
    .map((doc) => ({
      path: doc.path,
      title: doc.title,
      description: doc.description,
      haystack: [doc.title, doc.description, doc.body].map((text) => text.toLowerCase()),
    }))
}

// Every term must appear somewhere in the document. A hit in the title
// outranks one in the description, which outranks one in the body.
function search(documents, terms) {
  const weights = [4, 2, 1]
  return documents
    .map((doc) => {
      let score = 0
      for (const term of terms) {
        const field = doc.haystack.findIndex((text) => text.includes(term))
        if (field === -1) return null
        score += weights[field]
      }
      return { doc, score }
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .map((match) => match.doc)
}
