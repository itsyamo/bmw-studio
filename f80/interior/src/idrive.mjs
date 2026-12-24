// A hand-drawn, static iDrive 6 home screen for the existing display UV.
// No album art, live device data, tile imagery or mapping service.
import {createRequire} from 'node:module'
const sharp=createRequire(new URL('../../../e46/s54-engine/package.json',import.meta.url))('sharp')
const txt=(x,y,s,t,c='#e0edf6',w=400)=>`<text x="${x}" y="${y}" fill="${c}" font-size="${s}" font-weight="${w}" font-family="Arial, sans-serif">${t}</text>`
export async function idrive(file){
  const panels=['Media/Radio','Communication','Navigation'].map((label,i)=>`
  <g transform="translate(${51+454*i},77)"><rect width="423" height="449" fill="url(#pane)" stroke="#46627c" stroke-width="2" rx="4"/>
   <rect width="423" height="78" fill="url(#${i===0?'selected':'bar'})" rx="4"/>
   <path d="M0 78H423" fill="none" stroke="${i===0?'#f74c3b':'#52687c'}" stroke-width="2"/>
   <g transform="translate(37 39)" stroke="#f1f8fe" fill="#f1f8fe" stroke-linejoin="round">
   ${[
    '<path d="M-10 -10L15 -19V11C-3 24 -5 6 10 7V-10L-5 -5V15C-22 28 -25 10 -10 11Z"/>',
    '<path d="M-15 -16L-8 -20L0 -9L-6 -3Q-3 7 5 9L12 2L22 11L16 17Q8 24 -6 10Q-22 -7 -15 -16" fill="none" stroke-width="4"/>',
    '<path d="M-10 20L-19 -16Q-6 -23 1 -19T19 -18L23 0Q11 5 4 1T-15 1M-12 -14L-9 -3L-1 -6L-3 -15M3 -13L14 -16L16 -6L4 -4Z" fill="none" stroke-width="3.5"/>'
   ][i]}
   </g>${txt(71,51,34,label,'#edf6fd',500)}</g>`).join('')
  const roads=Array.from({length:14},(_,i)=>{
    const v=i*29-60
    return `<path d="M-52 ${v}L480 ${v+123}M${i*41} -22L${i*41-144} 400" stroke="#244e65" stroke-width="2.5" fill="none"/>`
  }).join('')
  const img=`<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="564" viewBox="0 0 1440 564">
    <defs>
    <linearGradient id="selected" x2="0" y2="1"><stop stop-color="#4b0807"/><stop offset=".78" stop-color="#9d2118"/><stop offset="1" stop-color="#df3725"/></linearGradient>
    <linearGradient id="bar" x2="0" y2="1"><stop stop-color="#102838"/><stop offset="1" stop-color="#040e17"/></linearGradient>
    <linearGradient id="pane" x2="0" y2="1"><stop stop-color="#02050a"/><stop offset=".31" stop-color="#0b1721"/><stop offset=".52" stop-color="#192f3d"/><stop offset=".605" stop-color="#090f14"/><stop offset="1" stop-color="#04080b"/></linearGradient>
    <linearGradient id="glint" x2="0" y2="1"><stop stop-color="#97b6c6"/><stop offset=".25" stop-color="#162c3d"/><stop offset=".84" stop-color="#06090b"/><stop offset="1" stop-color="#678196"/></linearGradient>
    <radialGradient id="speaker"><stop stop-color="#455965"/><stop offset=".45" stop-color="#101c24"/><stop offset=".78" stop-color="#02070b"/><stop offset=".92" stop-color="#2c485d"/><stop offset="1" stop-color="#010407"/></radialGradient>
    <clipPath id="map"><rect width="421" height="367"/></clipPath>
    </defs>
    <rect width="1440" height="564" fill="#020609"/>
    <path d="M0 301H1440" stroke="#58748c" stroke-width="2"/>
    ${panels}
    <g fill="none" stroke="#93adb9" stroke-width="4"><path d="M102 192H145V216H102ZM102 192L132 178M112 202H126M112 211H126"/><circle cx="136" cy="204" r="4"/></g>
    ${txt(163,218,36,'FM')+txt(164,267,31,'98.7 MHz','#b6cdd8')}
    <g transform="translate(173 304)"><rect width="181" height="176" fill="#050a0e" stroke="#50657a" stroke-width="3"/>
    <rect x="56" y="18" width="70" height="138" fill="url(#glint)" stroke="#5b829b" rx="4"/>
    <circle cx="91" cy="59" r="20" fill="url(#speaker)"/><circle cx="91" cy="116" r="30" fill="url(#speaker)"/></g>
    ${txt(573,331,131,'24')+txt(733,267,32,'December')+txt(733,316,30,'2026','#adc3d3')+txt(566,470,25,'No phone connected','#adc3d3')}
    <g transform="translate(960 157)" clip-path="url(#map)"><rect width="421" height="367" fill="#102e42"/>
    <path d="M246 2L304 109L430 156V-20Z" fill="#174344"/>${roads}
    <path d="M-23 325L208 174L337 -15M-51 91L193 154L432 215M-93 386L208 285L346 272L489 308" fill="none" stroke="#799aad" stroke-width="8"/>
    <path d="M-24 145L95 194L213 227L321 185L455 36" fill="none" stroke="#629fc3" stroke-width="10"/>
    <path d="M-15 327L196 222L321 185L455 36" fill="none" stroke="#20acff" stroke-width="6"/>
    ${txt(19,66,20,'North St')+txt(176,121,19,'Mill Creek Rd')+txt(223,334,20,'Parkside Dr')}
    <ellipse cx="201" cy="234" rx="54" ry="29" fill="#05101a" stroke="#b8d5ea" stroke-width="6"/>
    <path d="M202 206L174 248L202 238L231 248Z" fill="#fa601e" stroke="#eeece4" stroke-width="3"/>
    </g>
    <path d="M1397 262L1412 295L1397 328" fill="none" stroke="#de331d" stroke-width="8"/>
    ${txt(1166,54,28,'FM  98.7    10:24','#aec3d1')}
  </svg>`
  await sharp(Buffer.from(img)).webp({quality:98,smartSubsample:true}).toFile(file)
}
