// Return to the design from which the visitor opened this shared page.
if (document.referrer) {
  const previous = new URL(document.referrer)
  if (previous.origin === location.origin && previous.pathname !== location.pathname) {
    document.querySelector('[data-back]').href = previous.href
  }
}
