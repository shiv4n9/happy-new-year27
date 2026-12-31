import { canvas, randomSeed, tau } from './art.js';
import { rink } from './minigames.js';

const illustrations = {
  sprint: `
    <circle cx="215" cy="79" r="54" fill="#ffbf83"/>
    <path d="M0 91 39 51 70 74 107 47 169 90l59-14 31 6 31-40 30 21v58H0Z" fill="#43327c"/>
    <path d="M0 62 67 98l44-9 45 11 71-12 34 5 59-39v72H0Z" fill="#201f59"/>
    <path d="M0 99h320v101H0Z" fill="#2164a6"/>
    <path d="m153 100-153 23v27Zm21 1 146 25v25Zm100 99-101-98 145 98Zm-238 0 119-99-89 99Z" fill="#63e0e2"/>
    <path d="M138 101 0 157v43h83l70-99Zm182 53-131-51 63 97h68Z" fill="#13377f"/>
    <path d="m101 200 42-55-60 18 44-30 22 5-55-33 80 27-17-12 59 17-9-19 31 24 58 5-37 7 52 46Z" fill="#acf9ed"/>
    <g class="cover-boat" transform="rotate(-12 166 130)">
      <path d="m64 127 39 41h105l35-24Z" fill="#171742"/>
      <path d="m64 115 171 21 14 17-136-9Z" fill="#fc6779"/>
      <path d="m64 115 44 32 134 11 9-9-136-10Z" fill="#fff3ba"/>
      <path d="m72 116 90-11 74 31Z" fill="#ffb67d"/>
      <path d="m137 115 24-32h22l14 40Z" fill="#141c4d"/>
      <path d="m141 114 21-25h13l-11 29Z" fill="#4cd6ec"/>
      <path d="m164 110 10-18h6l4 14Z" fill="#cefafd"/>
      <path d="m213 132 7-23h11l9 29Z" fill="#ea4c79"/>
      <path d="m133 154 75 7" stroke="#3fb9ef" stroke-width="3"/>
    </g>
    <path class="cover-glint" d="m79 29 7 18 19 1-15 12 5 19-16-11-16 11 5-19-15-12 19-1Z" fill="#ffeb87"/>`,
  rally: `
    <g transform="rotate(-18 160 95)">
      <rect x="53" y="-9" width="214" height="260" rx="16" fill="#171446" stroke="#c593ff" stroke-width="4"/>
      <path d="M55 102H265" stroke="#dabdff" stroke-dasharray="6 6" stroke-width="2"/>
      <circle cx="160" cy="102" r="52" stroke="#9d71fc" stroke-width="2" fill="none"/>
      <rect x="159" y="15" width="84" height="13" rx="6" fill="#ff5e9d" class="hot-light"/>
      <rect x="78" y="164" width="84" height="13" rx="6" fill="#47f6e6" class="cool-light"/>
      <path d="M93 155 191 85l17 26Z" fill="#ffb25e" opacity=".51"/>
      <path d="M93 155 202 92l4 13Z" fill="#ffd674"/>
      <circle cx="201" cy="98" r="20" fill="#ffdd8e" class="cover-glint"/>
      <circle cx="207" cy="92" r="8" fill="#fff9d6"/>
      <path d="m124 31 4 14 13 4-13 3-4 15-4-15-14-3 14-4Z" fill="#ffd5ef"/>
    </g>`,
  pairs: `
    <g transform="rotate(-22 115 140)">
      <rect x="62" y="41" width="104" height="129" rx="8" fill="#fff4d5"/>
      <rect x="69" y="48" width="90" height="96" rx="4" fill="#49337f"/>
      <circle cx="98" cy="84" r="19" fill="#ffd883"/>
      <path d="m69 128 17-30 14 18 24-34 35 53v9H69Z" fill="#c584ce"/>
      <path d="m69 119 16-9 29 23 45-27v38H69Z" fill="#644fbc"/>
    </g>
    <g transform="rotate(21 203 137)">
      <rect x="149" y="38" width="104" height="132" rx="8" fill="#ffd69e"/>
      <rect x="155" y="44" width="92" height="120" rx="5" fill="#175273"/>
      <rect x="164" y="53" width="74" height="102" rx="4" fill="none" stroke="#5edad7" stroke-width="2"/>
      <path d="m202 70 8 26 22 9-22 8-8 26-8-26-21-8 21-9Z" fill="#ffdf8e"/>
    </g>
    <g class="cover-photo">
      <rect x="103" y="23" width="111" height="142" rx="7" fill="#fff7e4"/>
      <rect x="111" y="31" width="95" height="101" rx="4" fill="#f69a96"/>
      <circle cx="160" cy="82" r="32" fill="#ffca7f"/>
      <path d="m111 91 17 8 30-3 30 10 18-10v36h-95Z" fill="#633e84"/>
      <path d="M158 106C149 99 126 85 126 71c0-16 20-21 32-7 12-14 32-9 32 7 0 14-24 28-32 35Z" fill="#ff3a70"/>
      <path d="M137 70q3-8 10-6" stroke-width="5" stroke="#ffddd6" stroke-linecap="round" fill="none"/>
      <path d="M139 148h39" stroke="#e5ac9b" stroke-width="5" stroke-linecap="round"/>
    </g>`
};

