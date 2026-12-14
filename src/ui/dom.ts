export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

export function btn(label: string, className: string, onClick: () => void, disabled = false): HTMLButtonElement {
  const node = el('button', `btn ${className}`, label)
  node.type = 'button'
  node.disabled = disabled
  node.addEventListener('click', onClick)
  return node
}

export function clear(node: HTMLElement): void {
  node.replaceChildren()
}
