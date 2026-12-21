'use strict';
function icon(name) {
  const paths={
    music:'M9 17V5l11-2v12M9 9l11-2M9 17a3.5 2.7 0 1 1-7 0 3.5 2.7 0 1 1 7 0M20 15a3.5 2.7 0 1 1-7 0 3.5 2.7 0 1 1 7 0',
    volume:'M3 9h4l5-4v14l-5-4H3z M16 9a4.5 4.5 0 0 1 0 6 M19 6a9 9 0 0 1 0 12',
    snow:'M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4.5-.5L6 5.5M18 18.5l-1.5-4 4.5-.5M3 14l4.5.5L6 18.5M18 5.5l-1.5 4 4.5.5',
    sliders:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11 M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M10 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    reset:'M3 4v6h6 M4 10a8.4 8.4 0 1 1 1 7',
    down:'m6 9 6 6 6-6',right:'m9 6 6 6-6 6',
    expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
    calc:'M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2ZM8 7h8m-8 5h.1m4 0h.1m4 0h.1M8 17h.1m4 0h.1m4 0h.1',
    target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v5m0 10v5M2 12h5m10 0h5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    circuit:'M4 8a2 2 0 1 1 0-4 2 2 0 1 1 0 4Zm16 12a2 2 0 1 1 0-4 2 2 0 1 1 0 4ZM6 6h6v12h6M6 18h2m8-12h2',
    book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    pause:'M8 5v14M16 5v14',play:'M6 4v16l13-8z',
    curve:'M3 3v18h18M6 17Q17 17 20 4M6 6l13 11',
    line:'M3 3v18h18M7 6l4 4m4 4 4 4M15 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    close:'M6 6l12 12M18 6 6 18', info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5M12 7h.01',
    check:'m5 12 5 5 9-10', alert:'M12 7v6m0 4h.01M12 2 1 21h22Z',
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${name==='pause'?3:1.8}"><path d="${paths[name]}"/></svg>`;
}
// The thumbnail and the schematic share the same N-channel symbol.
// Insulated gate for MOS, interrupted channel only for enhancement.
function symbol(device) {
  const j=device==='JFET', e=device==='e-MOSFET';
  return `<g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12-39V-20H0 M12 39V20H0 M-38 0H${j?-1:-9}"/>
    <path stroke-width="4" d="${e?'M0-24v9M0-5v10M0 15v9':'M0-24v48'}"/>
    ${j?'': '<path d="M-9-21V21M0 0H21V20H12"/>'}
    <path stroke="none" fill="currentColor" d="${j?'M-1 0-14-6V6Z':'M2 0 15-6V6Z'}"/>
  </g>`;
}
// Geometric garland. Repeated pine needles, faceted ornaments and six-fold stars.
function garland() {
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const snow=seq(6,i=>`<path transform="rotate(${i*60})" d="M0 0V-10M-3-8 0-5 3-8"/>`);
  const sprig=`<g id="sprig"><path d="M0 0Q25 4 66-1" stroke="#947143" fill="none"/>
    ${seq(23,i=>`<path d="M${i*2.6} 1 l${11+4*Math.sin(i)} -${4+6*Math.sin(i*.14)} M${i*2.6} 1 l13 ${5+6*Math.sin(i*.13)}" stroke="${['#418678','#205349','#58917b','#143e37'][i%4]}" stroke-width="1.6" stroke-linecap="round"/>`)}
  </g>`;
  const branch=`<g id="branch">${seq(10,i=>`<use href="#sprig" transform="translate(${i*21} ${-6+14*Math.sin(i*.32)}) rotate(${i%2?39-i*2:7-i*2})"/>`)}</g>`;
  const bulbs=[[75,20,11,1],[142,45,16,0],[209,19,9,1],[280,31,14,0],[356,47,18,0],[428,27,10,1],[509,37,15,0],[565,18,9,1]];
  return `<svg viewBox="0 0 640 80" width="100%" height="100%" preserveAspectRatio="xMidYMin meet">
    <defs>
      <radialGradient id="ruby" cx=".32" cy=".23" r=".8"><stop stop-color="#ff8e80"/><stop offset=".26" stop-color="#f52c3c"/><stop offset=".81" stop-color="#760319"/><stop offset="1" stop-color="#d1263e"/></radialGradient>
      <radialGradient id="gilt" cx=".3" cy=".25" r=".83"><stop stop-color="#fffcd5"/><stop offset=".5" stop-color="#efba67"/><stop offset=".85" stop-color="#97612f"/><stop offset="1" stop-color="#ffd382"/></radialGradient>
      <radialGradient id="light"><stop stop-color="#fffbd4"/><stop offset=".18" stop-color="#ffca65"/><stop offset="1" stop-color="#ff8a25" stop-opacity="0"/></radialGradient>
      ${sprig}${branch}
    </defs>
    <use href="#branch" transform="translate(320 -4) scale(-1 1)"/><use href="#branch" transform="translate(320 -4)"/>
    <path d="M22-8Q135 48 240 10T435 9T618-8" fill="none" stroke="#b98044"/>
    ${bulbs.map(([x,y,r,g])=>`<g transform="translate(${x} ${y})">
      <path d="M0 0V-60" stroke="#c4985f"/><rect x="-4" width="8" height="5" rx="1" y="${-r-4}" fill="#dbac66"/>
      <circle r="${r}" fill="url(#${g?'gilt':'ruby'})"/>
      ${g?'':`<g stroke="#fff1cd" stroke-width="1.25" fill="none" transform="rotate(12) scale(${r/14})">${snow}</g>`}
    </g>`).join('')}
    ${seq(24,i=>`<g class="lamp" style="animation-delay:-${(i%7)*.47}s" transform="translate(${85+i*20} ${9+Math.sin(i*4)*5+i%3*4})"><circle r="8" fill="url(#light)"/><circle r="1.5" fill="#fff6df"/></g>`)}
    ${seq(12,i=>`<path transform="translate(${27+i*52} ${36+21*Math.sin(i*5.5)}) scale(${.4+i%3*.25})" fill="#ffe0a3" d="M0-7 1-1 6 0 1 1 0 7-1 1-6 0-1-1Z"/>`)}
  </svg>`;
}