export function cover(kind) {
  return `<span class="game-cover ${kind}"><svg aria-hidden="true" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
    ${illustrations[kind]}
    <path d="m37 73 3 9 9 3-9 3-3 9-3-9-9-3 9-3Zm226-53 3 10 10 3-10 3-3 10-3-10-10-3 10-3Zm12 109 3 11 11 3-11 3-3 11-3-11-11-3 11-3Z" fill="#ffe6a6"/>
    <g fill="#fff5d0"><circle cx="28" cy="24" r="2"/><circle cx="63" cy="100" r="2"/><circle cx="239" cy="51" r="2"/><circle cx="294" cy="65" r="3"/><circle cx="115" cy="28" r="2"/></g>
    </svg></span>`;
}

const colors = ['#59ffe2', '#ff71a9'];
function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  ctx.fill();
}

function rinkSurface(w, h, who) {
  return canvas(w, h, ctx => {
    const tint = ctx.createLinearGradient(0, 0, 0, h);
    tint.addColorStop(0, colors[1 - who] + '40');
    tint.addColorStop(0.39, '#34226183');
    tint.addColorStop(0.58, '#26295e6b');
    tint.addColorStop(1, colors[who] + '40');
    ctx.fillStyle = '#0e1036';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, h);
    const rand = randomSeed(2713);
    for (let i = 0; i < 211; i++) disc(ctx, rand() * w, rand() * h, 0.6 + rand() * 1.47, '#fff0ff57');
    ctx.strokeStyle = '#c1acfe72';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 9]);
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.translate(w / 2, h / 2);
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.167, 0, tau);
    ctx.fillStyle = '#231648';
    ctx.fill();
    ctx.stroke();
    disc(ctx, 0, 0, 49, '#a784fb80');
    disc(ctx, 19, -14, 44, '#231648');
    ctx.fillStyle = '#edd5ffab';
    ctx.beginPath();
    ctx.moveTo(21, -26);
    ctx.lineTo(26, -8);
    ctx.lineTo(42, -2);
    ctx.lineTo(26, 3);
    ctx.lineTo(21, 19);
    ctx.lineTo(16, 3);
    ctx.lineTo(1, -2);
    ctx.lineTo(16, -8);
    ctx.fill();
    for (let i = 0; i < 2; i++) {
      const y = (who === i ? 1 : -1) * h / 2;
      ctx.strokeStyle = ctx.shadowColor = colors[i];
      ctx.shadowBlur = 19;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-w / 2, y);
      ctx.lineTo(w / 2, y);
      ctx.stroke();
      ctx.strokeStyle = colors[i] + '42';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, y, w * 0.264, 0, tau);
      ctx.stroke();
    }
  });
}

export function rallyPainter(board, who) {
  const ctx = board.getContext('2d');
  const { width: w, height: h } = board;
  const background = rinkSurface(w, h, who);
  const half = w * rink.paddle / 2;
  const radius = rink.radius * w;
  return (f, now) => {
    ctx.drawImage(background, 0, 0);
    ctx.save();
    f.paddles.forEach((pos, i) => {
      const x = pos * w;
      const y = i === who ? h * (1 - rink.goal) + radius : h * rink.goal - radius - 22;
      ctx.shadowColor = ctx.fillStyle = colors[i];
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.roundRect(x - half, y, half * 2, 22, 11);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffffbd';
      ctx.fillRect(x - half + 11, y + 5, half * 2 - 22, 3);
    });
    if (now >= f.serveAt) {
      const { x, y, vx, vy } = f.ball;
      const py = who === 0 ? y : 1 - y;
      const dir = who === 0 ? 1 : -1;
      ctx.shadowColor = '#ffb343';
      for (let i = 10; i > 0; i--) {
        ctx.globalAlpha = (11 - i) * 0.038;
        disc(ctx, (x - i * vx * 0.012) * w, (py - dir * i * vy * 0.012) * h, radius * (1 - i * 0.067), '#ffab47');
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 31;
      disc(ctx, x * w, py * h, radius, '#ffd979');
      disc(ctx, x * w, py * h, radius * 0.74, '#fffadb');
    }
    ctx.restore();
  };
}
