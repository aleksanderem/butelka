// Google Play phone screenshots for Butelka, laid out like the SMS Portal|app and InfiniSend boards.
// Run: node store/play/render.cjs  (needs `npm install`, Chrome, ImageMagick and Playwright;
// Playwright comes from ~/projects/textbee/web unless PLAYWRIGHT_FROM points to another package.json)
// Writes store/play/screenshots/{pl-PL,en-US}/NN-name.png, 1440×2560, max 8 per language.
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { createRequire } = require('node:module')
const repo = path.join(__dirname, '..', '..')
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || path.join(os.homedir(), 'projects/textbee/web/package.json'))('@playwright/test')
const uri = (file, type) => `data:${type};base64,${fs.readFileSync(path.join(repo, file)).toString('base64')}`
const font = name => uri(`node_modules/@expo-google-fonts/plus-jakarta-sans/${name}/PlusJakartaSans_${name}.ttf`, 'font/ttf')
const icon = uri('assets/images/icon.png', 'image/png')

const PAGE = { w: 1350, h: 2400, scale: 1440 / 1350 }
// Colours come from src/theme/colors.ts.
const themes = {
  dark: { bg: '#0a0712', accent: '#b57bff', glow: 'radial-gradient(#8b5cf699 0,#6d28d944 38%,#0a071200 68%)' },
  violet: { bg: 'linear-gradient(165deg,#8b4df5,#5b21b6 55%,#3b1478)', accent: '#fcd34d', glow: 'radial-gradient(#c084fc88 0,#a855f733 40%,#a855f700 68%)' },
  pink: { bg: 'linear-gradient(165deg,#e11d62,#a5155a 55%,#5b1048)', accent: '#ffd0e4', glow: 'radial-gradient(#ff7eb688 0,#ec489933 40%,#ec489900 68%)' },
}

