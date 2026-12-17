import { icon } from './icons'
export const num = (n: number) => n.toLocaleString('en-US')
export const small = (x: string) => '<small>' + x + '</small>'
export const face = (k: number) => {
  return `<i class="folk" style="background-position:${((k % 4) * 100) / 3}% ${(Math.floor(k / 4) * 100) / 3}%"></i>`
}
export const btn = (id: string, label: string, on = false, off = false, accessible = '') =>
  `<button class="pill" ${accessible ? 'aria-label="' + accessible + '"' : ''} data-id="${id}" ${on ? 'aria-pressed="true"' : ''} ${off ? 'disabled' : ''}>${label}</button>`
export const action = (id: string, label: string, hint: string, gold = false) =>
  `<button class="action ${gold ? 'gold' : ''}" data-id="${id}"><span>${label}${small(hint)}</span>${icon('arrow')}</button>`
export const group = (items: string[]) => '<div class="choices">' + items.join('') + '</div>'
export const title = (name: string, desc: string) =>
  `<div class="heading"><b>${name}</b><small>${desc}</small></div>`
export const tip = (text: string) => '<div class="hint">' + text + '</div>'
