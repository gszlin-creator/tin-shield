import { art } from '../render/kesh/art'
import { points } from '../sim/training'
import { el } from './dom'
import type { GameState } from '../sim/types'
import type { Ui } from './views'

// Frame numbers and hold times in milliseconds. All poses share a paw baseline.
const clips = {
  blink:[[1,140],[2,190]],
  yawn:[[2,230],[1,210],[3,680],[1,230],[2,300]],
  watch:[[8,850],[1,140],[8,380]],
  wave:[[4,160],[5,160],[6,175],[5,160],[6,175],[7,180]],
  spell:[[8,270],[9,250],[10,350],[11,310]],
} as const
type Clip=keyof typeof clips

function drawCat(c:HTMLCanvasElement,frame:number) {
  const sheet=art('pudding').image
  if(!sheet) return
  const ctx=c.getContext('2d')!
  ctx.clearRect(0,0,c.width,c.height)
  ctx.imageSmoothingQuality='high'
  const base=[187,388,593][frame>>2]
  ctx.drawImage(sheet,160*(frame%4),base-182,160,187,2,0,44,50)
  c.dataset.frame=String(frame)
}
export function pudding() {
  const c=el('canvas')
  c.width=48
  c.height=50
  if(art('pudding').image) drawCat(c,0)
  else window.addEventListener('kesh-pudding',()=>drawCat(c,0),{once:true})
  return c
}

// Match the street's sampled clusters. The dangling paw sits below the rim.
function lounge(cat:HTMLElement) {
  const canvas=el('canvas','lounge')
  canvas.width=72
  canvas.height=48
  const sprite=art('lounge')
  const paint=()=>{
    const ctx=canvas.getContext('2d')!
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(sprite.image as HTMLImageElement,0,0,canvas.width,canvas.height)
    cat.classList.add('can-lounge')
  }
  if(sprite.image) paint()
  else window.addEventListener('kesh-lounge',paint,{once:true})
  return canvas
}

function animateCat(cat:HTMLButtonElement,canvas:HTMLCanvasElement) {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const idles:Clip[]=['watch','blink','yawn']
  let timer=0,cycle=0
  function rest() {
    clearTimeout(timer)
    cat.dataset.pose='rest'
    drawCat(canvas,0)
    if(cat.classList.contains('speaking') && !document.hidden && !cat.hidden && !reduced.matches)
      timer=window.setTimeout(()=>play(idles[cycle++%idles.length]),2600+cycle%3*500)
  }
  function play(id:Clip) {
    clearTimeout(timer)
    if(reduced.matches || document.hidden || cat.hidden) return rest()
    cat.dataset.pose=id
    const frames=clips[id]
    let i=0
    function next() {
      if(i>=frames.length) return rest()
      const [frame,delay]=frames[i++]
      drawCat(canvas,frame)
      timer=window.setTimeout(next,delay)
    }
    next()
  }
  reduced.addEventListener('change',rest)
  document.addEventListener('visibilitychange',rest)
  rest()
  return {rest,play}
}

const advice:Record<string,string>={
  meet:'I’m Pudding. Open Heroes and meet the goblin. We’re already over the tutorial budget.',
  send:'Parties → pick a hero → send. I’d come along, but this hat is dry-clean only.',
  marching:'They’ll signal if they need help. Watch the panel. I’ll watch the provisions.',
  flare:'A flare! Check what they need. They’ll improvise if you ignore them. I often do.',
  bell:'The bell offers alerts. Declining is perfectly respectable. I sleep through mine.',
  return:'They’re on their way home. Let them rest. I can demonstrate.',
  forge:'Raise the forge on Street. Your first knife costs one ore. My fee remains confidential.',
  guild:'Raise the hall for bigger parties. Put a steward inside for lamp oil.',
  heroes:'Tap a portrait for kit, traits and training. Your first point arrives at level two.',
  profile:'Tap any trait for the numbers. The tiny print was my lawyer’s idea.',
  expeditions:'Check the predicted floor before leaving. West Gate jobs open after the first return.',
  stock:'Spare kit can be reforged. Keep hinges for lessons. Nobody ever suspects the hinges.',
  pedia:'Meet a creature once to reveal its weakness. The ledger and saves are in here too.',
  ledger:'Export your save before changing devices. No, I don’t keep copies. Why?',
  tavern:'Hire here. A cook on shift makes meals, which I assure you are counted very carefully.',
  shrine:'Station an acolyte for wax. Injuries are tended on a hero’s card.',
  market:'A factor sorts hides. Check the price before selling. I deny owning the market.',
  alchemist:'A working still needs a brewer. Tonics help parties recover underground.',
  gate:'Both watches hire separately. Look under Parties for the road west.',
  training:'Take a root first. Choose either branch once you have the point and the material.',
  duty:'Workers gain XP as time passes and jobs finish. Release them before sending them out.',
  road:'One rested traveller per request. Honey Crossing takes a meal. Scarlet Ferry takes silverfin.',
  gear:'Match ammo to your weapon. Two-handed kit takes both slots. Count the paws.',
  upgrade:'Construction pauses work. Unlike me, your staff resume automatically.',
  trait:'A flaw can improve with experience. I’m told this also applies to the person at the keyboard.',
  hire:'A hire takes a roster slot. Check their trade bonus before you put them to work.',
  sell:'Sold. I took no commission. There is no need to examine the receipt.',
  buy:'Supplies now live in Stock. A party packs food and a tonic automatically.',
  break:'Breaking kit returns part of its recipe. It does not return my deposit.',
  reforge:'Three identical pieces make one better piece. Drowned gear needs the forge.',
  release:'Off duty. The shift progress stays with the worker, so send them exploring.',
  station:'Time and finished jobs both teach the trade. Check back here to train.',
  study:'Points spent. Abilities trigger on their own. I too am self-motivated, occasionally.',
  repeat:'Standing orders send the same team back after rest. Cancel them to free the workers.',
  craft:'Check the kit in Heroes. The smith needs both drowned rulers’ trophies for unique work.',
}
function perch(pane:HTMLElement,sheet:HTMLElement,dock:HTMLElement,cat:HTMLElement,line:HTMLElement) {
  // The side rail on wide screens leaves the whole street free.
  const hud=pane.querySelector('.street-hud')!
  const layout=()=>{
    const street=pane.getBoundingClientRect()
    const panel=sheet.getBoundingClientRect()
    const rail=panel.left>=street.right-1
    const rim=rail ? street.bottom-12 : panel.top
    const top=Math.max(dock.getBoundingClientRect().bottom,hud.getBoundingClientRect().bottom)
    const space=rim-top-8
    pane.style.setProperty('--perch',Math.round(street.bottom-rim)+'px')
    pane.classList.toggle('no-perch',space<cat.offsetHeight)
    pane.classList.toggle('no-advice',space<line.offsetHeight)
  }
  const observer=new ResizeObserver(layout)
  for(const node of [pane,sheet,dock,cat,line,hud]) observer.observe(node)
}