// [capture, theme, tilt, PL title, PL subtitle, EN title, EN subtitle]. Captures use sample players only.
const boards = [
  ['start', 'dark', 0, 'Prawda czy|wyzwanie?', 'Zbierz ekipę, stwórz pokój i grajcie na jednym telefonie albo każdy na swoim.', 'Truth|or dare?', 'Gather your crew, create a room and play on one phone or each on your own.'],
  ['room', 'violet', -2, 'Cała ekipa.|Jeden telefon.', 'Dodaj graczy i podawajcie sobie telefon. Konto nie jest potrzebne.', 'The whole crew.|One phone.', 'Add the players and pass the phone around. No account needed.'],
  ['lucky', 'dark', 2, 'Kto teraz?|Los wybierze.', 'Karta wskazuje osobę, a ta wybiera: prawda czy wyzwanie.', 'Who’s next?|Luck decides.', 'The card points to a player, who picks truth or dare.'],
  ['truth', 'violet', -2, 'Odpowiadaj|szczerze.', 'Od lekkich i zabawnych pytań po takie, przy których robi się ciekawie.', 'Answer|honestly.', 'From light and funny questions to ones that get interesting.'],
  ['dare', 'pink', 2, 'Zrobisz to|w 45 sekund?', 'Włącz odliczanie i zobacz, kto da radę.', 'Can you do it|in 45 seconds?', 'Turn on the countdown and see who can handle it.'],
  ['cats', 'dark', -2, 'Ponad|5 tysięcy kart.', 'Classic na rozgrzewkę, Teen bez alkoholu i kategorie tylko dla dorosłych.', 'Over|5,000 cards.', 'Classic to warm up, alcohol-free Teen and adults-only categories.'],
  ['settings', 'violet', 2, 'Ty ustalasz,|jak mocno.', 'Suwakiem wybierasz poziom każdej kategorii, od łagodnego po pełny.', 'You set|the intensity.', 'A slider sets the level of each category, from mild to full.'],
  ['char', 'dark', -2, 'Wybierz|swoją postać.', 'Imię, awatar, kolor i możesz grać.', 'Pick|your character.', 'Name, avatar, color and you’re ready to play.'],
]
const css = `
@font-face{font-family:Jak;font-weight:800;src:url(${font('800ExtraBold')})}@font-face{font-family:Jak;font-weight:500;src:url(${font('500Medium')})}
*{box-sizing:border-box}
body{margin:0;width:${PAGE.w}px;height:${PAGE.h}px;overflow:hidden;color:#f8f5ff;font:500 47px/1.36 Jak,sans-serif;letter-spacing:-.5px;word-spacing:3px}
main{position:relative;z-index:2;padding:92px 92px 0}
.brand{display:flex;align-items:center;gap:24px;font-weight:800;font-size:52px;letter-spacing:-1.5px;height:84px}
.brand span{width:84px;height:84px;border-radius:21px;overflow:hidden;box-shadow:0 0 0 2px #ffffff2e}
.brand img{display:block;width:104px;margin:-10px}
h1{font-size:136px;line-height:1.08;letter-spacing:-4.5px;word-spacing:14px;margin:58px 0 30px;font-weight:800;white-space:nowrap}
p{text-wrap:balance;margin:0;max-width:1130px;opacity:.88}
.glow{position:absolute;left:50%;top:1000px;width:1800px;height:1800px;margin-left:-900px;border-radius:50%;filter:blur(40px)}
.stage{position:absolute;left:0;right:0;top:810px;display:flex;justify-content:center}
.ph{position:relative;width:706px;height:1538px;padding:16px;border-radius:92px;flex:none;background:linear-gradient(135deg,#8d8d92,#3c3c41 22%,#c9c9ce 50%,#3c3c41 78%,#8d8d92);
 box-shadow:inset 0 0 0 2px #ffffff44,0 3px 3px #0006,0 50px 80px -30px #000b,0 120px 160px -80px #000d}
.screen{position:absolute;inset:16px;overflow:hidden;border:10px solid #08080a;border-radius:78px;background:#07050f}
.screen>img{display:block;width:100%}
.cam{position:absolute;z-index:9;top:18px;left:50%;width:26px;height:26px;margin-left:-13px;border-radius:50%;background:#000;box-shadow:0 0 0 2px #ffffff12}
`
function layout ([capture, theme, tilt, plTitle, plText, enTitle, enText], l) {
  const [first, second] = (l === 'pl' ? plTitle : enTitle).split('|')
  const t = themes[theme]
  return `<!doctype html><meta charset="utf-8"><style>${css}body{background:${t.bg}}h1 span{color:${t.accent}}.glow{background:${t.glow}}</style>
<div class="glow"></div><main><div class="brand"><span><img src="${icon}"></span>Butelka</div><h1>${first}<br><span>${second}</span></h1><p>${l === 'pl' ? plText : enText}</p></main>
<div class="stage" style="transform:rotate(${tilt}deg)"><div class="ph"><div class="screen"><i class="cam"></i><img src="${uri(`store/play/captures/${l}-${capture}.png`, 'image/png')}"></div></div></div>`
}
async function shoot (page, board, l, file) {
  await page.setContent(layout(board, l))
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(el => el.decode()))
    const h = document.querySelector('h1')
    while (h.scrollWidth > h.clientWidth) h.style.fontSize = parseInt(getComputedStyle(h).fontSize) - 2 + 'px'
    if (document.querySelector('p').getBoundingClientRect().bottom + 30 > document.querySelector('.ph').getBoundingClientRect().top) throw Error('Copy overlaps the phone')
  })
  await page.screenshot({ path: file })
  // Google Play takes 24-bit PNG without alpha.
  execFileSync('magick', [file, '-alpha', 'off', '-resize', '1440x2560!', 'PNG24:' + file])
}
async function run () {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({ viewport: { width: PAGE.w, height: PAGE.h }, deviceScaleFactor: PAGE.scale })
    for (const [l, locale] of [['pl', 'pl-PL'], ['en', 'en-US']]) {
      const dir = path.join(__dirname, 'screenshots', locale)
      fs.rmSync(dir, { recursive: true, force: true })
      fs.mkdirSync(dir, { recursive: true })
      for (const [i, board] of boards.entries()) await shoot(page, board, l, path.join(dir, `0${i + 1}-${board[0]}.png`))
      const files = fs.readdirSync(dir).sort().map(name => path.join(dir, name))
      execFileSync('magick', ['montage', '-font', '/System/Library/Fonts/Supplemental/Arial.ttf', ...files, '-tile', '4x2', '-geometry', '450x800+6+6', '-background', '#2a2a2a', '-quality', '90', path.join(__dirname, `preview-${l}.jpg`)])
    }
  } finally { await browser.close() }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
