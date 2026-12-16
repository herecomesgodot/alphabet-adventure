// Word Train scenery and the park's miniature train button.
(function(root){
  'use strict';
  const AA=root.AA;
  const wheel=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r/20})">
    <circle r="20" fill="#243857"/><circle r="15" fill="#ff6961" stroke="#b82836" stroke-width="2"/>
    <g class="train-spokes" stroke="#aa293e" stroke-width="3">
      <path d="M-14 0H14 M0 -14V14 M-10 -10L10 10 M-10 10L10 -10"/>
      <circle r="7" fill="#ffc537" stroke="#ffe599"/>
    </g></g>`;
  const engine=`<svg viewBox="0 0 226 224" class="train-machine" aria-hidden="true">
    <defs>
      <linearGradient id="trainPaint" x2="0" y2="1">
        <stop stop-color="#78f2e9"/><stop offset=".22" stop-color="#12c9c8"/>
        <stop offset=".79" stop-color="#0499b0"/><stop offset="1" stop-color="#107798"/>
      </linearGradient>
      <linearGradient id="trainRed" x2="0" y2="1">
        <stop stop-color="#ff9275"/><stop offset=".5" stop-color="#fc493d"/><stop offset="1" stop-color="#b92140"/>
      </linearGradient>
    </defs>
    <path d="M30 159L4 201H71V158" fill="#ed3f3d" stroke="#8f3038" stroke-width="4" stroke-linejoin="round"/>
    <path d="M32 175L21 194M48 175L39 194" stroke="#ffca4b" stroke-width="6"/>
    <rect x="111" y="32" width="94" height="144" rx="12" fill="url(#trainPaint)" stroke="#126685" stroke-width="5"/>
    <rect x="121" y="48" width="74" height="75" rx="10" fill="#165078" stroke="#ffe99a" stroke-width="5"/>
    <path d="M108 44Q98 43 99 37Q107 9 155 9Q208 8 218 36Q220 44 213 44Z" fill="url(#trainRed)" stroke="#ae363c" stroke-width="4"/>
    <path d="M117 29Q128 18 163 18" stroke="#ffb289" stroke-width="6" stroke-linecap="round" fill="none"/>
    <path d="M46 116L39 63H74L66 116" fill="#293456" stroke="#134568" stroke-width="3"/>
    <rect x="29" y="49" width="54" height="22" rx="8" fill="url(#trainRed)" stroke="#bc3730" stroke-width="3"/>
    <rect x="37" y="72" width="38" height="8" rx="4" fill="#ffc737"/>
    <rect x="85" y="86" width="20" height="30" rx="10" fill="#ffb028"/>
    <rect x="17" y="102" width="119" height="67" rx="22" fill="url(#trainPaint)" stroke="#126283" stroke-width="4"/>
    <path d="M50 105V164M97 105V164" stroke="#ffce36" stroke-width="10"/>
    <rect x="28" y="110" width="85" height="6" rx="3" fill="#c1ffef" opacity=".75"/>
    <rect x="14" y="104" width="25" height="58" rx="13" fill="#335777" stroke="#27344a" stroke-width="4"/>
    <ellipse cx="16" cy="129" rx="12" ry="19" fill="#ffcc4b"/>
    <ellipse cx="13" cy="126" rx="7" ry="13" fill="#fff8ce"/>
    <rect x="14" y="158" width="205" height="23" rx="8" fill="url(#trainRed)" stroke="#aa2b36" stroke-width="4"/>
    <path d="M28 166H205" stroke="#ffaf6d" stroke-linecap="round" stroke-width="5"/>
    ${wheel(55,197,25)}${wheel(102,197,25)}${wheel(166,188,34)}
    <rect x="48" y="194" width="61" height="8" rx="4" fill="#cfe5eb" stroke="#1b5784" stroke-width="2"/>
  </svg>`;
  const wheels=`<svg viewBox="0 0 160 48" class="wagon-wheels" aria-hidden="true">
    <rect x="-5" width="170" height="17" y="0" rx="7" fill="#255170"/>
    ${wheel(31,25,22)}${wheel(129,25,22)}
  </svg>`;

  function hills(){
    const pine=(x,y,size,tint)=>`<g transform="translate(${x} ${y}) scale(${size})">
      <rect x="-5" y="-26" width="10" height="31" fill="#975830"/>
      <path d="M-27 -16 Q-33 -16 -28 -26 L-17 -49 H-22 Q-27 -49 -22 -58 L-5 -96 Q0 -104 5 -96 L22 -58 Q27 -49 22 -49 H17 L28 -26 Q33 -16 27 -16Z" fill="${tint}"/>
      <path d="M-26 -19Q0 -42 1 -93L24 -52H14L28 -18Z" fill="#12657b" opacity=".19"/>
    </g>`;
    const cloud=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path fill="#fffef1" d="M5 28Q-9 3 19 0C16 -25 52 -31 62 -13C87 -60 136 -42 138 -8Q161 -17 164 3Q192 5 185 27Q108 38 5 28Z"/></g>`;
    let trees='',flowers='';
    for(let j=0;j<27;j++){
      const x=j*41-14;
      trees+=pine(x,275+39*Math.sin(x*.013)+9*Math.cos(j),.47+.25*Math.sin(j*14),j%2?'#429f89':'#6bb980');
    }
    for(let j=0;j<48;j++){
      const x=j*4183%1000,y=333+Math.sin(j*17)*28;
      flowers+='<circle cx="'+x+'" cy="'+y+'" r="'+(j%3+1.4)+'" fill="'+(j%3?'#ffda4d':'#fffde6')+'"/>';
    }
    return `<svg class="train-country" viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true">
      <g class="rail-clouds">${cloud(31,128,.87)}${cloud(222,72,.56)}${cloud(758,102,.9)}${cloud(926,146,.57)}</g>
      <path fill="#86d4da" d="M0 235L115 135Q130 120 144 135L254 221L389 102L620 255L837 111Q848 104 860 116L1000 237V403H0Z"/>
      <path fill="#f4fff9" d="M83 163L115 135Q130 120 144 135L180 164L145 153L132 166L113 153Z M788 145L837 111Q848 104 860 116L903 153L867 140L852 158L834 139L821 151Z"/>
      <path fill="#5fbd97" d="M0 199Q94 168 263 252Q484 126 684 232Q860 162 1000 200V400H0Z"/>
      <path fill="#a8d857" d="M0 242Q132 301 364 226Q603 180 761 262Q851 290 1000 210V400H0Z"/>
      ${trees}
      <path fill="#8eca49" d="M0 264Q192 209 432 310Q612 384 1000 245V400H0Z"/>
      <path fill="#bae555" d="M0 309Q109 273 272 330Q450 368 653 316Q821 247 1000 311V400H0Z"/>
      ${flowers}
    </svg>`;
  }
  const star=`<svg viewBox="0 0 44 44" aria-hidden="true"><path stroke-linejoin="round" stroke-width="3" d="M22 3L28 15L41 17L32 26L34 40L22 34L10 40L12 26L3 17L16 15Z"/></svg>`;
  const gift=`<svg viewBox="0 0 150 150" class="present" aria-hidden="true">
    <rect x="14" y="48" width="122" height="96" rx="14" fill="var(--wrap-dark)"/>
    <rect x="14" y="48" width="122" height="88" rx="13" fill="var(--wrap)"/>
    <path d="M14 62H136V79Q75 88 14 79Z" fill="#6c202c" opacity=".17"/>
    <path d="M62 53H88V144H62Z" fill="#f39a23"/><path d="M62 53H88V136H62Z" fill="#ffe155"/>
    <path d="M25 87V111" stroke="#fff8" stroke-width="7" stroke-linecap="round"/>
    <rect x="6" y="37" width="138" height="34" rx="10" fill="var(--wrap-dark)"/>
    <rect x="6" y="35" width="138" height="28" rx="9" fill="var(--lid)"/>
    <path d="M61 35H89V71H61Z" fill="#ffcc30"/>
    <path d="M16 42H131" stroke="#fff9" stroke-width="5" stroke-linecap="round"/>
    <path d="M76 35C45 -17 11 25 72 35M74 35C105 -17 139 25 78 35" fill="#ffac30" stroke="#ffe465" stroke-width="10"/>
    <ellipse cx="75" cy="33" rx="13" ry="11" fill="#ffcc2b"/>
  </svg>`;
  function stage(){
    return `<div class="train-valley" aria-hidden="true">${hills()}</div>
    <div class="station-platform"></div><div class="train-line"></div>
    <div class="train-sign">
      <button type="button" class="train-picture"><span></span></button>
      <div class="train-stars" role="progressbar" aria-label="Words delivered" aria-valuemin="0" aria-valuenow="0" aria-valuemax="3">${star.repeat(3)}</div>
    </div>
    <div class="train-set">
      <div class="engine-body" aria-hidden="true">
        ${engine}<div class="driver"></div><div class="train-steam"><i></i><i></i><i></i></div>
      </div>
      <div class="train-hitch"></div><div class="train-cars"></div>
    </div>
    <div class="train-parcels"></div>`;
  }
  AA.station={stage,gift,wheels,engine};
})(self);
