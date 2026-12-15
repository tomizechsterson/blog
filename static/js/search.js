// Site search: a dialog opened by the header button or Ctrl/Cmd+K. The index
// Zola builds is fetched on first open, then every keystroke filters it here.
export function initSearch() {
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
