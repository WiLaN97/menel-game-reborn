const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('public/index.html','utf8');
const css=fs.readFileSync('public/street-theme66.css','utf8');
const palette=Object.fromEntries([...css.matchAll(/--street-([\w-]+):\s*(#[\da-f]{6});/g)].map(m=>[m[1],m[2]]));
function lum(hex){return hex.slice(1).match(/../g).map((part,i)=>{const a=parseInt(part,16)/255;return (a<=.04045?a/12.92:((a+.055)/1.055)**2.4)*[.2126,.7152,.0722][i]}).reduce((a,b)=>a+b,0)}
function contrast(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
test('street theme loads after legacy stylesheet with fresh URL',()=>{assert.match(html,/style\.css\?v=65-combined"\s*><link rel="stylesheet" href="\/street-theme66\.css\?v=66"/);});
test('three formerly unreadable controls have actual labels and global paired button colors',()=>{const group=html.match(/<div class="retro56-links">(.*?)<\/div>/s)[1];for(const title of ['Gazeta miejska','Szpital i morale','Darmowe losowanie'])assert.ok(group.includes(title));assert.match(css,/#game button:not\(:is\([^)]*\)\),\s*\.auth button,\.auth-activation57 button\s*\{[^}]*background:var\(--street-metal\) !important;[^}]*color:var\(--street-text\) !important;/s);assert.match(css,/#game \.retro56-links button\s*\{[^}]*min-height:30px/);});
test('foreground and background palette meets WCAG AA for normal text',()=>{for(const [fg,bg] of [['text','metal'],['text','metal-hover'],['text','panel'],['muted','panel'],['muted','card-alt'],['accent-ink','accent'],['money','card-alt']])assert.ok(contrast(palette[fg],palette[bg])>=4.5,`${fg}/${bg}`);assert.ok(contrast('#bdb7aa','#32312b')>=4.5);});
test('special map and avatar controls are excluded from generic button styling',()=>{assert.match(css,/#game button:not\(:is\(\.home-brand,\.map-marker,\.avatar-choice,\.scrap-window,/);});