export function familiar(pane:HTMLElement,sheet:HTMLElement,dock:HTMLElement,current:()=>GameState) {
  const cat=el('button','pudding')
  cat.type='button'
  cat.setAttribute('aria-label','Ask Pudding for advice')
  const canvas=pudding()
  cat.append(canvas,lounge(cat))
  const pose=animateCat(cat,canvas)
  const line=el('div','aside-cat')
  line.setAttribute('role','status')
  pane.append(cat,line)
  perch(pane,sheet,dock,cat,line)
  let timer=0,turn=0,last='meet'
  function quiet() {
    clearTimeout(timer)
    line.hidden=true
    cat.classList.remove('speaking')
    pose.rest()
  }
  function speak(message:string) {
    clearTimeout(timer)
    line.textContent=message
    line.hidden=false
    cat.classList.add('speaking')
    pose.rest()
    timer=window.setTimeout(quiet,8500)
  }
  function teach(key:string) {
    const s=current()
    if(!Object.hasOwn(advice,key) || cat.hidden) return
    if(last!==key) turn=0
    last=key
    const known=s.tips??=[]
    if(known.includes(key)) return
    known.push(key)
    speak(advice[key])
  }
  cat.onclick=()=>{
    const s=current()
    const lines=[advice[last],s.parties.some(p=>p.flare)?'A flare is burning. Perhaps click that instead of my face.':
      s.gold<15?'Low on gold. Sell a spare hide. My purse is a decorative illusion.':
      s.heroes.some(h=>points(h)>0)?'Someone has unspent points. Check Training before I sell them.':'You’ve clicked me again. The developer insisted this was a feature.',
      'I was nowhere near that ledger. Which ledger?', 'My next spell skips the loading screen. It’s on cooldown.']
    speak(lines[turn++%lines.length])
    pose.play(turn%2?'wave':'spell')
  }
  line.hidden=true
  pane.parentElement?.addEventListener('click',event=>{
    if(!(event.target instanceof Element))return
    if(event.target.getAttribute('data-testid')==='party-repeat')teach('repeat')
    const node=event.target.closest('summary,button')
    if(!node)return
    const id=node.getAttribute('data-testid')??''
    const t=node.textContent??''
    if(id.startsWith('kit-'))teach('gear')
    else if(id==='upgrade'||id==='trait')teach(id)
    else if(t.startsWith('Inside'))teach('duty')
    else if(t.startsWith('Training'))teach('training')
    else if(t==='Craft')teach('craft')
    else if(t.endsWith(' power'))teach('road')
    else teach(t.split(' ')[0].toLowerCase())
  },true)
  let previous='',step=''
  return (ui:Ui,hidden:boolean)=>{
    if(cat.hidden!==hidden) {
      cat.hidden=hidden
      pose.rest()
    }
    if(hidden){if(!line.hidden) quiet();previous='';step='';return}
    const context=ui.tab==='street'?ui.building:ui.tab==='heroes'&&ui.heroId?'profile':ui.tab
    const tutorial=ui.state.onboard
    const phase=tutorial==='flare'&&!ui.state.parties.some(p=>p.flare)?'marching':tutorial
    if(phase!==step && phase!=='done') teach(phase)
    else if(context!==previous || phase!==step) teach(context)
    previous=context
    step=phase
  }
}
