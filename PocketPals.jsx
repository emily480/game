import { useState, useEffect, useRef, useCallback } from "react";

const clamp = (v) => Math.min(100, Math.max(0, v));

const EVOLUTION_STAGES = [
  { name:"Baby",  minLevel:1,  scale:0.68, badge:"🥚", color:"#FFD6A5" },
  { name:"Teen",  minLevel:5,  scale:0.84, badge:"🌱", color:"#86EFAC" },
  { name:"Adult", minLevel:10, scale:1.00, badge:"✨", color:"#FCD34D" },
  { name:"Elder", minLevel:20, scale:1.10, badge:"👑", color:"#C084FC" },
];
const getStage = (level) => [...EVOLUTION_STAGES].reverse().find(s => level >= s.minLevel) || EVOLUTION_STAGES[0];

const MOODS = {
  ecstatic: { label:"Ecstatic!",  emoji:"🤩", color:"#FCD34D", bg:"#FCD34D15", trigger: s => s.happiness>85&&s.energy>70 },
  happy:    { label:"Happy~",     emoji:"😊", color:"#86EFAC", bg:"#86EFAC15", trigger: s => s.happiness>60 },
  content:  { label:"Content",    emoji:"😌", color:"#93C5FD", bg:"#93C5FD15", trigger: s => s.happiness>40&&s.hunger>40 },
  hungry:   { label:"Hungry!",    emoji:"😤", color:"#FB923C", bg:"#FB923C15", trigger: s => s.hunger<25 },
  tired:    { label:"Sleepy...",  emoji:"😴", color:"#A5B4FC", bg:"#A5B4FC15", trigger: s => s.energy<25 },
  sick:     { label:"Not well",   emoji:"🤒", color:"#6EE7B7", bg:"#6EE7B715", trigger: s => s.health<30 },
  sad:      { label:"Sad...",     emoji:"😢", color:"#BAE6FD", bg:"#BAE6FD15", trigger: s => s.happiness<30 },
  grumpy:   { label:"Grumpy!",    emoji:"😠", color:"#FCA5A5", bg:"#FCA5A515", trigger: s => s.happiness<20&&s.hunger<30 },
};
const getMood = (stats) => { for (const [k,m] of Object.entries(MOODS)) if (m.trigger(stats)) return {key:k,...m}; return {key:"content",...MOODS.content}; };

const SHOP_ITEMS = [
  { id:"apple",  name:"Apple",         emoji:"🍎", price:5,  effect:{hunger:20},              cat:"food", desc:"Fresh & healthy" },
  { id:"burger", name:"Burger",        emoji:"🍔", price:12, effect:{hunger:50},              cat:"food", desc:"Super filling!" },
  { id:"cake",   name:"Cake",          emoji:"🎂", price:20, effect:{hunger:30,happiness:20}, cat:"food", desc:"Sweet delight" },
  { id:"sushi",  name:"Sushi",         emoji:"🍣", price:18, effect:{hunger:40,health:10},    cat:"food", desc:"Healthy & tasty" },
  { id:"ball",   name:"Ball",          emoji:"⚽", price:15, effect:{happiness:30},           cat:"toy",  desc:"Great for play" },
  { id:"teddy",  name:"Teddy",         emoji:"🧸", price:25, effect:{happiness:40,energy:10}, cat:"toy",  desc:"Warm & cuddly" },
  { id:"puzzle", name:"Puzzle",        emoji:"🧩", price:22, effect:{happiness:25},           cat:"toy",  desc:"Mental fun" },
  { id:"guitar", name:"Guitar",        emoji:"🎸", price:30, effect:{happiness:50},           cat:"toy",  desc:"Rock out!" },
  { id:"meds",   name:"Medicine",      emoji:"💊", price:30, effect:{health:40},              cat:"care", desc:"Restores health" },
  { id:"soap",   name:"Shampoo",       emoji:"🧴", price:10, effect:{happiness:15,health:10}, cat:"care", desc:"Clean & fresh" },
  { id:"bed",    name:"Cozy Bed",      emoji:"🛏️", price:40, effect:{energy:50},             cat:"care", desc:"Deep rest" },
  { id:"vit",    name:"Vitamins",      emoji:"🌟", price:35, effect:{health:25,energy:20},    cat:"care", desc:"Full boost" },
  { id:"f_tv",       name:"Big TV",         emoji:"📺", price:60, effect:{happiness:15},         cat:"home", desc:"Movie nights!",   furniture:true },
  { id:"f_chair",    name:"Armchair",       emoji:"🪑", price:45, effect:{energy:10},            cat:"home", desc:"Super comfy",     furniture:true },
  { id:"f_blanket",  name:"Fluffy Blanket", emoji:"🛋️", price:35, effect:{energy:8,happiness:8}, cat:"home", desc:"So warm & cozy", furniture:true },
  { id:"f_picture",  name:"Wall Painting",  emoji:"🖼️", price:40, effect:{happiness:12},         cat:"home", desc:"Beautiful art",   furniture:true },
  { id:"f_lamp",     name:"Floor Lamp",     emoji:"💡", price:25, effect:{happiness:8},           cat:"home", desc:"Warm cozy glow",  furniture:true },
  { id:"f_plant",    name:"Potted Plant",   emoji:"🪴", price:20, effect:{health:10},             cat:"home", desc:"Fresh clean air",  furniture:true },
  { id:"f_clock",    name:"Wall Clock",     emoji:"🕐", price:30, effect:{happiness:6},           cat:"home", desc:"Stylish tick",    furniture:true },
  { id:"f_fishtank", name:"Fish Tank",      emoji:"🐠", price:80, effect:{happiness:20,health:5}, cat:"home", desc:"So mesmerising!", furniture:true },
  // ── Clothes ──
  { id:"c_bow",      name:"Big Pink Bow",   emoji:"🎀", price:20,  effect:{happiness:8},           cat:"outfit", desc:"So cute & girly!",  outfit:true, slot:"hat" },
  { id:"c_crown",    name:"Glitter Crown",  emoji:"👑", price:45,  effect:{happiness:15},          cat:"outfit", desc:"Royally adorable",   outfit:true, slot:"hat" },
  { id:"c_cap",      name:"Star Cap",       emoji:"🧢", price:25,  effect:{happiness:10},          cat:"outfit", desc:"Sporty & cool",      outfit:true, slot:"hat" },
  { id:"c_tophat",   name:"Top Hat",        emoji:"🎩", price:35,  effect:{happiness:12},          cat:"outfit", desc:"Very distinguished",  outfit:true, slot:"hat" },
  { id:"c_scarf",    name:"Cozy Scarf",     emoji:"🧣", price:30,  effect:{happiness:10,health:5}, cat:"outfit", desc:"Warm & snuggly",     outfit:true, slot:"neck" },
  { id:"c_tie",      name:"Cute Tie",       emoji:"👔", price:22,  effect:{happiness:8},           cat:"outfit", desc:"Looking sharp!",     outfit:true, slot:"neck" },
  { id:"c_necklace", name:"Heart Necklace", emoji:"📿", price:28,  effect:{happiness:10},          cat:"outfit", desc:"Pretty & sweet",     outfit:true, slot:"neck" },
  { id:"c_dress",    name:"Frilly Dress",   emoji:"👗", price:55,  effect:{happiness:20},          cat:"outfit", desc:"Twirl-worthy!",      outfit:true, slot:"body" },
  { id:"c_jacket",   name:"Cool Jacket",    emoji:"🧥", price:50,  effect:{happiness:18},          cat:"outfit", desc:"Street style vibes", outfit:true, slot:"body" },
  { id:"c_overalls", name:"Overalls",       emoji:"👕", price:40,  effect:{happiness:14},          cat:"outfit", desc:"Chill & comfy",      outfit:true, slot:"body" },
  { id:"c_glasses",  name:"Heart Glasses",  emoji:"🕶️", price:18,  effect:{happiness:7},           cat:"outfit", desc:"Total fashionista",  outfit:true, slot:"face" },
  { id:"c_mask",     name:"Cat Mask",       emoji:"🎭", price:15,  effect:{happiness:6},           cat:"outfit", desc:"Mystery mode on",   outfit:true, slot:"face" },
];

const xpForLevel = (l) => Math.floor(100 * Math.pow(1.35, l-1));
const addXP = (xp, level, amt) => {
  let x=xp+amt, l=level; const oldS=getStage(l);
  while (x>=xpForLevel(l)){x-=xpForLevel(l);l++;}
  const newS=getStage(l);
  return {xp:x,level:l,evolved:newS.name!==oldS.name,newStage:newS};
};


// ── PET SVGs — Sanrio style ───────────────────────────────────────
// Hallmarks: huge round head, tiny body, flat pastel fills,
// bold 2.5px black outlines, beady dot eyes, signature accessories

function Cat({ activity, size, stage }) {
  const sc = stage?.scale||1;
  const happy  = activity==="playing"||activity==="eating";
  const sleep  = activity==="sleeping";
  const bath   = activity==="bathing";
  const stageName = stage?.name || "Baby";
  const elder  = stageName==="Elder";
  const isAdult= stageName==="Adult"||elder;
  const isTeen = stageName==="Teen";
  const isBaby = stageName==="Baby";
  const OL = "#1A1008";

  // Per-stage palette
  // Baby:  pale pink-white, tiny body, huge head, stubby limbs, tiny nub tail
  // Teen:  peach/salmon, lanky, longer tail, tabby stripe begins
  // Adult: rich pink, full Sanrio proportions, bow, defined tail curve
  // Elder: dusty rose/grey muzzle tinge, white ear tips, silver whiskers
  const pal = isBaby  ? {body:"#FFF0F8", belly:"#FFFAFC", ear:"#FFCCE0", earI:"#FFB0C8", tail:"#FFCCE0", cheek:"#FFB0C8", nose:"#F080A0", shadow:"rgba(255,180,200,0.3)"}
            : isTeen  ? {body:"#FFD8EC", belly:"#FFF0F8", ear:"#FFC0D8", earI:"#FF9AB8", tail:"#FFC0D8", cheek:"#FF90B0", nose:"#E06090", shadow:"rgba(240,150,180,0.32)"}
            : elder   ? {body:"#E8C8D8", belly:"#F5E8F0", ear:"#D8B0C8", earI:"#C890B0", tail:"#D8B0C8", cheek:"#D0A0B8", nose:"#C07090", shadow:"rgba(200,140,170,0.35)"}
                      : {body:"#FFE0EC", belly:"#FFF4F8", ear:"#FFCCE0", earI:"#FFB0C8", tail:"#FFCCE0", cheek:"#FFB0C8", nose:"#F080A0", shadow:"rgba(255,160,190,0.35)"};

  // Shape params per stage
  const headR  = isBaby?31:isTeen?29:27;
  const headCy = isBaby?47:isTeen?46:44;
  const bodyRx = isBaby?17:isTeen?19:20;
  const bodyRy = isBaby?14:isTeen?16:17;
  const eyeR   = isBaby?7:happy?4.5:5.5;

  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <defs>
        <radialGradient id="cgH" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor={isBaby?"#FFF8FC":isTeen?"#FFF0F5":elder?"#F5EEF2":"#FFF0F5"}/>
          <stop offset="100%" stopColor={pal.body}/>
        </radialGradient>
        <filter id="cgDrop"><feDropShadow dx="0" dy="3" stdDeviation="2" floodColor={pal.shadow}/></filter>
      </defs>

      {elder && <>
        <circle cx="50" cy="48" r="46" fill="none" stroke="#E879F9" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.6"/>
        <circle cx="50" cy="48" r="43" fill="none" stroke="#F0ABFC" strokeWidth="0.8" opacity="0.4"/>
      </>}
      <ellipse cx="50" cy="97" rx="19" ry="3" fill={pal.shadow}/>

      <g transform={`translate(50,50) scale(${sc}) translate(-50,-50)`} filter="url(#cgDrop)">

        {/* ── TAIL — stage-dependent ── */}
        <g>
          <animateTransform attributeName="transform" type="rotate"
            values={sleep?"0 60 84":`0 60 84;${elder?10:isAdult?14:isTeen?12:8} 60 84;${elder?-10:isAdult?-14:isTeen?-12:-8} 60 84;0 60 84`}
            dur={happy?(elder?"1s":isAdult?"0.7s":"0.85s"):(elder?"3.2s":"2.8s")}
            repeatCount="indefinite" calcMode="spline"
            keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"/>
          {isBaby && <>
            {/* Tiny stubby upright tail */}
            <ellipse cx="62" cy="81" rx="5" ry="7" fill={pal.tail} stroke={OL} strokeWidth="2" transform="rotate(20,62,81)"/>
            <ellipse cx="62" cy="79" rx="3" ry="4.5" fill={pal.belly} transform="rotate(20,62,79)"/>
          </>}
          {isTeen && <>
            {/* Thin whippy tail */}
            <path d="M61 85 Q75 75 76 62 Q77 52 70 50" stroke={OL} strokeWidth="2.5" strokeLinecap="round" fill="none"/>
            <path d="M61 85 Q75 75 76 62 Q77 52 70 50" stroke={pal.tail} strokeWidth="1" strokeLinecap="round" fill="none"/>
          </>}
          {isAdult && !elder && <>
            <path d="M60 84 Q80 76 82 62 Q84 50 75 48" stroke={OL} strokeWidth="3" strokeLinecap="round" fill="none"/>
            <path d="M60 84 Q80 76 82 62 Q84 50 75 48" stroke={pal.tail} strokeWidth="1.2" strokeLinecap="round" fill="none"/>
          </>}
          {elder && <>
            {/* Droopier tail with white fluffy tip */}
            <path d="M60 85 Q78 78 80 66 Q82 56 75 53" stroke={OL} strokeWidth="3" strokeLinecap="round" fill="none"/>
            <path d="M60 85 Q78 78 80 66 Q82 56 75 53" stroke={pal.tail} strokeWidth="1.2" strokeLinecap="round" fill="none"/>
            <circle cx="75" cy="53" r="5" fill="white" stroke={OL} strokeWidth="1.5"/>
            <circle cx="75" cy="53" r="3" fill="#F0E8F0"/>
          </>}
        </g>

        {/* ── BODY ── */}
        <ellipse cx="50" cy="80" rx={bodyRx} ry={bodyRy} fill={pal.body} stroke={OL} strokeWidth="2.5"/>
        <ellipse cx="50" cy={80+bodyRy*0.22} rx={bodyRx*0.62} ry={bodyRy*0.62} fill={pal.belly} stroke={OL} strokeWidth="1.2" opacity="0.9"/>

        {/* Teen: tabby stripe hints on body */}
        {isTeen && <>
          <path d="M40,74 Q50,71 60,74" stroke={pal.ear} strokeWidth="1.5" fill="none" opacity="0.45"/>
          <path d="M42,78 Q50,76 58,78" stroke={pal.ear} strokeWidth="1.2" fill="none" opacity="0.3"/>
        </>}
        {/* Elder: subtle grey tinge patches */}
        {elder && <>
          <ellipse cx="44" cy="77" rx="5" ry="3.5" fill="#C8A8B8" opacity="0.25"/>
          <ellipse cx="56" cy="82" rx="4" ry="3" fill="#C8A8B8" opacity="0.2"/>
        </>}

        {/* ── LEGS ── */}
        {isBaby && <>
          {/* Round stumpy paws */}
          <ellipse cx="39" cy="92" rx="10" ry="6" fill={pal.body} stroke={OL} strokeWidth="2"/>
          <ellipse cx="61" cy="92" rx="10" ry="6" fill={pal.body} stroke={OL} strokeWidth="2"/>
          {/* Toe bumps */}
          {[36,39,42].map((x,i)=><circle key={i} cx={x} cy="96" r="2" fill={pal.ear} stroke={OL} strokeWidth="0.8"/>)}
          {[58,61,64].map((x,i)=><circle key={i} cx={x} cy="96" r="2" fill={pal.ear} stroke={OL} strokeWidth="0.8"/>)}
        </>}
        {isTeen && <>
          {/* Slightly longer paws */}
          <ellipse cx="39" cy="93" rx="9" ry="5.5" fill={pal.body} stroke={OL} strokeWidth="2"/>
          <ellipse cx="61" cy="93" rx="9" ry="5.5" fill={pal.body} stroke={OL} strokeWidth="2"/>
          {[36,39,42].map((x,i)=><line key={i} x1={x} y1="95" x2={x} y2="97" stroke={OL} strokeWidth="1.2" strokeLinecap="round"/>)}
          {[58,61,64].map((x,i)=><line key={i} x1={x} y1="95" x2={x} y2="97" stroke={OL} strokeWidth="1.2" strokeLinecap="round"/>)}
        </>}
        {isAdult && <>
          <ellipse cx="39" cy="93" rx="8" ry="5" fill={pal.ear} stroke={OL} strokeWidth="2"/>
          <ellipse cx="61" cy="93" rx="8" ry="5" fill={pal.ear} stroke={OL} strokeWidth="2"/>
          {[36,39,42].map((x,i)=><line key={i} x1={x} y1="95" x2={x} y2="97" stroke={OL} strokeWidth="1.2" strokeLinecap="round"/>)}
          {[58,61,64].map((x,i)=><line key={i} x1={x} y1="95" x2={x} y2="97" stroke={OL} strokeWidth="1.2" strokeLinecap="round"/>)}
        </>}

        {/* ── ARMS ── */}
        {bath
          ? <><ellipse cx="27" cy="77" rx="8" ry="5" fill={pal.ear} stroke={OL} strokeWidth="2" transform="rotate(-40,27,77)"/>
               <ellipse cx="73" cy="77" rx="8" ry="5" fill={pal.ear} stroke={OL} strokeWidth="2" transform="rotate(40,73,77)"/></>
          : <g>
              <ellipse cx={isBaby?33:32} cy="82" rx={isBaby?8:7} ry={isBaby?5.5:4.5} fill={pal.ear} stroke={OL} strokeWidth="2" transform={`rotate(-20,${isBaby?33:32},82)`}>
                {happy && <animateTransform attributeName="transform" type="rotate" additive="sum"
                  values={`-20 ${isBaby?33:32} 82;-35 ${isBaby?33:32} 82;-20 ${isBaby?33:32} 82`} dur={isBaby?"0.65s":"0.5s"} repeatCount="indefinite"/>}
              </ellipse>
              <ellipse cx={isBaby?67:68} cy="82" rx={isBaby?8:7} ry={isBaby?5.5:4.5} fill={pal.ear} stroke={OL} strokeWidth="2" transform={`rotate(20,${isBaby?67:68},82)`}>
                {happy && <animateTransform attributeName="transform" type="rotate" additive="sum"
                  values={`20 ${isBaby?67:68} 82;35 ${isBaby?67:68} 82;20 ${isBaby?67:68} 82`} dur={isBaby?"0.65s":"0.5s"} repeatCount="indefinite" begin="0.25s"/>}
              </ellipse>
            </g>
        }

        {/* ── EARS — stage shapes ── */}
        {isBaby && <>
          {/* Tiny round ears, almost circular */}
          <ellipse cx="28" cy="34" rx="9" ry="10" fill={pal.ear} stroke={OL} strokeWidth="2.5"/>
          <ellipse cx="72" cy="34" rx="9" ry="10" fill={pal.ear} stroke={OL} strokeWidth="2.5"/>
          <ellipse cx="28" cy="35" rx="5.5" ry="6.5" fill={pal.earI}/>
          <ellipse cx="72" cy="35" rx="5.5" ry="6.5" fill={pal.earI}/>
        </>}
        {isTeen && <>
          {/* Growing pointed ears */}
          <g>
            {!sleep && <animateTransform attributeName="transform" type="rotate"
              values="0 30 30;-5 30 30;3 30 30;0 30 30" dur="3.2s" repeatCount="indefinite"/>}
            <polygon points="24,36 18,14 38,28" fill={pal.ear} stroke={OL} strokeWidth="2.5" strokeLinejoin="round"/>
            <polygon points="26,35 22,18 36,27" fill={pal.earI}/>
          </g>
          <g>
            {!sleep && <animateTransform attributeName="transform" type="rotate"
              values="0 70 30;5 70 30;-3 70 30;0 70 30" dur="3.2s" repeatCount="indefinite" begin="0.2s"/>}
            <polygon points="76,36 82,14 62,28" fill={pal.ear} stroke={OL} strokeWidth="2.5" strokeLinejoin="round"/>
            <polygon points="74,35 78,18 64,27" fill={pal.earI}/>
          </g>
        </>}
        {isAdult && !elder && <>
          <g>
            {!sleep && <animateTransform attributeName="transform" type="rotate"
              values="0 33 30;0 33 30;0 33 30;-6 33 30;6 33 30;0 33 30" dur="3.5s" repeatCount="indefinite"/>}
            <polygon points="26,34 20,12 40,28" fill={pal.ear} stroke={OL} strokeWidth="2.5" strokeLinejoin="round"/>
            <polygon points="28,33 23,16 38,27" fill={pal.earI}/>
          </g>
          <g>
            {!sleep && <animateTransform attributeName="transform" type="rotate"
              values="0 67 30;0 67 30;0 67 30;6 67 30;-6 67 30;0 67 30" dur="3.5s" repeatCount="indefinite" begin="0.2s"/>}
            <polygon points="74,34 80,12 60,28" fill={pal.ear} stroke={OL} strokeWidth="2.5" strokeLinejoin="round"/>
            <polygon points="72,33 77,16 62,27" fill={pal.earI}/>
          </g>
        </>}
        {elder && <>
          {/* Wide ears with white inner & drooped slightly */}
          <g>
            {!sleep && <animateTransform attributeName="transform" type="rotate"
              values="0 30 33;-3 30 33;2 30 33;0 30 33" dur="4s" repeatCount="indefinite"/>}
            <polygon points="24,36 17,11 42,28" fill={pal.ear} stroke={OL} strokeWidth="2.5" strokeLinejoin="round"/>
            <polygon points="26,34 22,16 39,27" fill={pal.earI}/>
            {/* White tip */}
            <polygon points="17,11 21,20 26,14" fill="white" opacity="0.85"/>
          </g>
          <g>
            {!sleep && <animateTransform attributeName="transform" type="rotate"
              values="0 70 33;3 70 33;-2 70 33;0 70 33" dur="4s" repeatCount="indefinite" begin="0.25s"/>}
            <polygon points="76,36 83,11 58,28" fill={pal.ear} stroke={OL} strokeWidth="2.5" strokeLinejoin="round"/>
            <polygon points="74,34 78,16 61,27" fill={pal.earI}/>
            <polygon points="83,11 79,20 74,14" fill="white" opacity="0.85"/>
          </g>
        </>}

        {/* ── HEAD ── */}
        <circle cx="50" cy={headCy} r={headR} fill="url(#cgH)" stroke={OL} strokeWidth="2.5"/>

        {/* Elder: grey muzzle tinge + wrinkle */}
        {elder && <>
          <ellipse cx="50" cy={headCy+7} rx="14" ry="10" fill="#D8C0CC" opacity="0.4"/>
          <path d={`M41,${headCy+3} Q44,${headCy+1} 47,${headCy+3}`} stroke="#A88898" strokeWidth="0.9" fill="none" opacity="0.55"/>
          <path d={`M53,${headCy+3} Q56,${headCy+1} 59,${headCy+3}`} stroke="#A88898" strokeWidth="0.9" fill="none" opacity="0.55"/>
        </>}

        {/* Cheeks — bigger on baby */}
        <ellipse cx="31" cy={headCy+6} rx={isBaby?9:7} ry={isBaby?7:5} fill={pal.cheek} opacity={isBaby?0.6:0.55}/>
        <ellipse cx="69" cy={headCy+6} rx={isBaby?9:7} ry={isBaby?7:5} fill={pal.cheek} opacity={isBaby?0.6:0.55}/>

        {/* Teen: forehead stripe */}
        {isTeen && <path d={`M46,${headCy-10} Q50,${headCy-14} 54,${headCy-10}`} stroke={pal.ear} strokeWidth="1.5" fill="none" opacity="0.45"/>}

        {/* ── EYES ── Baby: huge; Elder: half-squint ── */}
        {sleep
          ? <><path d={`M37 ${headCy-5} Q41 ${headCy-9} 45 ${headCy-5}`} stroke={OL} strokeWidth="2.2" strokeLinecap="round" fill="none"/>
               <path d={`M55 ${headCy-5} Q59 ${headCy-9} 63 ${headCy-5}`} stroke={OL} strokeWidth="2.2" strokeLinecap="round" fill="none"/></>
          : <g>
              <g style={{transformOrigin:`41px ${headCy-3}px`}}>
                <animateTransform attributeName="transform" type="scale"
                  values={elder?"1 1;1 1;1 1;1 1;1 0.25;1 1":"1 1;1 1;1 1;1 1;1 1;1 0.08;1 1;1 1"}
                  dur={isBaby?"3s":"4s"} repeatCount="indefinite" additive="sum"/>
                <circle cx="41" cy={headCy-3} r={eyeR} fill={OL}/>
                {isBaby && <circle cx="41" cy={headCy-3} r={eyeR-1} fill={pal.ear} opacity="0.15"/>}
              </g>
              <g style={{transformOrigin:`59px ${headCy-3}px`}}>
                <animateTransform attributeName="transform" type="scale"
                  values={elder?"1 1;1 1;1 1;1 1;1 0.25;1 1":"1 1;1 1;1 1;1 1;1 1;1 0.08;1 1;1 1"}
                  dur={isBaby?"3s":"4s"} repeatCount="indefinite" additive="sum"/>
                <circle cx="59" cy={headCy-3} r={eyeR} fill={OL}/>
                {isBaby && <circle cx="59" cy={headCy-3} r={eyeR-1} fill={pal.ear} opacity="0.15"/>}
              </g>
              <circle cx="43" cy={headCy-5} r={isBaby?2.4:1.8} fill="white"/>
              <circle cx="61" cy={headCy-5} r={isBaby?2.4:1.8} fill="white"/>
              <circle cx="44.5" cy={headCy-3.5} r={isBaby?1.2:0.9} fill="white" opacity="0.7"/>
              <circle cx="62.5" cy={headCy-3.5} r={isBaby?1.2:0.9} fill="white" opacity="0.7"/>
            </g>
        }

        {/* Nose */}
        <ellipse cx="50" cy={headCy+4} rx={isBaby?3.2:2.5} ry={isBaby?2.2:1.8} fill={pal.nose} stroke={OL} strokeWidth="0.8">
          {!sleep && <animate attributeName="rx" values={isBaby?"3.2;4;3.2":"2.5;3.2;2.5"} dur="1.8s" repeatCount="indefinite"/>}
        </ellipse>

        {/* Whiskers — silver/grey for elder */}
        {[[20,headCy+4,43,headCy+5],[19,headCy+7,43,headCy+6],[83,headCy+4,57,headCy+5],[84,headCy+7,57,headCy+6]].map(([x1,y1,x2,y2],i)=>(
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={elder?"#A090A0":OL} strokeWidth={elder?1.3:1.1} strokeLinecap="round" opacity={elder?0.7:0.55}>
            {!sleep && <animateTransform attributeName="transform" type="rotate"
              values={`0 ${x1} ${y1};${i<2?3:-3} ${x1} ${y1};${i<2?-2:2} ${x1} ${y1};0 ${x1} ${y1}`} dur="2.2s" repeatCount="indefinite" begin={`${i*0.1}s`}/>}
          </line>
        ))}

        {/* Mouth */}
        {happy
          ? <path d={`M46 ${headCy+8} Q50 ${headCy+12} 54 ${headCy+8}`} stroke={OL} strokeWidth="1.8" fill="none" strokeLinecap="round"/>
          : <path d={`M47 ${headCy+8} Q50 ${headCy+10} 53 ${headCy+8}`} stroke={OL} strokeWidth="1.6" fill="none" strokeLinecap="round"/>
        }

        {/* ── SPEECH BUBBLES ── */}
        {happy && (
          <g>
            <animate attributeName="opacity" values="0;1;1;1;0" dur="2.5s" repeatCount="indefinite" begin="0.5s"/>
            <ellipse cx="78" cy="22" rx="13" ry="9" fill="white" stroke={OL} strokeWidth="1.5"/>
            <polygon points="68,28 64,34 72,30" fill="white" stroke={OL} strokeWidth="1.2"/>
            <text x="78" y="26" fontSize={isBaby?6:7.5} textAnchor="middle" fontWeight="900" fill="#FF6BAE">{isBaby?"mew!":isTeen?"mrrp!":elder?"purrr~":"meow"}</text>
          </g>
        )}
        {!happy && !sleep && !bath && (
          <g>
            <animate attributeName="opacity" values="0;0;0;0;0;0;1;1;0" dur="6s" repeatCount="indefinite"/>
            <ellipse cx="78" cy="22" rx="11" ry="8" fill="white" stroke={OL} strokeWidth="1.5"/>
            <polygon points="68,27 64,33 72,29" fill="white" stroke={OL} strokeWidth="1.2"/>
            <text x="78" y="26" fontSize="7" textAnchor="middle" fontWeight="900" fill="#C084FC">{elder?"mrrow..":"purr~"}</text>
          </g>
        )}

        {/* ── ACCESSORY — stage-dependent ── */}
        {isBaby && <>
          {/* Tiny forehead star */}
          <text x="50" y={headCy-16} fontSize="8" textAnchor="middle" fill="#FFD700" opacity="0.9">✦</text>
        </>}
        {isTeen && <>
          {/* Small side bow */}
          <path d="M60,27 Q65,22 70,26 Q65,30 60,27Z" fill="#FF6B8A" stroke={OL} strokeWidth="1.5"/>
          <path d="M60,27 Q65,32 70,28 Q65,30 60,27Z" fill="#FF4D70" stroke={OL} strokeWidth="1.5"/>
          <circle cx="65" cy="28" r="2.5" fill="#FFD700" stroke={OL} strokeWidth="1"/>
        </>}
        {isAdult && !elder && <>
          {/* Full bow */}
          <path d="M56,30 Q62,24 68,28 Q62,32 56,30Z" fill="#FF6B8A" stroke={OL} strokeWidth="1.8"/>
          <path d="M56,30 Q62,36 68,32 Q62,32 56,30Z" fill="#FF4D70" stroke={OL} strokeWidth="1.8"/>
          <circle cx="62" cy="31" r="3" fill="#FFD700" stroke={OL} strokeWidth="1.2"/>
          <circle cx="62" cy="31" r="1.5" fill="#FFF0A0"/>
        </>}
        {elder && <>
          <path d="M38,28 L42,20 L50,26 L58,20 L62,28 L38,28Z" fill="#FFD700" stroke={OL} strokeWidth="1.8"/>
          <circle cx="42" cy="20" r="2" fill="#FF69B4"/>
          <circle cx="50" cy="25" r="2.5" fill="#C084FC"/>
          <circle cx="58" cy="20" r="2" fill="#FF69B4"/>
        </>}

        {bath && [[22,32,5],[80,30,4],[14,50,3.5],[88,52,4],[18,65,3]].map(([cx,cy,r],i)=>(
          <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke="#80D8F8" strokeWidth="1.5" opacity="0.85">
            <animate attributeName="r" values={`${r};${r*1.5};${r}`} dur={`${1.2+i*0.3}s`} repeatCount="indefinite"/>
            <animate attributeName="opacity" values="0.85;0.2;0.85" dur={`${1.2+i*0.3}s`} repeatCount="indefinite"/>
          </circle>
        ))}
        {sleep && <>
          <text x="69" y="25" fontSize="11" fill="#A8B8FF" fontWeight="900">
            <animate attributeName="opacity" values="0;0;1;1;0" dur="3s" repeatCount="indefinite"/>
            <animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 -8" dur="3s" repeatCount="indefinite"/>
            z
          </text>
          <text x="77" y="17" fontSize="8.5" fill="#A8B8FF" fontWeight="900">
            <animate attributeName="opacity" values="0;0;0;1;1;0" dur="3s" repeatCount="indefinite"/>
            z
          </text>
        </>}
      </g>
    </svg>
  );
}



function Dog({ activity, size, stage }) {
  const sc = stage?.scale||1;
  const happy = activity==="playing"||activity==="eating";
  const sleep  = activity==="sleeping";
  const bath   = activity==="bathing";
  const stageName = stage?.name || "Baby";
  const elder  = stageName==="Elder";
  const isAdult = stageName==="Adult"||elder;
  const isTeen  = stageName==="Teen";
  const isBaby  = stageName==="Baby";
  const OL = "#1A1008";

  // ── Per-stage palette & shape params ──────────────────────────────
  // Baby:  tiny chubby, cream/pale yellow, huge head ratio, stumpy paws, no markings
  // Teen:  lanky, golden/tawny, spots appear, ears more defined, gangly legs
  // Adult: full size, rich caramel/brown, strong chest, defined muscle, spots fade to solid
  // Elder: grey muzzle, silver streaks, wise wrinkles, slower tail, white ear tips
  const pal = isBaby  ? { body:"#FFF3DC", belly:"#FFFAEF", ear:"#E8B870", earI:"#F5D090", muzzle:"#FFF8EC", nose:"#2A1010", collar:"#FF9AA2", tag:"#FFD700", shadow:"rgba(230,180,80,0.3)" }
            : isTeen  ? { body:"#F0C060", belly:"#FFF0C8", ear:"#C88030", earI:"#E8A850", muzzle:"#FFF0D0", nose:"#1A0808", collar:"#86EFAC", tag:"#FFD700", shadow:"rgba(200,150,40,0.35)" }
            : elder   ? { body:"#C8B090", belly:"#EDE0C8", ear:"#907050", earI:"#B09070", muzzle:"#E8DCC8", nose:"#181008", collar:"#E879F9", tag:"#C0C0D0", shadow:"rgba(150,130,100,0.4)" }
                      : { body:"#E8A030", belly:"#FFF0D0", ear:"#B06820", earI:"#D08840", muzzle:"#FFF0D8", nose:"#1A0808", collar:"#5B9BF0", tag:"#FFD700", shadow:"rgba(200,130,30,0.4)" };

  // Body proportions per stage
  const bodyRx = isBaby?18:isTeen?19:20;
  const bodyRy = isBaby?15:isTeen?17:18;
  const headR  = isBaby?30:isTeen?28:27;   // baby has proportionally HUGE head
  const headCy = isBaby?46:isTeen?45:44;
  const legW   = isBaby?10:isTeen?12:13;
  const legH   = isBaby?8:isTeen?10:10;
  const legY   = isBaby?91:isTeen?90:89;

  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <defs>
        <radialGradient id="dgH" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor={isBaby?"#FFFBF0":isTeen?"#FFF8D8":elder?"#E8DCC8":"#FFF8EC"}/>
          <stop offset="100%" stopColor={pal.body}/>
        </radialGradient>
        <radialGradient id="dgBody" cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor={isBaby?"#FFF6E0":isTeen?"#F8D070":elder?"#D8C4A0":"#F0B040"}/>
          <stop offset="100%" stopColor={pal.body}/>
        </radialGradient>
        <filter id="dgDrop"><feDropShadow dx="0" dy="3" stdDeviation="2" floodColor={pal.shadow}/></filter>
      </defs>

      {elder && <>
        <circle cx="50" cy="48" r="46" fill="none" stroke="#E879F9" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.6"/>
        <circle cx="50" cy="48" r="43" fill="none" stroke="#F0ABFC" strokeWidth="0.8" opacity="0.4"/>
      </>}
      <ellipse cx="50" cy="97" rx="19" ry="3" fill={pal.shadow}/>

      <g transform={`translate(50,50) scale(${sc}) translate(-50,-50)`} filter="url(#dgDrop)">

        {/* ── TAIL ── speed/shape varies by stage ── */}
        <g>
          <animateTransform attributeName="transform" type="rotate"
            values={sleep?"0 62 84":`0 62 84;${elder?14:isAdult?22:isTeen?20:16} 62 84;${elder?-14:isAdult?-22:isTeen?-20:-16} 62 84;0 62 84`}
            dur={happy?(elder?"0.8s":isAdult?"0.45s":"0.55s"):(elder?"3.5s":"2.2s")}
            repeatCount="indefinite" calcMode="spline"
            keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"/>
          {/* Baby: short curly stub; Teen: thin whippy; Adult: full curved; Elder: droopy */}
          {isBaby && <>
            <ellipse cx="64" cy="80" rx="7" ry="5" fill={pal.body} stroke={OL} strokeWidth="2" transform="rotate(-30,64,80)"/>
            <ellipse cx="64" cy="80" rx="4.5" ry="3" fill={pal.belly} transform="rotate(-30,64,80)"/>
          </>}
          {isTeen && <>
            <path d="M62 85 Q76 74 78 62 Q80 52 72 49" stroke={OL} strokeWidth="2.5" strokeLinecap="round" fill="none"/>
            <path d="M62 85 Q76 74 78 62 Q80 52 72 49" stroke={pal.body} strokeWidth="1" strokeLinecap="round" fill="none"/>
          </>}
          {isAdult && !elder && <>
            <path d={happy?"M62 83 Q82 72 86 55 Q88 42 80 40":"M62 85 Q80 74 82 60 Q84 48 74 45"} stroke={OL} strokeWidth="3" strokeLinecap="round" fill="none"/>
            <path d={happy?"M62 83 Q82 72 86 55 Q88 42 80 40":"M62 85 Q80 74 82 60 Q84 48 74 45"} stroke={pal.body} strokeWidth="1.2" strokeLinecap="round" fill="none"/>
          </>}
          {elder && <>
            <path d="M62 86 Q78 78 79 66 Q80 56 74 53" stroke={OL} strokeWidth="3" strokeLinecap="round" fill="none"/>
            <path d="M62 86 Q78 78 79 66 Q80 56 74 53" stroke={pal.body} strokeWidth="1.2" strokeLinecap="round" fill="none"/>
            {/* White elder tip */}
            <circle cx="74" cy="53" r="4.5" fill="white" stroke={OL} strokeWidth="1.5"/>
            <circle cx="74" cy="53" r="2.5" fill="#E8E0D0"/>
          </>}
        </g>

        {/* ── BODY ── */}
        <ellipse cx="50" cy="80" rx={bodyRx} ry={bodyRy} fill="url(#dgBody)" stroke={OL} strokeWidth="2.5"/>
        <ellipse cx="50" cy={80+bodyRy*0.2} rx={bodyRx*0.65} ry={bodyRy*0.62} fill={pal.belly} stroke={OL} strokeWidth="1.2" opacity="0.88"/>

        {/* Teen: brown spots on body */}
        {isTeen && <>
          <circle cx="42" cy="76" r="4" fill={pal.ear} opacity="0.55"/>
          <circle cx="57" cy="82" r="3" fill={pal.ear} opacity="0.45"/>
          <circle cx="48" cy="84" r="2.5" fill={pal.ear} opacity="0.38"/>
        </>}

        {/* Adult: defined chest muscle line */}
        {isAdult && !elder && <>
          <path d="M38,70 Q50,66 62,70" stroke={pal.ear} strokeWidth="1.5" fill="none" opacity="0.4"/>
        </>}

        {/* Elder: grey back stripe */}
        {elder && <>
          <path d="M34,72 Q50,68 66,72" stroke="#B0A090" strokeWidth="2" fill="none" opacity="0.5"/>
          <path d="M36,76 Q50,73 64,76" stroke="#C0B0A0" strokeWidth="1.5" fill="none" opacity="0.35"/>
        </>}

        {/* ── LEGS ── Baby has stumpy, Teen has gangly long ones ── */}
        {isBaby && <>
          {/* Stubby round paws */}
          <ellipse cx="40" cy="93" rx="10" ry="6" fill={pal.body} stroke={OL} strokeWidth="2"/>
          <ellipse cx="60" cy="93" rx="10" ry="6" fill={pal.body} stroke={OL} strokeWidth="2"/>
          {/* Toe bumps */}
          {[37,40,43].map((x,i)=><circle key={i} cx={x} cy="96.5" r="1.8" fill={pal.ear} stroke={OL} strokeWidth="0.8"/>)}
          {[57,60,63].map((x,i)=><circle key={i} cx={x} cy="96.5" r="1.8" fill={pal.ear} stroke={OL} strokeWidth="0.8"/>)}
        </>}
        {isTeen && <>
          {/* Longer lanky legs */}
          <rect x="33" y="87" width={legW} height={legH+4} rx="5" fill={pal.body} stroke={OL} strokeWidth="2"/>
          <rect x="57" y="87" width={legW} height={legH+4} rx="5" fill={pal.body} stroke={OL} strokeWidth="2"/>
          <ellipse cx="38" cy="98" rx="7" ry="4" fill={pal.ear} stroke={OL} strokeWidth="1.5"/>
          <ellipse cx="62" cy="98" rx="7" ry="4" fill={pal.ear} stroke={OL} strokeWidth="1.5"/>
        </>}
        {isAdult && <>
          <rect x="31" y={legY} width={legW+3} height={legH} rx="6.5" fill={pal.body} stroke={OL} strokeWidth="2"/>
          <rect x="56" y={legY} width={legW+3} height={legH} rx="6.5" fill={pal.body} stroke={OL} strokeWidth="2"/>
        </>}

        {/* ── ARMS ── */}
        {bath
          ? <><ellipse cx="27" cy="77" rx="9" ry="5.5" fill={pal.body} stroke={OL} strokeWidth="2" transform="rotate(-40,27,77)"/>
               <ellipse cx="73" cy="77" rx="9" ry="5.5" fill={pal.body} stroke={OL} strokeWidth="2" transform="rotate(40,73,77)"/></>
          : <g>
              <ellipse cx={isBaby?33:31} cy="83" rx={isBaby?9:8} ry={isBaby?6:5} fill={pal.body} stroke={OL} strokeWidth="2" transform={`rotate(-20,${isBaby?33:31},83)`}>
                {happy && <animateTransform attributeName="transform" type="rotate" additive="sum"
                  values={`-20 ${isBaby?33:31} 83;-38 ${isBaby?33:31} 83;-20 ${isBaby?33:31} 83`} dur={isBaby?"0.6s":"0.4s"} repeatCount="indefinite"/>}
              </ellipse>
              <ellipse cx={isBaby?67:69} cy="83" rx={isBaby?9:8} ry={isBaby?6:5} fill={pal.body} stroke={OL} strokeWidth="2" transform={`rotate(20,${isBaby?67:69},83)`}>
                {happy && <animateTransform attributeName="transform" type="rotate" additive="sum"
                  values={`20 ${isBaby?67:69} 83;38 ${isBaby?67:69} 83;20 ${isBaby?67:69} 83`} dur={isBaby?"0.6s":"0.4s"} repeatCount="indefinite" begin="0.2s"/>}
              </ellipse>
            </g>
        }

        {/* ── EARS — shape changes per stage ── */}
        {/* Baby: tiny perky triangle ears */}
        {isBaby && <>
          <ellipse cx="28" cy="36" rx="9" ry="12" fill={pal.ear} stroke={OL} strokeWidth="2.5" transform="rotate(-5,28,36)"/>
          <ellipse cx="72" cy="36" rx="9" ry="12" fill={pal.ear} stroke={OL} strokeWidth="2.5" transform="rotate(5,72,36)"/>
          <ellipse cx="28" cy="37" rx="5.5" ry="8" fill={pal.earI} opacity="0.7" transform="rotate(-5,28,37)"/>
          <ellipse cx="72" cy="37" rx="5.5" ry="8" fill={pal.earI} opacity="0.7" transform="rotate(5,72,37)"/>
        </>}
        {/* Teen: ears starting to flop, mid-length */}
        {isTeen && <>
          <g>
            <animateTransform attributeName="transform" type="rotate"
              values={sleep?"0 24 32":"0 24 32;6 24 32;-3 24 32;0 24 32"}
              dur="1.6s" repeatCount="indefinite" calcMode="spline"
              keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"/>
            <ellipse cx="24" cy="38" rx="11" ry="17" fill={pal.ear} stroke={OL} strokeWidth="2.5" transform="rotate(-8,24,38)"/>
            <ellipse cx="24" cy="39" rx="6.5" ry="12" fill={pal.earI} opacity="0.65" transform="rotate(-8,24,39)"/>
          </g>
          <g>
            <animateTransform attributeName="transform" type="rotate"
              values={sleep?"0 76 32":"0 76 32;-6 76 32;3 76 32;0 76 32"}
              dur="1.6s" repeatCount="indefinite" calcMode="spline" begin="0.15s"
              keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"/>
            <ellipse cx="76" cy="38" rx="11" ry="17" fill={pal.ear} stroke={OL} strokeWidth="2.5" transform="rotate(8,76,38)"/>
            <ellipse cx="76" cy="39" rx="6.5" ry="12" fill={pal.earI} opacity="0.65" transform="rotate(8,76,39)"/>
          </g>
        </>}
        {/* Adult: full floppy ears */}
        {isAdult && !elder && <>
          <g>
            <animateTransform attributeName="transform" type="rotate"
              values={sleep?"0 24 30":"0 24 30;5 24 30;-3 24 30;0 24 30"}
              dur="1.8s" repeatCount="indefinite" calcMode="spline"
              keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"/>
            <ellipse cx="24" cy="42" rx="12" ry="20" fill={pal.ear} stroke={OL} strokeWidth="2.5" transform="rotate(-12,24,42)"/>
            <ellipse cx="24" cy="43" rx="7.5" ry="15" fill={pal.earI} opacity="0.6" transform="rotate(-12,24,43)"/>
          </g>
          <g>
            <animateTransform attributeName="transform" type="rotate"
              values={sleep?"0 76 30":"0 76 30;-5 76 30;3 76 30;0 76 30"}
              dur="1.8s" repeatCount="indefinite" calcMode="spline" begin="0.15s"
              keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"/>
            <ellipse cx="76" cy="42" rx="12" ry="20" fill={pal.ear} stroke={OL} strokeWidth="2.5" transform="rotate(12,76,42)"/>
            <ellipse cx="76" cy="43" rx="7.5" ry="15" fill={pal.earI} opacity="0.6" transform="rotate(12,76,43)"/>
          </g>
        </>}
        {/* Elder: long floppy ears with white tips */}
        {elder && <>
          <g>
            <animateTransform attributeName="transform" type="rotate"
              values={sleep?"0 24 30":"0 24 30;3 24 30;-2 24 30;0 24 30"}
              dur="2.8s" repeatCount="indefinite" calcMode="spline"
              keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"/>
            <ellipse cx="24" cy="44" rx="12" ry="22" fill={pal.ear} stroke={OL} strokeWidth="2.5" transform="rotate(-12,24,44)"/>
            <ellipse cx="24" cy="45" rx="7.5" ry="17" fill={pal.earI} opacity="0.6" transform="rotate(-12,24,45)"/>
            {/* White tip */}
            <ellipse cx="19" cy="62" rx="7" ry="5" fill="white" opacity="0.85" transform="rotate(-12,19,62)"/>
          </g>
          <g>
            <animateTransform attributeName="transform" type="rotate"
              values={sleep?"0 76 30":"0 76 30;-3 76 30;2 76 30;0 76 30"}
              dur="2.8s" repeatCount="indefinite" calcMode="spline" begin="0.2s"
              keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"/>
            <ellipse cx="76" cy="44" rx="12" ry="22" fill={pal.ear} stroke={OL} strokeWidth="2.5" transform="rotate(12,76,44)"/>
            <ellipse cx="76" cy="45" rx="7.5" ry="17" fill={pal.earI} opacity="0.6" transform="rotate(12,76,45)"/>
            <ellipse cx="81" cy="62" rx="7" ry="5" fill="white" opacity="0.85" transform="rotate(12,81,62)"/>
          </g>
        </>}

        {/* ── HEAD ── */}
        <circle cx="50" cy={headCy} r={headR} fill="url(#dgH)" stroke={OL} strokeWidth="2.5"/>

        {/* Elder: grey muzzle overlay + wrinkle lines */}
        {elder && <>
          <ellipse cx="50" cy={headCy+8} rx="16" ry="12" fill="#D4C4A8" opacity="0.55"/>
          <path d={`M40,${headCy+4} Q43,${headCy+2} 46,${headCy+4}`} stroke="#A09080" strokeWidth="1" fill="none" opacity="0.6"/>
          <path d={`M54,${headCy+4} Q57,${headCy+2} 60,${headCy+4}`} stroke="#A09080" strokeWidth="1" fill="none" opacity="0.6"/>
        </>}

        {/* Baby: rosy cheeks more prominent */}
        <ellipse cx="31" cy={headCy+7} rx={isBaby?9:7} ry={isBaby?7:5} fill={isBaby?"#FFA0A0":pal.ear} opacity={isBaby?0.55:0.5}/>
        <ellipse cx="69" cy={headCy+7} rx={isBaby?9:7} ry={isBaby?7:5} fill={isBaby?"#FFA0A0":pal.ear} opacity={isBaby?0.55:0.5}/>

        {/* Teen: one spot on head */}
        {isTeen && <circle cx="58" cy={headCy-8} r="5" fill={pal.ear} opacity="0.5"/>}

        {/* ── EYES ── Baby: larger sparkly; Elder: slightly squinting ── */}
        {sleep
          ? <><path d={`M37 ${headCy-4} Q41 ${headCy-8} 45 ${headCy-4}`} stroke={OL} strokeWidth="2.2" strokeLinecap="round" fill="none"/>
               <path d={`M55 ${headCy-4} Q59 ${headCy-8} 63 ${headCy-4}`} stroke={OL} strokeWidth="2.2" strokeLinecap="round" fill="none"/></>
          : <g>
              <g style={{transformOrigin:`41px ${headCy-3}px`}}>
                <animateTransform attributeName="transform" type="scale"
                  values={elder?"1 1;1 1;1 1;1 1;1 0.3;1 1":"1 1;1 1;1 1;1 1;1 0.1;1 1;1 1;1 1;1 1;1 0.1;1 1"}
                  dur={elder?"4s":"5s"} repeatCount="indefinite" additive="sum"/>
                <circle cx="41" cy={headCy-3} r={isBaby?7:happy?4.5:5.5} fill={OL}/>
                {/* Baby: extra sparkle */}
                {isBaby && <circle cx="41" cy={headCy-3} r="5.5" fill={pal.ear} opacity="0.2"/>}
              </g>
              <g style={{transformOrigin:`59px ${headCy-3}px`}}>
                <animateTransform attributeName="transform" type="scale"
                  values={elder?"1 1;1 1;1 1;1 1;1 0.3;1 1":"1 1;1 1;1 1;1 1;1 0.1;1 1;1 1;1 1;1 1;1 0.1;1 1"}
                  dur={elder?"4s":"5s"} repeatCount="indefinite" additive="sum"/>
                <circle cx="59" cy={headCy-3} r={isBaby?7:happy?4.5:5.5} fill={OL}/>
                {isBaby && <circle cx="59" cy={headCy-3} r="5.5" fill={pal.ear} opacity="0.2"/>}
              </g>
              <circle cx="43" cy={headCy-5} r={isBaby?2.8:1.8} fill="white"/>
              <circle cx="61" cy={headCy-5} r={isBaby?2.8:1.8} fill="white"/>
              <circle cx="44.5" cy={headCy-3.5} r={isBaby?1.4:0.9} fill="white" opacity="0.7"/>
              <circle cx="62.5" cy={headCy-3.5} r={isBaby?1.4:0.9} fill="white" opacity="0.7"/>
            </g>
        }

        {/* ── MUZZLE — baby: round & chubby ── */}
        <ellipse cx="50" cy={headCy+7} rx={isBaby?13:11} ry={isBaby?11:9} fill={pal.muzzle} stroke={OL} strokeWidth="1.5"/>
        {/* Nose — baby: big button */}
        <ellipse cx="50" cy={headCy+4} rx={isBaby?5.5:4.5} ry={isBaby?4:3} fill={pal.nose} stroke={OL} strokeWidth="0.8">
          {!sleep && <animate attributeName="ry" values={isBaby?"4;5;4":"3;3.8;3"} dur="1.4s" repeatCount="indefinite"/>}
        </ellipse>
        <ellipse cx="49" cy={headCy+3.5} rx="1.5" ry="1" fill="#3A1808" opacity="0.4"/>

        {/* Mouth + tongue */}
        {happy
          ? <><path d={`M45 ${headCy+9} Q50 ${headCy+15} 55 ${headCy+9}`} stroke={OL} strokeWidth="1.8" fill="none"/>
               <ellipse cx="50" cy={headCy+13} rx={isBaby?5.5:4.5} ry={isBaby?4:3.5} fill="#FF9090" opacity="0.85">
                 <animateTransform attributeName="transform" type="scale"
                   values="1 1;1.15 1.2;1 1" dur="0.6s" repeatCount="indefinite" additive="sum"/>
               </ellipse></>
          : <path d={`M46 ${headCy+9} Q50 ${headCy+12} 54 ${headCy+9}`} stroke={OL} strokeWidth="1.6" fill="none"/>
        }

        {/* ── COLLAR — style changes per stage ── */}
        {isBaby && <>
          {/* Baby: tiny ribbon collar */}
          <rect x="34" y={headCy+17} width="32" height="5" rx="2.5" fill="#FF9AA2" stroke={OL} strokeWidth="1.2"/>
          <circle cx="50" cy={headCy+22} r="3" fill="#FFD700" stroke={OL} strokeWidth="1"/>
          <circle cx="50" cy={headCy+22} r="1.5" fill="#FFF8A0"/>
        </>}
        {isTeen && <>
          {/* Teen: bandana-style collar */}
          <path d={`M32,${headCy+18} Q50,${headCy+24} 68,${headCy+18} L65,${headCy+23} Q50,${headCy+28} 35,${headCy+23}Z`} fill="#86EFAC" stroke={OL} strokeWidth="1.5"/>
          <circle cx="50" cy={headCy+25} r="3" fill="#FFD700" stroke={OL} strokeWidth="1"/>
        </>}
        {isAdult && !elder && <>
          <rect x="30" y="61" width="40" height="6" rx="3" fill={pal.collar} stroke={OL} strokeWidth="1.5"/>
          <rect x="31" y="62" width="38" height="3" rx="1.5" fill="#93C5FD" opacity="0.6"/>
          <circle cx="50" cy="68.5" r="4" fill={pal.tag} stroke={OL} strokeWidth="1.3"/>
          <circle cx="50" cy="68.5" r="2" fill="#FFF8A0"/>
        </>}
        {elder && <>
          {/* Elder: wider decorative collar */}
          <rect x="28" y="61" width="44" height="7" rx="3.5" fill={pal.collar} stroke={OL} strokeWidth="1.5"/>
          <rect x="29" y="62.5" width="42" height="3" rx="1.5" fill="#F5B8FF" opacity="0.5"/>
          {/* Medal */}
          <circle cx="50" cy="69.5" r="5" fill={pal.tag} stroke={OL} strokeWidth="1.3"/>
          <circle cx="50" cy="69.5" r="3" fill="#C0C8E0"/>
          <text x="50" y="72.5" fontSize="4.5" textAnchor="middle" fill="#6060A0" fontWeight="900">★</text>
        </>}

        {/* ── SPEECH BUBBLES ── */}
        {activity==="playing" && (
          <g>
            <animate attributeName="opacity" values="0;1;1;1;0" dur="1.8s" repeatCount="indefinite" begin="0.3s"/>
            <ellipse cx="18" cy="20" rx="13" ry="9" fill="white" stroke={OL} strokeWidth="1.5"/>
            <polygon points="28,26 32,32 24,28" fill="white" stroke={OL} strokeWidth="1.2"/>
            <text x="18" y="24" fontSize={isBaby?6.5:8} textAnchor="middle" fontWeight="900" fill="#5B9BF0">{isBaby?"yip!":isTeen?"arf!":elder?"wuf..":"woof!"}</text>
          </g>
        )}
        {!happy && !sleep && !bath && (
          <g>
            <animate attributeName="opacity" values="0;0;0;0;0;1;1;0" dur="7s" repeatCount="indefinite"/>
            <ellipse cx="18" cy="20" rx="11" ry="8" fill="white" stroke={OL} strokeWidth="1.5"/>
            <polygon points="28,25 32,31 24,27" fill="white" stroke={OL} strokeWidth="1.2"/>
            <text x="18" y="24" fontSize="7" textAnchor="middle" fontWeight="900" fill={pal.ear}>{elder?"hmm~":"..."}</text>
          </g>
        )}

        {elder && <>
          <path d="M38,28 L42,20 L50,26 L58,20 L62,28 L38,28Z" fill="#FFD700" stroke={OL} strokeWidth="1.8"/>
          <circle cx="42" cy="20" r="2" fill="#FF69B4"/>
          <circle cx="50" cy="25" r="2.5" fill="#C084FC"/>
          <circle cx="58" cy="20" r="2" fill="#FF69B4"/>
        </>}

        {bath && [[22,32,5],[80,30,4],[14,50,3.5],[88,52,4],[18,65,3]].map(([cx,cy,r],i)=>(
          <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke="#80D8F8" strokeWidth="1.5" opacity="0.85">
            <animate attributeName="r" values={`${r};${r*1.5};${r}`} dur={`${1.2+i*0.3}s`} repeatCount="indefinite"/>
            <animate attributeName="opacity" values="0.85;0.2;0.85" dur={`${1.2+i*0.3}s`} repeatCount="indefinite"/>
          </circle>
        ))}
        {sleep && <>
          <text x="69" y="25" fontSize="11" fill="#A8B8FF" fontWeight="900">
            <animate attributeName="opacity" values="0;0;1;1;0" dur="3s" repeatCount="indefinite"/>
            <animateTransform attributeName="transform" type="translate" values="0 0;0 -5" dur="3s" repeatCount="indefinite"/>
            z
          </text>
          <text x="77" y="17" fontSize="8.5" fill="#A8B8FF" fontWeight="900">
            <animate attributeName="opacity" values="0;0;0;1;1;0" dur="3s" repeatCount="indefinite"/>
            z
          </text>
        </>}
      </g>
    </svg>
  );
}



function Bunny({ activity, size, stage }) {
  const sc = stage?.scale||1;
  const happy  = activity==="playing"||activity==="eating";
  const sleep  = activity==="sleeping";
  const bath   = activity==="bathing";
  const stageName = stage?.name || "Baby";
  const elder  = stageName==="Elder";
  const isAdult= stageName==="Adult"||elder;
  const isTeen = stageName==="Teen";
  const isBaby = stageName==="Baby";
  const OL = "#1A0828";

  // Per-stage palette
  // Baby:  pure white/pale lavender, stubby round ears, big head, nub tail
  // Teen:  white with cream tinge, ears grow, subtle lavender spots
  // Adult: white/lavender, full tall ears, proper fluffy tail, ribbon
  // Elder: ivory/slightly yellowed, very long droopy ears, white-tipped, wise
  const pal = isBaby  ? {body:"#FFFFFF", belly:"#F8F4FF", ear:"#FFCCE8", earI:"#FFB8D8", tail:"white", legFill:"#F0E8FF", cheek:"#FFB8D8", nose:"#FF90B8", shadow:"rgba(200,160,240,0.25)"}
            : isTeen  ? {body:"#F8F4FF", belly:"#FFF8FF", ear:"#E8D8F8", earI:"#D8C0F0", tail:"#F0E8FF", legFill:"#ECE0FF", cheek:"#E0B8E8", nose:"#D080C0", shadow:"rgba(180,140,220,0.28)"}
            : elder   ? {body:"#EDE0D0", belly:"#F8F4EC", ear:"#C8B8A8", earI:"#B8A898", tail:"#E8E0D0", legFill:"#E0D8C8", cheek:"#D8B8C8", nose:"#B07090", shadow:"rgba(180,150,130,0.32)"}
                      : {body:"#FFFFFF", belly:"#F8F0FF", ear:"#FFB8D8", earI:"#FF90C0", tail:"white", legFill:"#F0E4FF", cheek:"#FFB8D8", nose:"#FF90B8", shadow:"rgba(200,160,240,0.28)"};

  const headR  = isBaby?29:isTeen?27:26;
  const headCy = isBaby?47:isTeen?46:45;
  const bodyRx = isBaby?17:isTeen?18:19;
  const bodyRy = isBaby?14:isTeen?16:17;
  const eyeR   = isBaby?7:happy?4.5:5.5;

  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <defs>
        <radialGradient id="bnH" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor={isBaby?"#FFFFFF":isTeen?"#FBF8FF":elder?"#F5EEE5":"#FFFFFF"}/>
          <stop offset="100%" stopColor={pal.body}/>
        </radialGradient>
        <filter id="bnDrop"><feDropShadow dx="0" dy="3" stdDeviation="2" floodColor={pal.shadow}/></filter>
      </defs>

      {elder && <>
        <circle cx="50" cy="48" r="46" fill="none" stroke="#E879F9" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.6"/>
        <circle cx="50" cy="48" r="43" fill="none" stroke="#F0ABFC" strokeWidth="0.8" opacity="0.4"/>
      </>}
      <ellipse cx="50" cy="97" rx="18" ry="3" fill={pal.shadow}/>

      <g transform={`translate(50,50) scale(${sc}) translate(-50,-50)`} filter="url(#bnDrop)">

        {/* ── EARS — stage shapes ── */}
        {isBaby && <>
          {/* Tiny round stubby ears */}
          <ellipse cx="35" cy="28" rx="8" ry="10" fill={pal.body} stroke={OL} strokeWidth="2.5" transform="rotate(-5,35,28)"/>
          <ellipse cx="65" cy="28" rx="8" ry="10" fill={pal.body} stroke={OL} strokeWidth="2.5" transform="rotate(5,65,28)"/>
          <ellipse cx="35" cy="29" rx="4.5" ry="6.5" fill={pal.ear} transform="rotate(-5,35,29)"/>
          <ellipse cx="65" cy="29" rx="4.5" ry="6.5" fill={pal.ear} transform="rotate(5,65,29)"/>
        </>}
        {isTeen && <>
          {/* Growing medium ears */}
          <g>
            <animateTransform attributeName="transform" type="rotate"
              values={sleep?"0 35 38":"0 35 38;-6 35 38;4 35 38;0 35 38"}
              dur={happy?"1s":"2.2s"} repeatCount="indefinite" calcMode="spline"
              keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"/>
            <ellipse cx="35" cy="24" rx="8" ry="19" fill={pal.body} stroke={OL} strokeWidth="2.5" transform="rotate(-7,35,24)"/>
            <ellipse cx="35" cy="24" rx="4.5" ry="14" fill={pal.ear} transform="rotate(-7,35,24)"/>
          </g>
          <g>
            <animateTransform attributeName="transform" type="rotate"
              values={sleep?"0 65 38":"0 65 38;6 65 38;-4 65 38;0 65 38"}
              dur={happy?"1s":"2.2s"} repeatCount="indefinite" calcMode="spline" begin="0.15s"
              keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"/>
            <ellipse cx="65" cy="24" rx="8" ry="19" fill={pal.body} stroke={OL} strokeWidth="2.5" transform="rotate(7,65,24)"/>
            <ellipse cx="65" cy="24" rx="4.5" ry="14" fill={pal.ear} transform="rotate(7,65,24)"/>
          </g>
        </>}
        {isAdult && !elder && <>
          {/* Full tall ears */}
          <g>
            <animateTransform attributeName="transform" type="rotate"
              values={sleep?"0 35 40":"0 35 40;-8 35 40;4 35 40;-6 35 40;0 35 40"}
              dur={happy?"0.9s":"2.5s"} repeatCount="indefinite" calcMode="spline"
              keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"/>
            <ellipse cx="35" cy="18" rx="9" ry="24" fill={pal.body} stroke={OL} strokeWidth="2.5" transform="rotate(-8,35,18)"/>
            <ellipse cx="35" cy="18" rx="5" ry="18" fill={pal.ear} transform="rotate(-8,35,18)"/>
          </g>
          <g>
            <animateTransform attributeName="transform" type="rotate"
              values={sleep?"0 65 40":"0 65 40;8 65 40;-4 65 40;6 65 40;0 65 40"}
              dur={happy?"0.9s":"2.5s"} repeatCount="indefinite" calcMode="spline" begin="0.15s"
              keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"/>
            <ellipse cx="65" cy="18" rx="9" ry="24" fill={pal.body} stroke={OL} strokeWidth="2.5" transform="rotate(8,65,18)"/>
            <ellipse cx="65" cy="18" rx="5" ry="18" fill={pal.ear} transform="rotate(8,65,18)"/>
          </g>
        </>}
        {elder && <>
          {/* Very long, slightly drooped ears with ivory tips */}
          <g>
            <animateTransform attributeName="transform" type="rotate"
              values={sleep?"0 35 40":"0 35 40;-4 35 40;2 35 40;0 35 40"}
              dur="3.2s" repeatCount="indefinite" calcMode="spline"
              keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"/>
            <ellipse cx="33" cy="17" rx="9" ry="26" fill={pal.body} stroke={OL} strokeWidth="2.5" transform="rotate(-10,33,17)"/>
            <ellipse cx="33" cy="17" rx="5.5" ry="20" fill={pal.ear} transform="rotate(-10,33,17)"/>
            {/* White tip */}
            <ellipse cx="27" cy="5" rx="6" ry="4" fill="white" opacity="0.9" transform="rotate(-10,27,5)"/>
          </g>
          <g>
            <animateTransform attributeName="transform" type="rotate"
              values={sleep?"0 67 40":"0 67 40;4 67 40;-2 67 40;0 67 40"}
              dur="3.2s" repeatCount="indefinite" calcMode="spline" begin="0.2s"
              keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"/>
            <ellipse cx="67" cy="17" rx="9" ry="26" fill={pal.body} stroke={OL} strokeWidth="2.5" transform="rotate(10,67,17)"/>
            <ellipse cx="67" cy="17" rx="5.5" ry="20" fill={pal.ear} transform="rotate(10,67,17)"/>
            <ellipse cx="73" cy="5" rx="6" ry="4" fill="white" opacity="0.9" transform="rotate(10,73,5)"/>
          </g>
        </>}

        {/* ── BODY ── */}
        <ellipse cx="50" cy="80" rx={bodyRx} ry={bodyRy} fill={pal.body} stroke={OL} strokeWidth="2.5"/>
        <ellipse cx="50" cy={80+bodyRy*0.22} rx={bodyRx*0.64} ry={bodyRy*0.64} fill={pal.belly} stroke={OL} strokeWidth="1.2" opacity="0.9"/>

        {/* Teen: subtle lavender spot */}
        {isTeen && <>
          <circle cx="43" cy="77" r="4" fill="#D0B8E8" opacity="0.35"/>
          <circle cx="57" cy="82" r="3" fill="#D0B8E8" opacity="0.28"/>
        </>}
        {/* Elder: ivory back tinge */}
        {elder && <>
          <path d="M36,73 Q50,70 64,73" stroke="#C8B898" strokeWidth="1.5" fill="none" opacity="0.4"/>
        </>}

        {/* ── FLUFFY TAIL ── grows bigger per stage ── */}
        {isBaby && <>
          <circle cx="65" cy="85" r="5" fill={pal.body} stroke={OL} strokeWidth="1.8"/>
          <circle cx="65" cy="84.5" r="3" fill={pal.belly}/>
        </>}
        {isTeen && <>
          <circle cx="65" cy="85" r="6.5" fill={pal.body} stroke={OL} strokeWidth="2">
            {!sleep && <animateTransform attributeName="transform" type="translate" values="0 0;0.8 -0.8;-0.8 0.8;0 0" dur="1.4s" repeatCount="indefinite"/>}
          </circle>
          <circle cx="65" cy="84.5" r="4" fill={pal.belly}/>
        </>}
        {isAdult && !elder && <>
          <circle cx="65" cy="85" r="8.5" fill={pal.body} stroke={OL} strokeWidth="2">
            {!sleep && <animateTransform attributeName="transform" type="translate" values="0 0;1 -1;-1 1;0 -1;0 0" dur="1.2s" repeatCount="indefinite"/>}
          </circle>
          <circle cx="65" cy="84" r="5.5" fill={pal.belly}/>
        </>}
        {elder && <>
          {/* Larger fluffier elder tail */}
          <circle cx="64" cy="84" r="10" fill={pal.body} stroke={OL} strokeWidth="2">
            {!sleep && <animateTransform attributeName="transform" type="translate" values="0 0;0.8 -0.5;-0.5 0.8;0 0" dur="2s" repeatCount="indefinite"/>}
          </circle>
          <circle cx="64" cy="83" r="7" fill="white" opacity="0.8"/>
          <circle cx="64" cy="82" r="4" fill={pal.belly} opacity="0.7"/>
        </>}

        {/* ── LEGS ── */}
        {isBaby && <>
          {/* Tiny round paws */}
          <ellipse cx="38" cy="92" rx="10" ry="6" fill={pal.legFill} stroke={OL} strokeWidth="2"/>
          <ellipse cx="62" cy="92" rx="10" ry="6" fill={pal.legFill} stroke={OL} strokeWidth="2"/>
          {[35,38,41].map((x,i)=><circle key={i} cx={x} cy="96" r="1.8" fill={pal.ear} stroke={OL} strokeWidth="0.8"/>)}
          {[59,62,65].map((x,i)=><circle key={i} cx={x} cy="96" r="1.8" fill={pal.ear} stroke={OL} strokeWidth="0.8"/>)}
        </>}
        {!isBaby && <>
          <ellipse cx="38" cy="93" rx="9" ry="5.5" fill={pal.legFill} stroke={OL} strokeWidth="2"/>
          <ellipse cx="62" cy="93" rx="9" ry="5.5" fill={pal.legFill} stroke={OL} strokeWidth="2"/>
        </>}

        {/* ── ARMS ── */}
        {bath
          ? <><ellipse cx="27" cy="76" rx="8.5" ry="5" fill={pal.legFill} stroke={OL} strokeWidth="2" transform="rotate(-40,27,76)"/>
               <ellipse cx="73" cy="76" rx="8.5" ry="5" fill={pal.legFill} stroke={OL} strokeWidth="2" transform="rotate(40,73,76)"/></>
          : <g>
              <ellipse cx={isBaby?33:32} cy="82" rx={isBaby?8.5:7.5} ry={isBaby?5.5:4.5} fill={pal.legFill} stroke={OL} strokeWidth="2" transform={`rotate(-18,${isBaby?33:32},82)`}>
                {happy && <animateTransform attributeName="transform" type="rotate" additive="sum"
                  values={`-18 ${isBaby?33:32} 82;-40 ${isBaby?33:32} 82;-18 ${isBaby?33:32} 82`} dur="0.6s" repeatCount="indefinite"/>}
              </ellipse>
              <ellipse cx={isBaby?67:68} cy="82" rx={isBaby?8.5:7.5} ry={isBaby?5.5:4.5} fill={pal.legFill} stroke={OL} strokeWidth="2" transform={`rotate(18,${isBaby?67:68},82)`}>
                {happy && <animateTransform attributeName="transform" type="rotate" additive="sum"
                  values={`18 ${isBaby?67:68} 82;40 ${isBaby?67:68} 82;18 ${isBaby?67:68} 82`} dur="0.6s" repeatCount="indefinite" begin="0.3s"/>}
              </ellipse>
            </g>
        }

        {/* ── HEAD ── */}
        <circle cx="50" cy={headCy} r={headR} fill="url(#bnH)" stroke={OL} strokeWidth="2.5"/>

        {/* Elder: ivory muzzle patch */}
        {elder && <>
          <ellipse cx="50" cy={headCy+7} rx="14" ry="10" fill="#E8DCC8" opacity="0.45"/>
          <path d={`M42,${headCy+3} Q45,${headCy+1} 48,${headCy+3}`} stroke="#A89880" strokeWidth="0.9" fill="none" opacity="0.5"/>
          <path d={`M52,${headCy+3} Q55,${headCy+1} 58,${headCy+3}`} stroke="#A89880" strokeWidth="0.9" fill="none" opacity="0.5"/>
        </>}

        {/* Cheeks */}
        <ellipse cx="31" cy={headCy+6} rx={isBaby?9:7} ry={isBaby?7:5} fill={pal.cheek} opacity={isBaby?0.6:0.55}/>
        <ellipse cx="69" cy={headCy+6} rx={isBaby?9:7} ry={isBaby?7:5} fill={pal.cheek} opacity={isBaby?0.6:0.55}/>

        {/* Teen: lavender spot on head */}
        {isTeen && <circle cx="57" cy={headCy-10} r="4.5" fill="#D0B8E8" opacity="0.42"/>}

        {/* ── EYES ── */}
        {sleep
          ? <><path d={`M37 ${headCy-4} Q41 ${headCy-8} 45 ${headCy-4}`} stroke={OL} strokeWidth="2.2" strokeLinecap="round" fill="none"/>
               <path d={`M55 ${headCy-4} Q59 ${headCy-8} 63 ${headCy-4}`} stroke={OL} strokeWidth="2.2" strokeLinecap="round" fill="none"/></>
          : <g>
              <g style={{transformOrigin:`41px ${headCy-2}px`}}>
                <animateTransform attributeName="transform" type="scale"
                  values={elder?"1 1;1 1;1 1;1 1;1 0.2;1 1":"1 1;1 1;1 1;1 1;1 1;1 0.1;1 1;1 1"}
                  dur={isBaby?"3s":"4.5s"} repeatCount="indefinite" additive="sum"/>
                <circle cx="41" cy={headCy-2} r={eyeR} fill={OL}/>
                {isBaby && <circle cx="41" cy={headCy-2} r={eyeR*0.7} fill={pal.ear} opacity="0.12"/>}
              </g>
              <g style={{transformOrigin:`59px ${headCy-2}px`}}>
                <animateTransform attributeName="transform" type="scale"
                  values={elder?"1 1;1 1;1 1;1 1;1 0.2;1 1":"1 1;1 1;1 1;1 1;1 1;1 0.1;1 1;1 1"}
                  dur={isBaby?"3s":"4.5s"} repeatCount="indefinite" additive="sum"/>
                <circle cx="59" cy={headCy-2} r={eyeR} fill={OL}/>
                {isBaby && <circle cx="59" cy={headCy-2} r={eyeR*0.7} fill={pal.ear} opacity="0.12"/>}
              </g>
              <circle cx="43" cy={headCy-4} r={isBaby?2.4:1.8} fill="white"/>
              <circle cx="61" cy={headCy-4} r={isBaby?2.4:1.8} fill="white"/>
              <circle cx="44.5" cy={headCy-2.5} r={isBaby?1.2:0.9} fill="white" opacity="0.7"/>
              <circle cx="62.5" cy={headCy-2.5} r={isBaby?1.2:0.9} fill="white" opacity="0.7"/>
            </g>
        }

        {/* Twitching nose */}
        <ellipse cx="50" cy={headCy+5} rx={isBaby?3.2:2.5} ry={isBaby?2.2:1.8} fill={pal.nose} stroke={OL} strokeWidth="0.8">
          {!sleep && <animate attributeName="rx" values={isBaby?"3.2;4.2;2.8;3.8;3.2":"2.5;3.4;2.2;3;2.5"} dur="0.9s" repeatCount="indefinite"/>}
          {!sleep && <animate attributeName="ry" values={isBaby?"2.2;1.6;2.4;1.8;2.2":"1.8;1.3;2;1.5;1.8"} dur="0.9s" repeatCount="indefinite"/>}
        </ellipse>

        {/* Whiskers */}
        {[[20,headCy+5,43,headCy+6],[19,headCy+8,43,headCy+7],[83,headCy+5,57,headCy+6],[84,headCy+8,57,headCy+7]].map(([x1,y1,x2,y2],i)=>(
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={elder?"#A898B0":OL} strokeWidth={elder?1.3:1.1} strokeLinecap="round" opacity={elder?0.65:0.5}/>
        ))}

        {/* Mouth */}
        {happy
          ? <path d={`M46 ${headCy+9} Q50 ${headCy+13} 54 ${headCy+9}`} stroke={OL} strokeWidth="1.8" fill="none" strokeLinecap="round"/>
          : <path d={`M47 ${headCy+9} Q50 ${headCy+11} 53 ${headCy+9}`} stroke={OL} strokeWidth="1.6" fill="none" strokeLinecap="round"/>
        }

        {/* ── SPEECH BUBBLES ── */}
        {activity==="playing" && (
          <g>
            <animate attributeName="opacity" values="0;1;1;1;0" dur="2s" repeatCount="indefinite" begin="0.4s"/>
            <ellipse cx="78" cy="20" rx="13" ry="9" fill="white" stroke={OL} strokeWidth="1.5"/>
            <polygon points="68,26 64,32 72,28" fill="white" stroke={OL} strokeWidth="1.2"/>
            <text x="78" y="24" fontSize="7" textAnchor="middle" fontWeight="900" fill="#C084FC">{isBaby?"mew!":isTeen?"boing!":elder?"hop..":"squeak!"}</text>
          </g>
        )}
        {activity==="eating" && (
          <g>
            <animate attributeName="opacity" values="0;1;1;1;0" dur="2s" repeatCount="indefinite" begin="0.2s"/>
            <ellipse cx="78" cy="20" rx="12" ry="8" fill="white" stroke={OL} strokeWidth="1.5"/>
            <polygon points="68,25 64,31 72,27" fill="white" stroke={OL} strokeWidth="1.2"/>
            <text x="78" y="24" fontSize="8" textAnchor="middle" fontWeight="900" fill="#FF90B8">{isBaby?"nyom!":"nom!"}</text>
          </g>
        )}
        {!happy && !sleep && !bath && (
          <g>
            <animate attributeName="opacity" values="0;0;0;0;0;0;1;1;0" dur="7s" repeatCount="indefinite"/>
            <ellipse cx="78" cy="20" rx="11" ry="8" fill="white" stroke={OL} strokeWidth="1.5"/>
            <polygon points="68,25 64,31 72,27" fill="white" stroke={OL} strokeWidth="1.2"/>
            <text x="78" y="24" fontSize="7" textAnchor="middle" fontWeight="900" fill="#A855F7">{elder?"hmm~":"sniff~"}</text>
          </g>
        )}

        {/* ── ACCESSORY ── */}
        {isBaby && <>
          {/* Tiny ear pom-pom */}
          <circle cx="58" cy="20" r="4" fill="#FFD0E8" stroke={OL} strokeWidth="1.2"/>
          <circle cx="58" cy="20" r="2.5" fill="#FFB8D8"/>
        </>}
        {isTeen && <>
          {/* Small ribbon */}
          <path d="M56,26 Q61,21 66,25 Q61,29 56,26Z" fill="#FF80C0" stroke={OL} strokeWidth="1.5"/>
          <path d="M56,26 Q61,31 66,27 Q61,29 56,26Z" fill="#FF60A8" stroke={OL} strokeWidth="1.5"/>
          <circle cx="61" cy="27" r="2" fill="#FFD700" stroke={OL} strokeWidth="1"/>
        </>}
        {isAdult && !elder && <>
          <path d="M54,27 Q60,21 66,25 Q60,29 54,27Z" fill="#FF80C0" stroke={OL} strokeWidth="1.8"/>
          <path d="M54,27 Q60,33 66,29 Q60,29 54,27Z" fill="#FF60A8" stroke={OL} strokeWidth="1.8"/>
          <circle cx="60" cy="28" r="3" fill="#FFD700" stroke={OL} strokeWidth="1.2"/>
          <circle cx="60" cy="28" r="1.5" fill="#FFF8A0"/>
        </>}
        {elder && <>
          <path d="M38,30 L42,22 L50,28 L58,22 L62,30 L38,30Z" fill="#FFD700" stroke={OL} strokeWidth="1.8"/>
          <circle cx="42" cy="22" r="2" fill="#FF69B4"/>
          <circle cx="50" cy="27" r="2.5" fill="#C084FC"/>
          <circle cx="58" cy="22" r="2" fill="#FF69B4"/>
        </>}

        {bath && [[22,32,5],[80,30,4],[14,50,3.5],[88,52,4],[18,65,3]].map(([cx,cy,r],i)=>(
          <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke="#80D8F8" strokeWidth="1.5" opacity="0.85">
            <animate attributeName="r" values={`${r};${r*1.5};${r}`} dur={`${1.2+i*0.3}s`} repeatCount="indefinite"/>
            <animate attributeName="opacity" values="0.85;0.2;0.85" dur={`${1.2+i*0.3}s`} repeatCount="indefinite"/>
          </circle>
        ))}
        {sleep && <>
          <text x="69" y="25" fontSize="11" fill="#A8B8FF" fontWeight="900">
            <animate attributeName="opacity" values="0;0;1;1;0" dur="3s" repeatCount="indefinite"/>
            <animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 -8" dur="3s" repeatCount="indefinite"/>
            z
          </text>
          <text x="77" y="17" fontSize="8.5" fill="#A8B8FF" fontWeight="900">
            <animate attributeName="opacity" values="0;0;0;1;1;0" dur="3s" repeatCount="indefinite"/>
            z
          </text>
        </>}
      </g>
    </svg>
  );
}



const PET_COMPONENTS = [Cat, Dog, Bunny];
const PET_NAMES = ["Cat", "Dog", "Bunny"];

// ── Clothing Overlay ─────────────────────────────────────────────
// Renders on top of any pet — pure SVG accessories in Sanrio style
function ClothingOverlay({ equipped={} }) {
  if(!Object.keys(equipped).length) return null;
  const OL = "#1A1008";
  return (
    <g pointerEvents="none">
      {equipped.hat==="c_bow" && (
        <g>
          <path d="M34,22 Q42,10 50,16 Q42,22 34,22Z" fill="#FF6BAE" stroke={OL} strokeWidth="2"/>
          <path d="M34,22 Q42,34 50,28 Q42,22 34,22Z" fill="#FF4D94" stroke={OL} strokeWidth="2"/>
          <path d="M66,22 Q58,10 50,16 Q58,22 66,22Z" fill="#FF6BAE" stroke={OL} strokeWidth="2"/>
          <path d="M66,22 Q58,34 50,28 Q58,22 66,22Z" fill="#FF4D94" stroke={OL} strokeWidth="2"/>
          <circle cx="50" cy="22" r="5" fill="#FFD700" stroke={OL} strokeWidth="1.5"/>
          <circle cx="50" cy="22" r="2.8" fill="#FFF8A0"/>
          <path d="M50,27 Q44,35 38,37" stroke="#FF4D94" strokeWidth="2.5" strokeLinecap="round" fill="none"/>
          <path d="M50,27 Q56,35 62,37" stroke="#FF4D94" strokeWidth="2.5" strokeLinecap="round" fill="none"/>
        </g>
      )}
      {equipped.hat==="c_crown" && (
        <g>
          <path d="M28,28 L34,12 L42,22 L50,8 L58,22 L66,12 L72,28 Z" fill="#FFD700" stroke={OL} strokeWidth="2"/>
          <path d="M28,28 L72,28 L68,34 L32,34 Z" fill="#FFC200" stroke={OL} strokeWidth="1.5"/>
          <circle cx="34" cy="12" r="3.5" fill="#FF69B4" stroke={OL} strokeWidth="1.2"/>
          <circle cx="50" cy="8" r="4" fill="#A855F7" stroke={OL} strokeWidth="1.2"/>
          <circle cx="66" cy="12" r="3.5" fill="#22C55E" stroke={OL} strokeWidth="1.2"/>
          <ellipse cx="50" cy="31" rx="3" ry="2" fill="#FF69B4" stroke={OL} strokeWidth="1"/>
        </g>
      )}
      {equipped.hat==="c_cap" && (
        <g>
          <ellipse cx="50" cy="26" rx="24" ry="14" fill="#60A5FA" stroke={OL} strokeWidth="2"/>
          <ellipse cx="50" cy="25" rx="22" ry="11" fill="#3B82F6" stroke={OL} strokeWidth="1.5"/>
          <path d="M26,28 Q22,35 30,36 Q38,37 50,36 Q62,37 70,36 Q78,35 74,28" fill="#60A5FA" stroke={OL} strokeWidth="1.8"/>
          <text x="50" y="24" fontSize="10" textAnchor="middle" fill="#FFD700">★</text>
          <path d="M26,28 Q50,32 74,28" stroke={OL} strokeWidth="1.2" fill="none" opacity="0.4"/>
        </g>
      )}
      {equipped.hat==="c_tophat" && (
        <g>
          <rect x="35" y="8" width="30" height="22" rx="3" fill="#1C1C2E" stroke={OL} strokeWidth="2"/>
          <rect x="28" y="28" width="44" height="6" rx="3" fill="#1C1C2E" stroke={OL} strokeWidth="2"/>
          <rect x="35" y="25" width="30" height="5" rx="2" fill="#FF69B4" stroke={OL} strokeWidth="1.2"/>
          <path d="M37,12 Q40,10 43,12" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
        </g>
      )}
      {equipped.face==="c_glasses" && (
        <g>
          <path d="M31,43 Q28,39 33,39 Q37,39 37,43 Q37,47 31,51 Q25,47 25,43 Q25,39 28,39Z" fill="#FF6BAE" stroke={OL} strokeWidth="1.5" opacity="0.88"/>
          <path d="M50,43 Q47,39 52,39 Q56,39 56,43 Q56,47 50,51 Q44,47 44,43 Q44,39 47,39Z" fill="#FF6BAE" stroke={OL} strokeWidth="1.5" opacity="0.88"/>
          <line x1="37" y1="42" x2="44" y2="42" stroke={OL} strokeWidth="1.5"/>
          <line x1="25" y1="42" x2="20" y2="43" stroke={OL} strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="56" y1="42" x2="63" y2="43" stroke={OL} strokeWidth="1.5" strokeLinecap="round"/>
          <circle cx="28" cy="41" r="1.2" fill="white" opacity="0.7"/>
          <circle cx="47" cy="41" r="1.2" fill="white" opacity="0.7"/>
        </g>
      )}
      {equipped.face==="c_mask" && (
        <g>
          <ellipse cx="50" cy="46" rx="20" ry="16" fill="#FDE68A" stroke={OL} strokeWidth="1.8" opacity="0.92"/>
          <polygon points="34,36 30,26 40,32" fill="#FDE68A" stroke={OL} strokeWidth="1.5"/>
          <polygon points="66,36 70,26 60,32" fill="#FDE68A" stroke={OL} strokeWidth="1.5"/>
          <polygon points="35,35 31,28 39,31" fill="#FCA5A5" opacity="0.7"/>
          <polygon points="65,35 69,28 61,31" fill="#FCA5A5" opacity="0.7"/>
          <ellipse cx="41" cy="44" rx="6" ry="5" fill="rgba(0,0,0,0.12)" stroke={OL} strokeWidth="1.2"/>
          <ellipse cx="59" cy="44" rx="6" ry="5" fill="rgba(0,0,0,0.12)" stroke={OL} strokeWidth="1.2"/>
        </g>
      )}
      {equipped.neck==="c_scarf" && (
        <g>
          <path d="M28,64 Q50,70 72,64 Q72,72 50,74 Q28,72 28,64Z" fill="#F87171" stroke={OL} strokeWidth="1.8"/>
          <path d="M28,64 Q50,68 72,64" stroke="#FCA5A5" strokeWidth="2" fill="none" opacity="0.6"/>
          <ellipse cx="65" cy="68" rx="6" ry="5" fill="#EF4444" stroke={OL} strokeWidth="1.5"/>
          <line x1="62" y1="73" x2="60" y2="80" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round"/>
          <line x1="68" y1="73" x2="70" y2="80" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round"/>
        </g>
      )}
      {equipped.neck==="c_tie" && (
        <g>
          <path d="M40,65 Q46,60 50,64 Q46,68 40,65Z" fill="#3B82F6" stroke={OL} strokeWidth="1.5"/>
          <path d="M60,65 Q54,60 50,64 Q54,68 60,65Z" fill="#3B82F6" stroke={OL} strokeWidth="1.5"/>
          <circle cx="50" cy="64" r="3.5" fill="#60A5FA" stroke={OL} strokeWidth="1.2"/>
          <circle cx="50" cy="64" r="1.8" fill="white" opacity="0.7"/>
        </g>
      )}
      {equipped.neck==="c_necklace" && (
        <g>
          <path d="M32,62 Q50,70 68,62" stroke={OL} strokeWidth="1.5" strokeLinecap="round" fill="none" strokeDasharray="2 2"/>
          <path d="M46,68 Q44,64 47,64 Q50,64 50,68 Q50,64 53,64 Q56,64 54,68 Q52,72 50,74 Q48,72 46,68Z" fill="#FF69B4" stroke={OL} strokeWidth="1.2"/>
        </g>
      )}
      {equipped.body==="c_dress" && (
        <g>
          <path d="M34,68 Q38,62 50,62 Q62,62 66,68 L70,90 Q50,94 30,90 Z" fill="#F9A8D4" stroke={OL} strokeWidth="2"/>
          <path d="M38,68 Q50,66 62,68 L60,76 Q50,78 40,76 Z" fill="#F472B6" stroke={OL} strokeWidth="1.5"/>
          <path d="M30,82 Q50,86 70,82 Q68,88 50,90 Q32,88 30,82Z" fill="#FBCFE8" stroke={OL} strokeWidth="1.5"/>
          <path d="M32,76 Q50,80 68,76" stroke="#F9A8D4" strokeWidth="1.5" fill="none" strokeDasharray="3 2"/>
          <path d="M44,70 Q48,67 50,70 Q48,73 44,70Z" fill="#FF6BAE" stroke={OL} strokeWidth="1"/>
          <path d="M56,70 Q52,67 50,70 Q52,73 56,70Z" fill="#FF6BAE" stroke={OL} strokeWidth="1"/>
          <circle cx="50" cy="70" r="2" fill="#FFD700" stroke={OL} strokeWidth="0.8"/>
        </g>
      )}
      {equipped.body==="c_jacket" && (
        <g>
          <path d="M32,68 Q38,62 50,64 Q62,62 68,68 L66,90 Q50,92 34,90 Z" fill="#374151" stroke={OL} strokeWidth="2"/>
          <path d="M50,64 L44,72 L50,76" fill="#1F2937" stroke={OL} strokeWidth="1.2"/>
          <path d="M50,64 L56,72 L50,76" fill="#1F2937" stroke={OL} strokeWidth="1.2"/>
          <path d="M34,74 Q50,76 66,74" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" fill="none"/>
          <rect x="36" y="80" width="10" height="7" rx="2" fill="#1F2937" stroke={OL} strokeWidth="1"/>
          <rect x="54" y="80" width="10" height="7" rx="2" fill="#1F2937" stroke={OL} strokeWidth="1"/>
          <text x="37" y="79" fontSize="7" fill="#FFD700">★</text>
        </g>
      )}
      {equipped.body==="c_overalls" && (
        <g>
          <path d="M35,68 Q42,62 58,62 Q65,68 65,90 Q50,93 35,90 Z" fill="#60A5FA" stroke={OL} strokeWidth="2"/>
          <rect x="42" y="64" width="16" height="14" rx="4" fill="#3B82F6" stroke={OL} strokeWidth="1.5"/>
          <rect x="46" y="67" width="8" height="7" rx="2" fill="#2563EB" stroke={OL} strokeWidth="1"/>
          <path d="M42,64 Q38,60 36,68" stroke="#3B82F6" strokeWidth="3" strokeLinecap="round" fill="none"/>
          <path d="M58,64 Q62,60 64,68" stroke="#3B82F6" strokeWidth="3" strokeLinecap="round" fill="none"/>
          <circle cx="44" cy="64" r="2" fill="#FFD700" stroke={OL} strokeWidth="0.8"/>
          <circle cx="56" cy="64" r="2" fill="#FFD700" stroke={OL} strokeWidth="0.8"/>
          <text x="50" y="73" fontSize="6" textAnchor="middle" fill="#93C5FD">★</text>
        </g>
      )}
    </g>
  );
}

// ── Room Scene ────────────────────────────────────────────────────
// ── Room Scene ────────────────────────────────────────────────────
// Shared pet renderer used inside each room SVG
function RoomPet({ petIdx, activity, stage, equipped, x }) {
  const PetComp = PET_COMPONENTS[petIdx];
  return (
    <g style={{transition:"transform 1.1s cubic-bezier(0.34,1.56,0.64,1)"}} transform={`translate(${x},108)`}>
      <PetComp activity={activity} size={94} stage={stage}/>
      <svg width="94" height="94" viewBox="0 0 100 100" overflow="visible">
        <ClothingOverlay equipped={equipped}/>
      </svg>
    </g>
  );
}

// A doorway that shows up on the right or left wall, clickable to change rooms
function Doorway({ side="right", toRoom, toLabel, toEmoji, color, onClick }) {
  const x = side==="right" ? 340 : 12;
  const w = 44, h = 72, rx = 6;
  const [hov, setHov] = React.useState(false);
  const doorX = side==="right" ? x : x;
  return (
    <g onClick={onClick} onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}
       style={{cursor:"pointer"}}>
      {/* Door frame */}
      <rect x={doorX} y={136} width={w} height={h} rx={rx}
        fill={hov?"rgba(255,255,255,0.18)":"rgba(0,0,0,0.32)"}
        stroke={hov?color:"rgba(255,255,255,0.18)"} strokeWidth={hov?2.5:1.5}
        style={{transition:"all 0.15s"}}/>
      {/* Door panel */}
      <rect x={doorX+3} y={139} width={w-6} height={h-3} rx={rx-2}
        fill={hov?`${color}22`:"rgba(255,255,255,0.05)"}
        style={{transition:"all 0.15s"}}/>
      {/* Upper panel */}
      <rect x={doorX+6} y={142} width={w-12} height={26} rx={3}
        fill={hov?`${color}18`:"rgba(255,255,255,0.04)"} stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
      {/* Lower panel */}
      <rect x={doorX+6} y={173} width={w-12} height={28} rx={3}
        fill={hov?`${color}18`:"rgba(255,255,255,0.04)"} stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
      {/* Doorknob */}
      <circle cx={side==="right" ? doorX+8 : doorX+w-8} cy={207} r={4}
        fill={hov?color:"#C0B090"} stroke="rgba(0,0,0,0.3)" strokeWidth="1"
        style={{transition:"fill 0.15s"}}/>
      {/* Threshold */}
      <rect x={doorX} y={207} width={w} height={3} rx={1.5} fill="rgba(0,0,0,0.28)"/>
      {/* Label above door */}
      <rect x={doorX-4} y={124} width={w+8} height={14} rx={7}
        fill={hov?`${color}44`:"rgba(0,0,0,0.45)"}
        style={{transition:"all 0.15s"}}/>
      <text x={doorX+w/2} y={134} textAnchor="middle" fontSize="8.5"
        fill={hov?color:"rgba(255,255,255,0.55)"} fontWeight="800" fontFamily="sans-serif"
        style={{transition:"fill 0.15s"}}>
        {toEmoji} {toLabel}
      </text>
      {/* Arrow hint */}
      {hov && (
        <text x={doorX+w/2} y={163} textAnchor="middle" fontSize="18"
          fill={color} opacity="0.85" fontFamily="sans-serif">
          {side==="right" ? "→" : "←"}
        </text>
      )}
    </g>
  );
}

// ── LIVING ROOM ───────────────────────────────────────────────────
function LivingRoom({ petIdx, activity, stage, furniture, equipped, onGoTo }) {
  const petX = activity==="playing" ? 195 : 175;
  // Helper: is this item placed in this room?
  const fIn = (id, room) => furniture[id] && (furniture[id]===true || furniture[id].room===room || furniture[id].zone==="unplaced");
  // Helper: translate offset so item appears at its stored x/y center
  // Each furniture SVG group has a "natural" center from FURNITURE_ZONES defaults
  const ITEM_CENTERS = {
    f_tv:{x:129,y:128}, f_chair:{x:127,y:197}, f_picture:{x:179,y:121},
    f_clock:{x:208,y:114}, f_lamp:{x:226,y:188}, f_fishtank:{x:182,y:168},
    f_plant:{x:242,y:189}, f_blanket:{x:200,y:191},
  };
  const fPos = (id) => {
    const f = furniture[id];
    if(!f || f===true || !f.x) return {tx:0, ty:0};
    const center = ITEM_CENTERS[id] || {x:200,y:180};
    return { tx: f.x - center.x, ty: f.y - center.y };
  };
  return (
    <svg width="100%" height="100%" viewBox="0 0 400 248" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="lvSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6EC4EE"/><stop offset="100%" stopColor="#B8E6F8"/></linearGradient>
        <linearGradient id="lvWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FFF5E4"/><stop offset="100%" stopColor="#F5E0C0"/></linearGradient>
        <linearGradient id="lvFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#C09030"/><stop offset="100%" stopColor="#906820"/></linearGradient>
        <linearGradient id="lvRug" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#5E2A0E"/><stop offset="35%" stopColor="#A85E20"/><stop offset="65%" stopColor="#C07028"/><stop offset="100%" stopColor="#5E2A0E"/></linearGradient>
        <filter id="lvShadow"><feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="rgba(0,0,0,0.32)"/></filter>
        <filter id="lvGlow"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <clipPath id="lvClip"><rect width="400" height="248"/></clipPath>
      </defs>
      <g clipPath="url(#lvClip)">
        {/* SKY */}
        <rect width="400" height="106" fill="url(#lvSky)"/>
        <circle cx="48" cy="28" r="21" fill="#FFE838" opacity="0.95" filter="url(#lvGlow)"/>
        <circle cx="48" cy="28" r="17" fill="#FFDA18"/>
        {[0,40,80,120,160,200,240,280,320].map((a,i)=>(
          <line key={i} x1={48+21*Math.cos(a*Math.PI/180)} y1={28+21*Math.sin(a*Math.PI/180)} x2={48+31*Math.cos(a*Math.PI/180)} y2={28+31*Math.sin(a*Math.PI/180)} stroke="#FFD010" strokeWidth="2.8" strokeLinecap="round" opacity="0.75"/>
        ))}
        <ellipse cx="180" cy="20" rx="40" ry="15" fill="white" opacity="0.92"/>
        <ellipse cx="160" cy="27" rx="28" ry="13" fill="white" opacity="0.92"/>
        <ellipse cx="205" cy="26" rx="30" ry="12" fill="white" opacity="0.92"/>
        <ellipse cx="290" cy="15" rx="33" ry="12" fill="white" opacity="0.86"/>
        <ellipse cx="274" cy="22" rx="22" ry="11" fill="white" opacity="0.86"/>

        {/* WALL */}
        <rect x="0" y="100" width="400" height="106" fill="url(#lvWall)"/>
        {[110,122,134,146,158,170,182,194].map((y,i)=>(
          <line key={i} x1="0" y1={y} x2="400" y2={y} stroke="rgba(160,120,60,0.07)" strokeWidth="1"/>
        ))}
        <rect x="0" y="196" width="400" height="8" fill="#D4A840" opacity="0.55"/>

        {/* WINDOW left */}
        <rect x="20" y="108" width="72" height="68" rx="5" fill="#C8ECFF" stroke="#C4A038" strokeWidth="2.5"/>
        <line x1="56" y1="108" x2="56" y2="176" stroke="#C4A038" strokeWidth="2"/>
        <line x1="20" y1="142" x2="92" y2="142" stroke="#C4A038" strokeWidth="2"/>
        {[[22,110,32,30],[58,110,32,30],[22,144,32,30],[58,144,32,30]].map(([x,y,w,h],i)=>(
          <rect key={i} x={x} y={y} width={w} height={h} rx="2" fill="#B8E4F8" opacity="0.55"/>
        ))}
        <rect x="16" y="174" width="80" height="7" rx="3.5" fill="#D0A438"/>
        <path d="M20,108 Q12,132 18,176" fill="#CC3838" opacity="0.88"/>
        <path d="M92,108 Q100,132 94,176" fill="#CC3838" opacity="0.88"/>
        <ellipse cx="20" cy="140" rx="7" ry="7" fill="#9E2020" opacity="0.9"/>
        <ellipse cx="92" cy="140" rx="7" ry="7" fill="#9E2020" opacity="0.9"/>
        {/* Plants by window */}
        <ellipse cx="32" cy="165" rx="14" ry="16" fill="#348020" opacity="0.62"/>
        <ellipse cx="44" cy="161" rx="13" ry="15" fill="#449028" opacity="0.65"/>
        <rect x="40" y="163" width="4" height="15" fill="#7A4E20" opacity="0.6"/>

        {/* BOOKSHELF right */}
        <rect x="246" y="105" width="82" height="87" rx="5" fill="#7A5230" stroke="#563A18" strokeWidth="1.8"/>
        {[109,132,155].map((y,i)=><rect key={i} x={250} y={y} width={74} height={3.5} rx={1.5} fill="#9A7248"/>)}
        {[[251,10,20,"#E04848"],[262,9,18,"#4888E8"],[272,11,22,"#48B868"],[284,8,18,"#E8A838"],[293,10,20,"#9848C8"],[304,11,19,"#E85878"],[316,9,18,"#38B0A0"]].map(([x,w,h,c],i)=>(
          <rect key={"b1"+i} x={x} y={112+(22-h)} width={w} height={h} rx="2" fill={c} opacity="0.9"/>
        ))}
        {[[251,12,20,"#3898C0"],[264,10,18,"#E08838"],[275,9,22,"#5868E0"],[285,11,16,"#C84848"],[297,10,20,"#48C0A0"],[308,10,21,"#A858D0"]].map(([x,w,h,c],i)=>(
          <rect key={"b2"+i} x={x} y={135+(22-h)} width={w} height={h} rx="2" fill={c} opacity="0.9"/>
        ))}
        <circle cx="322" cy="103" r="9" fill="#267818" opacity="0.9"/>
        <circle cx="316" cy="99" r="7" fill="#348828" opacity="0.86"/>

        {/* TV */}
        {fIn("f_tv","living") && (()=>{ const {tx,ty}=fPos("f_tv"); return (
          <g filter="url(#lvShadow)" transform={`translate(${tx},${ty})`}>
            <rect x="120" y="178" width="12" height="26" rx="4" fill="#2E2E3E"/>
            <rect x="113" y="201" width="26" height="5" rx="3" fill="#202030"/>
            <rect x="100" y="108" width="58" height="40" rx="5" fill="#161626" stroke="#2A2A3E" strokeWidth="2"/>
            <rect x="105" y="113" width="48" height="30" rx="3" fill="#162E4A"/>
            <ellipse cx="129" cy="128" rx="19" ry="10" fill="#0C2040" opacity="0.65"/>
            <circle cx="150" cy="140" r="1.8" fill="#FF4040" opacity="0.9"/>
          </g>
        );})()}

        {/* CHAIR */}
        {fIn("f_chair","living") && (()=>{ const {tx,ty}=fPos("f_chair"); return (
          <g transform={`translate(${105+tx},${184+ty})`} filter="url(#lvShadow)">
            <ellipse cx="22" cy="30" rx="22" ry="5" fill="rgba(0,0,0,0.22)"/>
            <rect x="3" y="22" width="6" height="8" rx="3" fill="#543010"/>
            <rect x="33" y="22" width="6" height="8" rx="3" fill="#543010"/>
            <rect x="0" y="5" width="9" height="23" rx="4.5" fill="#7A4818"/>
            <rect x="33" y="5" width="9" height="23" rx="4.5" fill="#7A4818"/>
            <rect x="2" y="2" width="38" height="13" rx="5.5" fill="#8A5820"/>
            <rect x="4" y="3" width="34" height="9" rx="4" fill="#A87038"/>
            <rect x="1" y="13" width="40" height="18" rx="5" fill="#8A5820"/>
            <rect x="3" y="14" width="36" height="15" rx="4" fill="#A87038"/>
          </g>
        );})()}

        {/* PICTURE */}
        {fIn("f_picture","living") && (()=>{ const {tx,ty}=fPos("f_picture"); return (
          <g filter="url(#lvShadow)" transform={`translate(${tx},${ty})`}>
            <rect x="160" y="107" width="38" height="28" rx="3" fill="#7A5620" stroke="#9A7638" strokeWidth="2"/>
            <rect x="163" y="110" width="32" height="22" rx="2" fill="#9AD0EC"/>
            <circle cx="179" cy="117" r="5" fill="#FFD838" opacity="0.9"/>
            <ellipse cx="166" cy="123" rx="5" ry="6" fill="#288020" opacity="0.82"/>
            <ellipse cx="185" cy="125" rx="4" ry="5" fill="#389830" opacity="0.78"/>
          </g>
        );})()}

        {/* CLOCK */}
        {fIn("f_clock","living") && (()=>{ const {tx,ty}=fPos("f_clock"); return (
          <g filter="url(#lvShadow)" transform={`translate(${tx},${ty})`}>
            <circle cx="208" cy="114" r="11" fill="#F6ECD6" stroke="#8A5E28" strokeWidth="2"/>
            <circle cx="208" cy="114" r="9" fill="#FFF8E8"/>
            <circle cx="208" cy="114" r="1.8" fill="#2A1608"/>
            <line x1="208" y1="114" x2="208" y2="107" stroke="#1A0808" strokeWidth="1.8" strokeLinecap="round"/>
            <line x1="208" y1="114" x2="212" y2="116" stroke="#1A0808" strokeWidth="1.3" strokeLinecap="round"/>
          </g>
        );})()}

        {/* LAMP */}
        {fIn("f_lamp","living") && (()=>{ const {tx,ty}=fPos("f_lamp"); return (
          <g transform={`translate(${tx},${ty})`}>
            <rect x="224" y="172" width="4" height="34" rx="2" fill="#A08878"/>
            <path d="M216,172 Q226,162 236,172 L234,178 Q226,175 218,178Z" fill="#EED870" opacity="0.94"/>
            <ellipse cx="226" cy="206" rx="10" ry="4" fill="rgba(0,0,0,0.25)"/>
          </g>
        );})()}

        {/* FISH TANK */}
        {fIn("f_fishtank","living") && (()=>{ const {tx,ty}=fPos("f_fishtank"); return (
          <g filter="url(#lvShadow)" transform={`translate(${tx},${ty})`}>
            <rect x="156" y="183" width="52" height="8" rx="3" fill="#6A4618"/>
            <rect x="155" y="156" width="54" height="30" rx="5" fill="#D4EEF6" stroke="#88C4DE" strokeWidth="2" opacity="0.92"/>
            <rect x="157" y="158" width="50" height="26" rx="4" fill="#183C5A" opacity="0.78"/>
            <ellipse cx="182" cy="180" rx="22" ry="4" fill="#D0A868" opacity="0.82"/>
            <ellipse cx="170" cy="169" rx="5.5" ry="3.5" fill="#FF6030" opacity="0.92"/>
            <path d="M165,169 L162,166 L162,172Z" fill="#FF6030" opacity="0.92"/>
            <ellipse cx="188" cy="164" rx="5" ry="3" fill="#40C8F0" opacity="0.92"/>
            {[163,178,194].map((cx,i)=>(
              <circle key={i} cx={cx} cy={[161,158,161][i]} r={2.5} fill="none" stroke="#50C8E8" strokeWidth="1.2" opacity="0.65"/>
            ))}
          </g>
        );})()}

        {/* PLANT */}
        {fIn("f_plant","living") && (()=>{ const {tx,ty}=fPos("f_plant"); return (
          <g filter="url(#lvShadow)" transform={`translate(${tx},${ty})`}>
            <rect x="236" y="193" width="13" height="13" rx="4" fill="#C84E18"/>
            <ellipse cx="242" cy="189" rx="10" ry="9" fill="#287018"/>
            <ellipse cx="236" cy="184" rx="8" ry="8" fill="#349020"/>
            <ellipse cx="248" cy="183" rx="8" ry="8" fill="#287818"/>
          </g>
        );})()}

        {/* FLOOR */}
        <rect x="0" y="204" width="400" height="44" fill="url(#lvFloor)"/>
        {[0,1,2,3,4,5,6].map(i=>(
          <rect key={i} x={i*58} y="204" width="57.5" height="44" fill="none" stroke="rgba(100,70,18,0.13)" strokeWidth="1.3"/>
        ))}
        {/* RUG */}
        <ellipse cx="185" cy="220" rx="120" ry="15" fill="url(#lvRug)" opacity="0.7"/>
        <ellipse cx="185" cy="220" rx="110" ry="12" fill="none" stroke="#9A5E20" strokeWidth="2.2" opacity="0.4"/>

        {/* BALL */}
        <g opacity={activity==="playing"?1:0.5}>
          <ellipse cx="290" cy="222" rx="12" ry="4" fill="rgba(0,0,0,0.22)"/>
          <circle cx="290" cy="209" r="13" fill="#E02828"/>
          <path d="M279,199 Q290,193 301,199" stroke="white" strokeWidth="2" fill="none" opacity="0.87"/>
          <path d="M278,209 Q290,215 302,209" stroke="white" strokeWidth="2" fill="none" opacity="0.87"/>
          <path d="M286,194 Q281,209 286,221" stroke="white" strokeWidth="2" fill="none" opacity="0.87"/>
          <path d="M294,194 Q299,209 294,221" stroke="white" strokeWidth="2" fill="none" opacity="0.87"/>
        </g>

        {/* DOORWAYS */}
        <Doorway side="right" toRoom="kitchen" toLabel="Kitchen" toEmoji="🍳" color="#F59E0B" onClick={()=>onGoTo("kitchen")}/>

        {/* PET */}
        <RoomPet petIdx={petIdx} activity={activity} stage={stage} equipped={equipped} x={petX}/>

        {/* Room label */}
        <rect x="148" y="232" width="72" height="13" rx="6.5" fill="rgba(0,0,0,0.35)"/>
        <text x="184" y="242" textAnchor="middle" fontSize="7.5" fill="rgba(255,255,255,0.6)" fontWeight="800" fontFamily="sans-serif">🛋️ Living Room</text>
      </g>
    </svg>
  );
}

// ── KITCHEN ────────────────────────────────────────────────────────
function KitchenRoom({ petIdx, activity, hunger, stage, furniture, equipped, onGoTo }) {
  const petX = activity==="eating" ? 185 : 185;
  return (
    <svg width="100%" height="100%" viewBox="0 0 400 248" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="ktWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FFFDE8"/><stop offset="100%" stopColor="#F2EAC0"/></linearGradient>
        <linearGradient id="ktFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#D0C898"/><stop offset="100%" stopColor="#A89860"/></linearGradient>
        <filter id="ktShadow"><feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="rgba(0,0,0,0.28)"/></filter>
        <clipPath id="ktClip"><rect width="400" height="248"/></clipPath>
      </defs>
      <g clipPath="url(#ktClip)">
        {/* SKY */}
        <rect width="400" height="100" fill="#B8E6F8"/>
        <ellipse cx="70" cy="22" rx="36" ry="13" fill="white" opacity="0.9"/>
        <ellipse cx="55" cy="28" rx="24" ry="11" fill="white" opacity="0.9"/>
        <ellipse cx="300" cy="18" rx="30" ry="11" fill="white" opacity="0.85"/>

        {/* WALL with tile backsplash */}
        <rect x="0" y="96" width="400" height="112" fill="url(#ktWall)"/>
        <rect x="0" y="96" width="400" height="56" fill="#F5F0DC"/>
        {[0,1,2,3,4,5,6,7,8,9].map(i=>[0,1].map(j=>(
          <rect key={`t${i}${j}`} x={i*44} y={96+j*28} width="43" height="27" rx="1" fill="none" stroke="rgba(180,160,100,0.35)" strokeWidth="1.2"/>
        )))}
        <rect x="0" y="152" width="400" height="4" fill="#D4C880" opacity="0.5"/>

        {/* KITCHEN WINDOW */}
        <rect x="160" y="100" width="80" height="52" rx="4" fill="#C8ECFF" stroke="#C4A038" strokeWidth="2.2"/>
        <line x1="200" y1="100" x2="200" y2="152" stroke="#C4A038" strokeWidth="2"/>
        <line x1="160" y1="126" x2="240" y2="126" stroke="#C4A038" strokeWidth="2"/>
        {[[162,102,36,22],[202,102,36,22],[162,128,36,22],[202,128,36,22]].map(([x,y,w,h],i)=>(
          <rect key={i} x={x} y={y} width={w} height={h} rx="2" fill="#B8E4F8" opacity="0.55"/>
        ))}
        {/* Herb box */}
        <rect x="157" y="150" width="86" height="7" rx="3" fill="#8A6030"/>
        <ellipse cx="172" cy="148" rx="9" ry="8" fill="#38A028"/>
        <ellipse cx="188" cy="146" rx="8" ry="9" fill="#48B830"/>
        <ellipse cx="210" cy="147" rx="8" ry="8" fill="#38A028"/>
        <ellipse cx="225" cy="149" rx="7" ry="7" fill="#50C838"/>

        {/* LEFT COUNTER + CABINETS */}
        <rect x="0" y="148" width="138" height="10" rx="2" fill="#D0C890" stroke="#A89860" strokeWidth="1.5"/>
        <rect x="0" y="156" width="138" height="48" fill="#7A5830"/>
        {[2,48,94].map((x,i)=><rect key={i} x={x} y={158} width={42} height={44} rx="2" fill="#8A6838"/>)}
        {[23,69,115].map(x=><circle key={x} cx={x} cy="180" r="3.5" fill="#C0A060" stroke="#A08040" strokeWidth="1"/>)}

        {/* RIGHT COUNTER */}
        <rect x="262" y="148" width="138" height="10" rx="2" fill="#D0C890" stroke="#A89860" strokeWidth="1.5"/>
        <rect x="262" y="156" width="138" height="48" fill="#7A5830"/>
        {[264,310,356].map((x,i)=><rect key={i} x={x} y={158} width={42} height={44} rx="2" fill="#8A6838"/>)}
        {[285,331,377].map(x=><circle key={x} cx={x} cy="180" r="3.5" fill="#C0A060" stroke="#A08040" strokeWidth="1"/>)}

        {/* STOVE */}
        <rect x="272" y="140" width="52" height="18" rx="3" fill="#888890" stroke="#666670" strokeWidth="1.5"/>
        <rect x="276" y="143" width="44" height="12" rx="2" fill="#404050"/>
        {[286,304,320].map((x,i)=>(
          <circle key={i} cx={x} cy="149" r="4.5" fill="#303038" stroke="#202028" strokeWidth="1.2"/>
        ))}
        {/* Pot */}
        <ellipse cx="304" cy="141" rx="13" ry="5" fill="#606060"/>
        <rect x="293" y="128" width="22" height="13" rx="3" fill="#808080"/>
        <rect x="291" y="127" width="26" height="4" rx="2" fill="#909090"/>
        <path d="M299,124 Q297,118 300,112" stroke="rgba(200,220,255,0.7)" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
        <path d="M306,122 Q304,116 307,110" stroke="rgba(200,220,255,0.6)" strokeWidth="1.8" fill="none" strokeLinecap="round"/>

        {/* FRIDGE */}
        <rect x="6" y="100" width="50" height="100" rx="5" fill="#E8E8EE" stroke="#C0C0C8" strokeWidth="2"/>
        <rect x="8" y="102" width="46" height="44" rx="3" fill="#F0F0F8"/>
        <rect x="8" y="148" width="46" height="50" rx="3" fill="#E8E8F0"/>
        <rect x="10" y="104" width="42" height="40" rx="2" fill="#FAFAFF" opacity="0.8"/>
        <circle cx="48" cy="124" r="2.8" fill="#888898" stroke="#6A6A78" strokeWidth="1"/>
        <circle cx="48" cy="165" r="2.8" fill="#888898" stroke="#6A6A78" strokeWidth="1"/>
        <rect x="14" y="110" width="8" height="7" rx="1.5" fill="#FFB8C0"/>
        <rect x="24" y="110" width="24" height="3" rx="1.5" fill="#E0E0E8"/>
        <rect x="24" y="116" width="18" height="3" rx="1.5" fill="#E0E0E8"/>

        {/* MICROWAVE */}
        <rect x="96" y="120" width="50" height="28" rx="4" fill="#404048" stroke="#303038" strokeWidth="1.5"/>
        <rect x="100" y="124" width="30" height="20" rx="2" fill="#181820" stroke="#282830" strokeWidth="1"/>
        <rect x="132" y="122" width="10" height="7" rx="2" fill="#505060"/>
        {[0,1,2].map(i=><rect key={i} x={134} y={124+i*2.8} width={6} height={2} rx={1} fill="#A0A0B0"/>)}
        <circle cx="137" cy="133" r="2.8" fill="#30C060"/>

        {/* FLOOR */}
        <rect x="0" y="204" width="400" height="44" fill="url(#ktFloor)"/>
        {[0,1,2,3,4,5,6].map(i=>(
          <rect key={"ft"+i} x={i*58} y="204" width="57.5" height="22" fill="none" stroke="rgba(120,90,30,0.18)" strokeWidth="1.2"/>
        ))}
        {[0,1,2,3,4,5,6].map(i=>(
          <rect key={"fb"+i} x={i*58+29} y="226" width="57.5" height="22" fill="none" stroke="rgba(120,90,30,0.18)" strokeWidth="1.2"/>
        ))}

        {/* KITCHEN TABLE */}
        <rect x="143" y="195" width="114" height="10" rx="5" fill="#9A7038" stroke="#7A5820" strokeWidth="1.5"/>
        <rect x="157" y="204" width="7" height="28" rx="3.5" fill="#7A5828"/>
        <rect x="236" y="204" width="7" height="28" rx="3.5" fill="#7A5828"/>
        {/* Checkered cloth */}
        <rect x="145" y="184" width="110" height="13" rx="4" fill="#FFFAF0"/>
        {[0,1,2,3,4,5].map(i=>(
          <rect key={i} x={147+i*18} y="184" width="8" height="6" rx="1" fill="#FFD0D8" opacity="0.65"/>
        ))}
        {[0,1,2,3,4,5].map(i=>(
          <rect key={i} x={156+i*18} y="190" width="8" height="6" rx="1" fill="#FFD0D8" opacity="0.65"/>
        ))}

        {/* FOOD BOWL */}
        <g opacity={activity==="eating"?1:0.6}>
          <ellipse cx="200" cy="218" rx="28" ry="7.5" fill="rgba(0,0,0,0.2)"/>
          <path d="M180,206 Q200,217 220,206" fill="#A8A8B8"/>
          <path d="M180,206 Q200,198 220,206 Q200,217 180,206Z" fill="#C8C8D0"/>
          <ellipse cx="200" cy="205" rx="16.5" ry="7" fill="#B0B0BC"/>
          <ellipse cx="200" cy="204" rx="13.5" ry="5.5" fill={hunger<30?"#F8F8F8":"#D06030"}/>
          {hunger>=30 && <>
            <circle cx="194" cy="203" r="3" fill="#C03E18" opacity="0.87"/>
            <circle cx="201" cy="201" r="2.6" fill="#E07020" opacity="0.87"/>
            <circle cx="208" cy="203" r="2.3" fill="#B83008" opacity="0.87"/>
          </>}
          {activity==="eating" && <>
            <path d="M188,197 Q192,190 190,184" stroke="#F0D060" strokeWidth="2" fill="none" strokeLinecap="round"/>
            <path d="M200,195 Q202,187 200,181" stroke="#F0D060" strokeWidth="2" fill="none" strokeLinecap="round"/>
            <path d="M212,197 Q208,190 210,184" stroke="#F0D060" strokeWidth="2" fill="none" strokeLinecap="round"/>
          </>}
        </g>

        {/* DOORWAYS */}
        <Doorway side="left"  toRoom="living"  toLabel="Living Rm" toEmoji="🛋️" color="#FB923C" onClick={()=>onGoTo("living")}/>
        <Doorway side="right" toRoom="bedroom" toLabel="Bedroom"   toEmoji="🛏️" color="#A78BFA" onClick={()=>onGoTo("bedroom")}/>

        {/* PET */}
        <RoomPet petIdx={petIdx} activity={activity} stage={stage} equipped={equipped} x={petX}/>

        {/* Room label */}
        <rect x="158" y="232" width="60" height="13" rx="6.5" fill="rgba(0,0,0,0.35)"/>
        <text x="188" y="242" textAnchor="middle" fontSize="7.5" fill="rgba(255,255,255,0.6)" fontWeight="800" fontFamily="sans-serif">🍳 Kitchen</text>
      </g>
    </svg>
  );
}

// ── BEDROOM ────────────────────────────────────────────────────────
function BedroomRoom({ petIdx, activity, stage, furniture, equipped, onGoTo }) {
  const fIn = (id, room) => furniture[id] && (furniture[id]===true || furniture[id].room===room || furniture[id].zone==="unplaced");
  const ITEM_CENTERS_BR = {
    f_clock:{x:230,y:114}, f_picture:{x:186,y:121}, f_plant:{x:286,y:188},
    f_lamp:{x:123,y:173}, f_chair:{x:127,y:197}, f_blanket:{x:200,y:197},
  };
  const fPos = (id) => { const f=furniture[id]; if(!f||f===true||!f.x) return {tx:0,ty:0}; const c=ITEM_CENTERS_BR[id]||{x:200,y:180}; return {tx:f.x-c.x,ty:f.y-c.y}; };
  const isNight = activity==="sleeping";
  const petX = 175;
  const sky1=isNight?"#040A18":"#9088C8", sky2=isNight?"#0C1628":"#C0B8E8";
  const w1=isNight?"#1C2230":"#EEE8FF", w2=isNight?"#101420":"#DDD4F8";
  const f1=isNight?"#181C28":"#9080C8", f2=isNight?"#0E1018":"#6858A8";
  return (
    <svg width="100%" height="100%" viewBox="0 0 400 248" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="brSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={sky1}/><stop offset="100%" stopColor={sky2}/></linearGradient>
        <linearGradient id="brWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={w1}/><stop offset="100%" stopColor={w2}/></linearGradient>
        <linearGradient id="brFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={f1}/><stop offset="100%" stopColor={f2}/></linearGradient>
        <radialGradient id="brLampGlow" cx="50%" cy="30%" r="80%"><stop offset="0%" stopColor="#FFE87070"/><stop offset="100%" stopColor="#FFE87000"/></radialGradient>
        <filter id="brGlow"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="brShadow"><feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="rgba(0,0,0,0.35)"/></filter>
        <clipPath id="brClip"><rect width="400" height="248"/></clipPath>
      </defs>
      <g clipPath="url(#brClip)">
        {/* SKY */}
        <rect width="400" height="106" fill="url(#brSky)"/>
        {isNight && [[36,11,1.7],[93,5,1.3],[160,16,2.0],[242,7,1.4],[304,14,2.1],[16,23,1.2],[280,21,1.4]].map(([x,y,r],i)=>(
          <circle key={i} cx={x} cy={y} r={r} fill="white" opacity={0.35+i%4*0.18}/>
        ))}
        {isNight && <>
          <circle cx="340" cy="32" r="22" fill="#F8EE96" filter="url(#brGlow)" opacity="0.9"/>
          <circle cx="331" cy="25" r="18" fill="#060C1A"/>
        </>}
        {!isNight && <>
          <ellipse cx="80" cy="22" rx="36" ry="13" fill="white" opacity="0.9"/>
          <ellipse cx="65" cy="29" rx="24" ry="11" fill="white" opacity="0.88"/>
          <ellipse cx="250" cy="18" rx="30" ry="11" fill="white" opacity="0.88"/>
        </>}

        {/* WALL with dot/star pattern */}
        <rect x="0" y="100" width="400" height="106" fill="url(#brWall)"/>
        {isNight
          ? [40,90,140,190,240,290,360].map(x=>[112,132,152,172,190].map(y=>(
              <circle key={`s${x}${y}`} cx={x} cy={y} r="1.2" fill="rgba(200,200,255,0.15)"/>
            )))
          : [40,90,140,190,240,290,360].map(x=>[112,132,152,172,190].map(y=>(
              <circle key={`d${x}${y}`} cx={x} cy={y} r="1.4" fill="rgba(180,160,220,0.18)"/>
            )))
        }
        <rect x="0" y="196" width="400" height="8" fill={isNight?"#1A1C2E":"#B0A0D8"} opacity="0.6"/>

        {/* WINDOW with curtains */}
        <rect x="16" y="108" width="68" height="64" rx="4" fill={isNight?"#1A2E58":"#C8ECFF"} stroke={isNight?"#2A3050":"#9080C8"} strokeWidth="2.2"/>
        <line x1="50" y1="108" x2="50" y2="172" stroke={isNight?"#2A3050":"#9080C8"} strokeWidth="2"/>
        <line x1="16" y1="140" x2="84" y2="140" stroke={isNight?"#2A3050":"#9080C8"} strokeWidth="2"/>
        {[[18,110,30,28],[52,110,30,28],[18,142,30,28],[52,142,30,28]].map(([x,y,w,h],i)=>(
          <rect key={i} x={x} y={y} width={w} height={h} rx="2" fill={isNight?"#081424":"#B8D4F8"} opacity="0.55"/>
        ))}
        <path d="M12,108 Q6,130 10,172 L22,172 Q16,150 18,108Z" fill={isNight?"#2A1848":"#D8C0F8"} opacity="0.9"/>
        <path d="M84,108 Q90,130 86,172 L74,172 Q80,150 78,108Z" fill={isNight?"#2A1848":"#D8C0F8"} opacity="0.9"/>
        <path d="M13,108 Q50,120 86,108" stroke={isNight?"#3A2860":"#C8A0E8"} strokeWidth="4" fill="none"/>
        {isNight && [[28,120,1.4],[60,115,1.2],[46,130,1.6],[72,126,1.1]].map(([x,y,r],i)=>(
          <circle key={i} cx={x} cy={y} r={r} fill="white" opacity="0.6"/>
        ))}

        {/* NIGHTSTAND */}
        <rect x="104" y="182" width="38" height="26" rx="4" fill={isNight?"#2A2040":"#4A3860"} stroke={isNight?"#3A3060":"#6A5888"} strokeWidth="1.5"/>
        <rect x="106" y="184" width="34" height="11" rx="2" fill={isNight?"#322848":"#5A4878"}/>
        <circle cx="123" cy="190" r="2.8" fill={isNight?"#6A5888":"#8A78A8"}/>
        {/* Lamp on nightstand */}
        <g filter={isNight?"url(#brGlow)":""}>
          {isNight && <ellipse cx="123" cy="176" rx="32" ry="25" fill="url(#brLampGlow)" opacity="0.9"/>}
          <rect x="121" y="172" width="4" height="11" rx="2" fill="#A08878"/>
          <path d="M114,172 Q123,164 132,172 L130,177 Q123,174 116,177Z" fill={isNight?"#F8E888":"#EED870"} opacity="0.94"/>
          {isNight && <circle cx="123" cy="173" r="3" fill="#FFF8A0" opacity="0.95" filter="url(#brGlow)"/>}
        </g>

        {/* DRESSER */}
        <rect x="320" y="142" width="74" height="66" rx="5" fill={isNight?"#221830":"#3A2A58"} stroke={isNight?"#302040":"#5A4878"} strokeWidth="2"/>
        {[144,159,174,189].map((y,i)=>(
          <rect key={i} x={323} y={y} width={68} height={13} rx={2} fill={isNight?"#2C2040":"#4A3868"}/>
        ))}
        {[144,159,174,189].map((y,i)=>(
          <circle key={i} cx={357} cy={y+6.5} r="3.2" fill={isNight?"#6A5888":"#8A78A8"}/>
        ))}
        {/* Mirror above dresser */}
        <rect x="326" y="106" width="62" height="38" rx="5" fill={isNight?"#1A1C2C":"#D8D0F0"} stroke={isNight?"#3A3060":"#8070B8"} strokeWidth="2.2"/>
        <rect x="330" y="110" width="54" height="30" rx="3" fill={isNight?"#0C0E1C":"rgba(200,190,230,0.4)"}/>
        <path d="M334 113 Q340 111 344 117" stroke="rgba(255,255,255,0.6)" strokeWidth="2" strokeLinecap="round" fill="none"/>

        {/* CLOCK */}
        {fIn("f_clock","bedroom") && (()=>{ const {tx,ty}=fPos("f_clock"); return (
          <g transform={`translate(${tx},${ty})`}>
            <circle cx="230" cy="114" r="12" fill={isNight?"#1C1830":"#F0EAF8"} stroke={isNight?"#4A3870":"#8870B8"} strokeWidth="2"/>
            <circle cx="230" cy="114" r="10" fill={isNight?"#241E38":"#FAF6FF"}/>
            <line x1="230" y1="114" x2="230" y2="107" stroke={isNight?"#C0B0E0":"#1A0828"} strokeWidth="1.8" strokeLinecap="round"/>
            <line x1="230" y1="114" x2="234" y2="116" stroke={isNight?"#C0B0E0":"#1A0828"} strokeWidth="1.3" strokeLinecap="round"/>
          </g>
        );})()}

        {/* PICTURE */}
        {fIn("f_picture","bedroom") && (()=>{ const {tx,ty}=fPos("f_picture"); return (
          <g transform={`translate(${tx},${ty})`}>
            <rect x="168" y="107" width="36" height="28" rx="3" fill={isNight?"#2A1C40":"#7A5620"} stroke={isNight?"#4A3868":"#9A7638"} strokeWidth="2"/>
            <rect x="171" y="110" width="30" height="22" rx="2" fill={isNight?"#180E2C":"#9AD0EC"}/>
            {isNight
              ? [[178,118,5,"#6880F8"],[194,122,4,"#A888E8"]].map(([x,y,r,c],i)=>(
                  <circle key={i} cx={x} cy={y} r={r} fill={c} opacity="0.8"/>
                ))
              : <>
                  <circle cx="186" cy="116" r="4.5" fill="#FFD838" opacity="0.9"/>
                  <ellipse cx="175" cy="123" rx="4.5" ry="5.5" fill="#288020" opacity="0.82"/>
                </>
            }
          </g>
        );})()}

        {/* BED */}
        <rect x="112" y="216" width="184" height="8" rx="4" fill="rgba(0,0,0,0.25)"/>
        <rect x="114" y="197" width="180" height="23" rx="5" fill={isNight?"#4A3460":"#6A5090"}/>
        <rect x="114" y="197" width="180" height="8" rx="4" fill={isNight?"#5A4470":"#7A6098"}/>
        <rect x="116" y="186" width="176" height="17" rx="6.5" fill={isNight?"#F0EAD8":"#FFF0E8"}/>
        <rect x="118" y="188" width="172" height="13" rx="5.5" fill="#FFF8F0" opacity="0.9"/>
        {/* Pillows */}
        <rect x="120" y="179" width="52" height="15" rx="6.5" fill="white"/>
        <rect x="122" y="181" width="48" height="11" rx="5.5" fill={isNight?"#EEE8FF":"#F0EEFF"} opacity="0.9"/>
        <rect x="182" y="179" width="52" height="15" rx="6.5" fill="white"/>
        <rect x="184" y="181" width="48" height="11" rx="5.5" fill={isNight?"#EEE8FF":"#F0EEFF"} opacity="0.9"/>
        {/* Blanket */}
        <path d="M120,194 Q200,185 280,194 L280,205 Q200,197 120,205Z"
          fill={fIn("f_blanket","bedroom")?"#D048A8":(isNight?"#5068C0":"#8070C0")} opacity={fIn("f_blanket","bedroom")?0.92:0.85}/>
        {fIn("f_blanket","bedroom") && (
          <path d="M122,196 Q200,188 278,196" stroke="#FF9AC8" strokeWidth="1.5" fill="none" opacity="0.6"/>
        )}
        {/* Headboard */}
        <rect x="111" y="173" width="16" height="34" rx="6.5" fill={isNight?"#2A1838":"#4A3060"}/>
        <rect x="273" y="173" width="16" height="34" rx="6.5" fill={isNight?"#2A1838":"#4A3060"}/>
        <rect x="110" y="173" width="180" height="11" rx="5.5" fill={isNight?"#321C42":"#5A3878"}/>
        {/* Stars when sleeping */}
        {activity==="sleeping" && [155,175,200,225,245].map((x,i)=>(
          <text key={i} x={x} y="183" fontSize="9" fill="#FFD700" textAnchor="middle" opacity="0.85">&#x2605;</text>
        ))}
        {isNight && <ellipse cx="200" cy="192" rx="60" ry="18" fill="rgba(255,220,120,0.07)"/>}

        {/* PLANT */}
        {fIn("f_plant","bedroom") && (()=>{ const {tx,ty}=fPos("f_plant"); return (
          <g transform={`translate(${tx},${ty})`}>
            <rect x="280" y="194" width="13" height="13" rx="4" fill="#8A3A10"/>
            <ellipse cx="286" cy="190" rx="10" ry="9" fill={isNight?"#1E6018":"#287018"}/>
            <ellipse cx="280" cy="185" rx="8" ry="8" fill={isNight?"#247020":"#349020"}/>
            <ellipse cx="292" cy="185" rx="8" ry="7" fill={isNight?"#1E6818":"#287818"}/>
          </g>
        );})()}

        {/* FLOOR */}
        <rect x="0" y="204" width="400" height="44" fill="url(#brFloor)"/>
        {[0,1,2,3,4,5,6].map(i=>(
          <rect key={i} x={i*58} y="204" width="57.5" height="44" fill="none" stroke={isNight?"rgba(0,0,0,0.12)":"rgba(80,60,100,0.13)"} strokeWidth="1.3"/>
        ))}
        <ellipse cx="200" cy="221" rx="100" ry="13" fill={isNight?"rgba(80,60,120,0.38)":"rgba(160,140,200,0.32)"}/>
        <ellipse cx="200" cy="221" rx="90" ry="10" fill="none" stroke={isNight?"rgba(100,80,140,0.38)":"rgba(140,120,180,0.32)"} strokeWidth="2"/>

        {isNight && <rect width="400" height="248" fill="rgba(0,8,28,0.18)"/>}

        {/* DOORWAYS */}
        <Doorway side="left"  toRoom="kitchen"  toLabel="Kitchen"  toEmoji="🍳" color="#F59E0B" onClick={()=>onGoTo("kitchen")}/>
        <Doorway side="right" toRoom="bathroom" toLabel="Bathroom" toEmoji="🛁" color="#38BDF8" onClick={()=>onGoTo("bathroom")}/>

        {/* PET */}
        <RoomPet petIdx={petIdx} activity={activity} stage={stage} equipped={equipped} x={petX}/>

        {/* Room label */}
        <rect x="155" y="232" width="66" height="13" rx="6.5" fill="rgba(0,0,0,0.35)"/>
        <text x="188" y="242" textAnchor="middle" fontSize="7.5" fill="rgba(255,255,255,0.6)" fontWeight="800" fontFamily="sans-serif">🛏️ Bedroom</text>
      </g>
    </svg>
  );
}

// ── BATHROOM ───────────────────────────────────────────────────────
function BathroomRoom({ petIdx, activity, stage, equipped, onGoTo }) {
  const petX = 175;
  return (
    <svg width="100%" height="100%" viewBox="0 0 400 248" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="btWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#F0FAFF"/><stop offset="100%" stopColor="#D8F0F8"/></linearGradient>
        <linearGradient id="btFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#D8EEF4"/><stop offset="100%" stopColor="#A8C8D8"/></linearGradient>
        <filter id="btShadow"><feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="rgba(0,0,0,0.28)"/></filter>
        <clipPath id="btClip"><rect width="400" height="248"/></clipPath>
      </defs>
      <g clipPath="url(#btClip)">
        {/* Ceiling */}
        <rect width="400" height="100" fill="#E8F8FF"/>
        <rect x="135" y="96" width="130" height="7" rx="3.5" fill="#F0F8FF" stroke="#C0D8E8" strokeWidth="1.5"/>
        <ellipse cx="200" cy="100" rx="75" ry="28" fill="rgba(220,240,255,0.4)"/>

        {/* WALL — square tiles */}
        <rect x="0" y="96" width="400" height="112" fill="url(#btWall)"/>
        {[0,1,2,3,4,5,6,7,8,9].map(i=>[0,1,2,3].map(j=>(
          <rect key={`wt${i}${j}`} x={i*44} y={96+j*28} width="43" height="27" rx="1"
            fill={((i+j)%2===0)?"rgba(200,230,245,0.28)":"rgba(175,215,238,0.22)"}
            stroke="rgba(140,180,200,0.32)" strokeWidth="1"/>
        )))}
        <rect x="0" y="152" width="400" height="5" fill="rgba(80,180,220,0.2)"/>
        {[0,1,2,3,4,5,6,7,8].map(i=>(
          <rect key={i} x={i*46} y="152" width="44" height="5" rx="1" fill="rgba(80,180,220,0.25)" stroke="rgba(140,200,220,0.4)" strokeWidth="0.8"/>
        ))}

        {/* FROSTED WINDOW */}
        <rect x="290" y="106" width="58" height="54" rx="5" fill="#E0F4FF" stroke="#A0CCD8" strokeWidth="2.2"/>
        <line x1="319" y1="106" x2="319" y2="160" stroke="#A0CCD8" strokeWidth="2"/>
        <line x1="290" y1="133" x2="348" y2="133" stroke="#A0CCD8" strokeWidth="2"/>
        {[[292,108,25,23],[320,108,26,23],[292,135,25,23],[320,135,26,23]].map(([x,y,w,h],i)=>(
          <rect key={i} x={x} y={y} width={w} height={h} rx="2" fill="rgba(180,220,240,0.48)"/>
        ))}
        {[295,305,315,325,335,345].map((x,i)=>[111,121,138,148].map(y=>(
          <rect key={`fr${x}${y}`} x={x} y={y} width="6" height="6" rx="1" fill="rgba(255,255,255,0.17)"/>
        )))}

        {/* MIRROR above sink */}
        <rect x="30" y="104" width="68" height="52" rx="6" fill="#D8F0F8" stroke="#90B8C8" strokeWidth="2.2"/>
        <rect x="33" y="107" width="62" height="46" rx="4" fill="rgba(210,238,250,0.55)"/>
        <path d="M36 110 Q42 108 46 114" stroke="rgba(255,255,255,0.65)" strokeWidth="2.5" strokeLinecap="round" fill="none"/>
        <path d="M36 120 Q40 118 42 122" stroke="rgba(255,255,255,0.45)" strokeWidth="1.8" strokeLinecap="round" fill="none"/>

        {/* SINK */}
        <rect x="14" y="157" width="100" height="10" rx="3" fill="#D0DDE8" stroke="#A8B8C8" strokeWidth="1.5"/>
        <rect x="14" y="165" width="100" height="39" fill="#B8C8D8" stroke="#90A0B0" strokeWidth="1.5"/>
        {/* Two basins */}
        <ellipse cx="34" cy="184" rx="13" ry="9" fill="#D8EEF8" stroke="#90B0C8" strokeWidth="1.5"/>
        <ellipse cx="34" cy="184" rx="11" ry="7.5" fill="#E8F4FC"/>
        <ellipse cx="74" cy="184" rx="13" ry="9" fill="#D8EEF8" stroke="#90B0C8" strokeWidth="1.5"/>
        <ellipse cx="74" cy="184" rx="11" ry="7.5" fill="#E8F4FC"/>
        {/* Faucets */}
        <rect x="30" y="163" width="8" height="6" rx="3" fill="#C0C8D8"/>
        <rect x="70" y="163" width="8" height="6" rx="3" fill="#C0C8D8"/>
        {/* Soap bottle */}
        <rect x="94" y="157" width="16" height="6" rx="3" fill="#FFB8C8" opacity="0.9"/>
        <rect x="95" y="155" width="14" height="5" rx="2.5" fill="#FF90A8" opacity="0.9"/>

        {/* TOILET */}
        <rect x="298" y="176" width="66" height="32" rx="12" fill="#E8F2F8" stroke="#B0C8D8" strokeWidth="2"/>
        <ellipse cx="331" cy="192" rx="29" ry="13" fill="#D8EEF8" stroke="#A8C4D4" strokeWidth="1.5"/>
        <ellipse cx="331" cy="192" rx="26" ry="11" fill="#E8F4FC"/>
        <rect x="294" y="162" width="74" height="17" rx="6" fill="#E0EEF8" stroke="#B0C8D8" strokeWidth="2"/>
        <rect x="296" y="164" width="70" height="13" rx="5" fill="#EEF6FC"/>

        {/* TOWEL RACK */}
        <rect x="155" y="148" width="90" height="5" rx="2.5" fill="#C0B090" stroke="#A09070" strokeWidth="1.2"/>
        <rect x="155" y="146" width="7" height="8" rx="2" fill="#A89870"/>
        <rect x="238" y="146" width="7" height="8" rx="2" fill="#A89870"/>
        <path d="M162,153 Q184,158 207,153 L207,164 Q184,162 162,164Z" fill="#FF8898" opacity="0.88"/>
        <path d="M210,153 Q224,157 243,153 L243,164 Q224,162 210,164Z" fill="#80C8F0" opacity="0.88"/>
        <line x1="167" y1="158" x2="204" y2="158" stroke="white" strokeWidth="1.5" opacity="0.5"/>
        <line x1="215" y1="158" x2="240" y2="158" stroke="white" strokeWidth="1.5" opacity="0.5"/>

        {/* BATHTUB */}
        <ellipse cx="200" cy="226" rx="88" ry="7" fill="rgba(0,0,0,0.16)"/>
        <path d="M114,179 Q114,225 200,228 Q286,225 286,179 L114,179Z" fill="#E8EEF8" stroke="#C0C8D8" strokeWidth="2"/>
        {/* Water */}
        <path d="M116,196 Q200,208 284,196 L284,222 Q200,228 116,222Z" fill={activity==="bathing"?"#44A0D8":"#2878A8"} opacity="0.74"/>
        {activity==="bathing" && (
          <ellipse cx="200" cy="200" rx="68" ry="6" fill="rgba(96,216,248,0.45)"/>
        )}
        <path d="M117,196 Q158,192 200,196 Q242,200 283,196" stroke="white" strokeWidth="1.8" fill="none" opacity="0.48"/>
        <ellipse cx="130" cy="224" rx="7" ry="4" fill="#C4C4D8"/>
        <ellipse cx="270" cy="224" rx="7" ry="4" fill="#C4C4D8"/>
        {/* Faucet */}
        <rect x="193" y="167" width="14" height="13" rx="5" fill="#BEBECE" stroke="#A0A0BE" strokeWidth="1.3"/>
        <ellipse cx="200" cy="167" rx="11" ry="4.5" fill="#B0B0C8"/>
        <circle cx="190" cy="170" r="3.8" fill="#D0D0E0" stroke="#B0B0C8" strokeWidth="1.1"/>
        <circle cx="210" cy="170" r="3.8" fill="#D0D0E0" stroke="#B0B0C8" strokeWidth="1.1"/>
        {/* Bubbles */}
        {activity==="bathing" && [[128,193,5],[142,186,7],[162,189,5],[180,185,6],[200,183,5],[220,186,6],[238,188,5.5],[256,184,5],[270,191,5],[148,175,4],[168,172,5],[200,170,4.5],[228,172,5]].map(([cx,cy,r],i)=>(
          <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke="#80D8F8" strokeWidth={i<9?2:1.5} opacity={i<9?0.88:0.6}/>
        ))}
        {/* Bath duck */}
        <ellipse cx="248" cy="195" rx="10" ry="7" fill="#FFE030"/>
        <ellipse cx="254" cy="190" rx="7" ry="6" fill="#FFE838"/>
        <ellipse cx="258" cy="192" rx="4" ry="2.5" fill="#FF8820"/>
        <circle cx="256" cy="189" r="1.2" fill="#1A0808"/>

        {/* SHELF with toiletries */}
        <rect x="150" y="120" width="102" height="5.5" rx="2.5" fill="#C0B888" stroke="#A09868" strokeWidth="1.2"/>
        <rect x="157" y="105" width="13" height="17" rx="5" fill="#A0C8FF"/>
        <rect x="158" y="103" width="11" height="5" rx="2.5" fill="#80A8E8"/>
        <rect x="172" y="107" width="11" height="15" rx="4" fill="#FFB8D8"/>
        <ellipse cx="196" cy="113" rx="9.5" ry="7" fill="#F0E060"/>
        <ellipse cx="196" cy="112" rx="7.5" ry="5.5" fill="#F8EE80"/>
        <rect x="214" y="104" width="5" height="17" rx="2.5" fill="#60D060"/>
        <ellipse cx="234" cy="113" rx="7.5" ry="5.5" fill="#FFE030"/>
        <ellipse cx="239" cy="109" rx="5" ry="4.5" fill="#FFE838"/>
        <ellipse cx="242" cy="110" rx="3" ry="2" fill="#FF8820"/>

        {/* FLOOR */}
        <rect x="0" y="204" width="400" height="44" fill="url(#btFloor)"/>
        {[0,1,2,3,4,5,6,7,8,9].map(i=>[0,1].map(j=>(
          <rect key={`bt${i}${j}`} x={i*44+(j%2===0?0:22)} y={204+j*22} width="43" height="21" rx="2"
            fill={((i+j)%2===0)?"rgba(160,200,220,0.22)":"rgba(140,185,208,0.18)"}
            stroke="rgba(120,160,180,0.28)" strokeWidth="1"/>
        )))}
        <ellipse cx="200" cy="220" rx="68" ry="11" fill="rgba(255,200,220,0.5)"/>
        <ellipse cx="200" cy="220" rx="60" ry="9" fill="none" stroke="rgba(255,160,180,0.45)" strokeWidth="2"/>

        {/* DOORWAY back to bedroom only */}
        <Doorway side="left" toRoom="bedroom" toLabel="Bedroom" toEmoji="🛏️" color="#A78BFA" onClick={()=>onGoTo("bedroom")}/>

        {/* PET */}
        <RoomPet petIdx={petIdx} activity={activity} stage={stage} equipped={equipped} x={petX}/>

        {/* Room label */}
        <rect x="155" y="232" width="68" height="13" rx="6.5" fill="rgba(0,0,0,0.35)"/>
        <text x="189" y="242" textAnchor="middle" fontSize="7.5" fill="rgba(255,255,255,0.6)" fontWeight="800" fontFamily="sans-serif">🛁 Bathroom</text>
      </g>
    </svg>
  );
}

// ── House container ────────────────────────────────────────────────
function Room({ petIdx, activity, hunger, stage, furniture={}, equipped={}, currentRoom, onRoomChange }) {
  // Auto-navigate to the correct room when an activity starts
  React.useEffect(()=>{
    const map = {eating:"kitchen", playing:"living", sleeping:"bedroom", bathing:"bathroom"};
    if(map[activity]) onRoomChange(map[activity]);
  }, [activity]);

  const sharedProps = { petIdx, activity, stage, equipped, furniture, onGoTo: onRoomChange };
  return (
    <div style={{position:"relative",width:"100%",paddingBottom:"62%",overflow:"hidden"}}>
      <div style={{position:"absolute",top:0,left:0,width:"100%",height:"100%"}}>
        {currentRoom==="living"   && <LivingRoom  {...sharedProps}/>}
        {currentRoom==="kitchen"  && <KitchenRoom {...sharedProps} hunger={hunger}/>}
        {currentRoom==="bedroom"  && <BedroomRoom {...sharedProps}/>}
        {currentRoom==="bathroom" && <BathroomRoom petIdx={petIdx} activity={activity} stage={stage} equipped={equipped} onGoTo={onRoomChange}/>}
      </div>
    </div>
  );
}

// ── UI Components ─────────────────────────────────────────────────
function StatBar({ label, value, color, icon }) {
  const low = value < 25;
  return (
    <div style={{marginBottom:9}}>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:4,fontWeight:700}}>
        <span style={{color:"rgba(255,255,255,0.52)"}}>{icon} {label}</span>
        <span style={{color:low?"#FF7878":color,fontWeight:800,transition:"color 0.4s"}}>{Math.round(value)}%</span>
      </div>
      <div style={{height:9,background:"rgba(0,0,0,0.38)",borderRadius:99,overflow:"hidden",border:"1px solid rgba(255,255,255,0.05)"}}>
        <div style={{height:"100%",width:`${value}%`,background:low?`linear-gradient(90deg,#FF4040,#FF7878)`:`linear-gradient(90deg,${color}90,${color})`,borderRadius:99,transition:"width 0.7s ease",boxShadow:!low?`0 0 7px ${color}60`:"none"}}/>
      </div>
    </div>
  );
}

function MoodBubble({ mood }) {
  return (
    <div style={{display:"flex",alignItems:"center",gap:7,background:mood.bg,border:`1.5px solid ${mood.color}55`,borderRadius:99,padding:"7px 15px",fontSize:13,color:mood.color,fontWeight:800,fontFamily:"'Nunito',sans-serif",backdropFilter:"blur(10px)",whiteSpace:"nowrap",boxShadow:`0 4px 18px ${mood.color}20`}}>
      <span style={{fontSize:17}}>{mood.emoji}</span>
      <span>{mood.label}</span>
    </div>
  );
}

function LevelUpOverlay({ level, stage, evolved, onDone }) {
  useEffect(()=>{const t=setTimeout(onDone,evolved?3800:2400);return()=>clearTimeout(t);},[]);
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.82)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={onDone}>
      <div style={{textAlign:"center",animation:"fadeIn 0.4s ease"}}>
        {evolved ? (
          <>
            <div style={{fontSize:72,marginBottom:12,animation:"bounceIn 0.6s ease",filter:`drop-shadow(0 0 24px ${stage.color})`}}>&#x2728;</div>
            <div style={{fontFamily:"'Fredoka One',cursive",fontSize:38,color:stage.color,marginBottom:8,textShadow:`0 0 60px ${stage.color}`}}>EVOLVED!</div>
            <div style={{color:"white",fontSize:22,fontWeight:800,marginBottom:4}}>{stage.badge} {stage.name} Stage</div>
            <div style={{color:"rgba(255,255,255,0.45)",fontSize:14,marginTop:12}}>Level {level} reached!</div>
          </>
        ) : (
          <>
            <div style={{fontSize:60,animation:"bounceIn 0.5s ease"}}>&#x2B06;&#xFE0F;</div>
            <div style={{fontFamily:"'Fredoka One',cursive",fontSize:32,color:"#FFD700",marginBottom:5}}>Level Up!</div>
            <div style={{color:"white",fontSize:20,fontWeight:800}}>Level {level}</div>
          </>
        )}
        <div style={{color:"rgba(255,255,255,0.28)",fontSize:12,marginTop:20}}>tap to continue</div>
      </div>
    </div>
  );
}

// ── Game Picker ───────────────────────────────────────────────────
const GAME_CATALOG = [
  { id:"treat",  name:"Treat Catch",    emoji:"🎯", color:"#3478F0", desc:"Tap falling treats — dodge bombs!",       rewards:[{label:"🍎 Apple"},{label:"🍰 Cake"},{label:"🍣 Sushi"},{label:"🌟 Vitamins"}] },
  { id:"memory", name:"Memory Match",   emoji:"🧠", color:"#A855F7", desc:"Flip cards and find all pairs!",          rewards:[{label:"⚽ Ball"},{label:"🧩 Puzzle"},{label:"🧸 Teddy"},{label:"🎸 Guitar"}] },
  { id:"rhythm", name:"Rhythm Tap",     emoji:"🎵", color:"#EC4899", desc:"Hit notes as they reach the bar!",        rewards:[{label:"🧢 Cap"},{label:"🎀 Bow"},{label:"🧥 Jacket"},{label:"👑 Crown"}] },
  { id:"words",  name:"Word Scramble",  emoji:"📝", color:"#10B981", desc:"Unscramble pet words to win food items!", rewards:[{label:"🍎 Apple"},{label:"🍔 Burger"},{label:"🍣 Sushi"},{label:"🌟 Vitamins"}] },
  { id:"colors", name:"Color Burst",    emoji:"🎨", color:"#F59E0B", desc:"Match colors fast — earn furniture!",     rewards:[{label:"🪴 Plant"},{label:"💡 Lamp"},{label:"🪑 Chair"},{label:"🐠 Fish Tank"}] },
];

function GamePicker({ onClose, onSelect, gameDiffs={} }) {
  const [hovered, setHovered] = useState(null);
  const diffLabel = (d) => d===0?"🌱 Novice":d===1?"⚡ Easy":d===2?"🔥 Medium":d===3?"💀 Hard":"👑 Master";
  const diffColor = (d) => d===0?"#86EFAC":d===1?"#FFD700":d===2?"#FF8C00":d===3?"#FF4444":"#E879F9";
  const gameKey = {treat:"treat",memory:"memory",rhythm:"rhythm",words:"words",colors:"colors"};
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.94)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div style={{background:"linear-gradient(160deg,#0e0e22,#080814)",border:"2px solid rgba(255,255,255,0.08)",borderRadius:28,width:"100%",maxWidth:400,overflow:"hidden",boxShadow:"0 40px 100px rgba(0,0,0,0.9)"}}>
        <div style={{padding:"18px 20px 14px",background:"linear-gradient(135deg,#181830,#0d0d20)",borderBottom:"1px solid rgba(255,255,255,0.06)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <div style={{fontFamily:"'Fredoka One',cursive",color:"white",fontSize:22,lineHeight:1}}>🎮 Games</div>
            <div style={{color:"rgba(255,255,255,0.3)",fontSize:11,marginTop:3,fontWeight:700}}>Play to earn items & coins</div>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:10,color:"rgba(255,255,255,0.4)",padding:"7px 13px",cursor:"pointer",fontSize:13,fontWeight:800}}>✕</button>
        </div>
        <div style={{padding:14,display:"flex",flexDirection:"column",gap:9,maxHeight:"75vh",overflowY:"auto"}}>
          {GAME_CATALOG.map(g=>{
            const diff = gameDiffs[gameKey[g.id]]||0;
            return (
            <div key={g.id}
              onMouseEnter={()=>setHovered(g.id)} onMouseLeave={()=>setHovered(null)}
              onClick={()=>onSelect(g.id)}
              style={{background:hovered===g.id?`linear-gradient(135deg,${g.color}22,${g.color}10)`:`linear-gradient(135deg,${g.color}10,${g.color}05)`,
                border:`1.5px solid ${hovered===g.id?g.color+"60":g.color+"28"}`,borderRadius:16,padding:"12px 14px",cursor:"pointer",
                display:"flex",gap:12,alignItems:"flex-start",transition:"all 0.18s",
                transform:hovered===g.id?"translateY(-2px)":"none",
                boxShadow:hovered===g.id?`0 8px 28px ${g.color}20`:"none"}}>
              <div style={{fontSize:32,lineHeight:1,filter:`drop-shadow(0 0 12px ${g.color}99)`,flexShrink:0,marginTop:2}}>{g.emoji}</div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:3}}>
                  <div style={{color:"white",fontWeight:900,fontSize:14,fontFamily:"'Fredoka One',cursive"}}>{g.name}</div>
                  <div style={{background:`${diffColor(diff)}22`,border:`1px solid ${diffColor(diff)}55`,borderRadius:6,padding:"2px 7px",color:diffColor(diff),fontSize:10,fontWeight:800}}>{diffLabel(diff)}</div>
                </div>
                <div style={{color:"rgba(255,255,255,0.35)",fontSize:11,marginBottom:7,lineHeight:1.3}}>{g.desc}</div>
                <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                  {g.rewards.map(r=>(
                    <div key={r.label} style={{background:`${g.color}15`,border:`1px solid ${g.color}30`,borderRadius:6,padding:"2px 7px",color:g.color,fontSize:10,fontWeight:700}}>{r.label}</div>
                  ))}
                </div>
              </div>
            </div>
          );})}
        </div>
      </div>
    </div>
  );
}

// ── Memory Match ──────────────────────────────────────────────────
const MEM_ICONS = ["🍖","🐟","🧀","🍗","🥕","🍪","🧸","⚽","🎸","🧩","💊","🌟","🎀","🎁","🐾","🌈","🍣","🎂","🦴","🎵","🐠","🌸","🍰","🎮"];
function MemoryGame({ petName, onClose, onEarn, difficulty=0 }) {
  // Difficulty scaling:
  // 0 Novice:  3×4=12 cards, 6 pairs, 70s, flip-back 750ms
  // 1 Easy:    4×4=16 cards, 8 pairs, 60s, flip-back 650ms
  // 2 Medium:  4×5=20 cards, 10 pairs, 55s, flip-back 550ms
  // 3 Hard:    4×6=24 cards, 12 pairs, 50s, flip-back 450ms
  // 4 Master:  5×6=30 cards, 15 pairs, 45s, flip-back 350ms — cards briefly shown then hidden
  const D = [
    {pairs:6,  cols:3, time:70, flipMs:750, peek:false, label:"3×4"},
    {pairs:8,  cols:4, time:60, flipMs:650, peek:false, label:"4×4"},
    {pairs:10, cols:4, time:55, flipMs:550, peek:false, label:"4×5"},
    {pairs:12, cols:4, time:50, flipMs:450, peek:false, label:"4×6"},
    {pairs:15, cols:5, time:45, flipMs:350, peek:true,  label:"5×6"},
  ][Math.min(difficulty,4)];

  const diffNames = ["🌱 Novice","⚡ Easy","🔥 Medium","💀 Hard","👑 Master"];
  const diffColors= ["#86EFAC","#FFD700","#FF8C00","#FF4444","#E879F9"];

  const [cards,setCards]   = useState([]);
  const [flipped,setFlipped] = useState([]);
  const [matched,setMatched] = useState(new Set());
  const [moves,setMoves]   = useState(0);
  const [started,setStarted] = useState(false);
  const [ended,setEnded]   = useState(false);
  const [timeLeft,setTimeLeft] = useState(D.time);
  const [combo,setCombo]   = useState(0);
  const [pops,setPops]     = useState([]);
  const [bestCombo,setBestCombo] = useState(0);
  const [peeking,setPeeking] = useState(false); // Master: brief card-reveal at start
  const timerRef=useRef(null), lockRef=useRef(false);

  const startGame = () => {
    const pool = [...MEM_ICONS].sort(()=>Math.random()-0.5).slice(0,D.pairs);
    const deck  = [...pool,...pool].sort(()=>Math.random()-0.5).map((e,i)=>({id:i,emoji:e}));
    setCards(deck); setFlipped([]); setMatched(new Set()); setMoves(0);
    setStarted(true); setEnded(false); setTimeLeft(D.time); setCombo(0); setBestCombo(0); setPops([]);
    lockRef.current = false;
    // Master difficulty: show all cards for 2s then hide them
    if(D.peek){
      setPeeking(true);
      lockRef.current = true;
      setTimeout(()=>{ setPeeking(false); lockRef.current=false; }, 2000);
    }
  };

  useEffect(()=>{
    if(!started||ended) return;
    timerRef.current = setInterval(()=>setTimeLeft(t=>{if(t<=1){setEnded(true);return 0;}return t-1;}),1000);
    return ()=>clearInterval(timerRef.current);
  },[started,ended]);
  useEffect(()=>{if(ended)clearInterval(timerRef.current);},[ended]);

  const flip = (idx) => {
    if(lockRef.current || flipped.length>=2 || flipped.includes(idx) || matched.has(cards[idx].emoji)) return;
    const nf = [...flipped, idx];
    setFlipped(nf);
    if(nf.length===2){
      setMoves(m=>m+1);
      lockRef.current = true;
      setTimeout(()=>{
        const [a,b] = nf;
        if(cards[a].emoji===cards[b].emoji){
          setMatched(m=>{ const nm=new Set(m); nm.add(cards[a].emoji); if(nm.size===D.pairs) setEnded(true); return nm; });
          setCombo(c=>{ const nc=c+1; setBestCombo(b=>Math.max(b,nc)); return nc; });
          const pid = Date.now()+Math.random();
          setPops(p=>[...p,{id:pid,text:combo>=2?`🔥 x${combo+1} Match!`:"✨ Match!"}]);
          setTimeout(()=>setPops(p=>p.filter(x=>x.id!==pid)),900);
        } else { setCombo(0); }
        setFlipped([]); lockRef.current=false;
      }, D.flipMs);
    }
  };

  const pairs = matched.size;
  const timeBonus = Math.floor(timeLeft/6);
  const moveBonus = Math.max(0, (D.pairs+4)-moves);
  const coinsEarned = pairs*3 + timeBonus + moveBonus + difficulty*3;

  const bonusItems = () => {
    const pct = pairs/D.pairs;
    if(pct>=1.0) return ["guitar","vit"];
    if(pct>=0.75) return ["teddy"];
    if(pct>=0.5) return ["puzzle"];
    if(pct>=0.25) return ["ball"];
    return [];
  };

  const COL = "#A855F7";
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.93)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:12}}>
      <div style={{background:"linear-gradient(160deg,#130820,#0a0414)",border:`2px solid ${COL}44`,borderRadius:28,width:"100%",maxWidth:420,overflow:"hidden",boxShadow:`0 40px 100px rgba(0,0,0,0.9),0 0 50px ${COL}15`}}>
        <div style={{background:"linear-gradient(135deg,#220a40,#130520)",padding:"13px 18px",display:"flex",justifyContent:"space-between",alignItems:"center",borderBottom:`1px solid ${COL}22`}}>
          <div>
            <div style={{fontFamily:"'Fredoka One',cursive",color:COL,fontSize:20,lineHeight:1}}>🧠 Memory Match</div>
            <div style={{color:diffColors[difficulty],fontSize:11,fontWeight:800,marginTop:2}}>{diffNames[difficulty]} · {D.label} grid</div>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:10,color:"rgba(255,255,255,0.4)",padding:"7px 13px",cursor:"pointer",fontSize:13,fontWeight:800}}>✕</button>
        </div>

        {!started&&!ended&&(
          <div style={{padding:28,textAlign:"center"}}>
            <div style={{fontSize:48,marginBottom:8}}>🧠</div>
            <div style={{color:"white",fontWeight:900,fontSize:18,marginBottom:4,fontFamily:"'Fredoka One',cursive"}}>Flip & Match!</div>
            <div style={{color:diffColors[difficulty],fontWeight:800,fontSize:13,marginBottom:12}}>{diffNames[difficulty]}: {D.pairs} pairs · {D.label} · {D.time}s</div>
            {D.peek&&<div style={{color:"#FF9A60",fontSize:11,background:"rgba(255,150,60,0.1)",borderRadius:8,padding:"6px 12px",marginBottom:12,border:"1px solid rgba(255,150,60,0.3)"}}>👀 Cards shown briefly at start — memorise fast!</div>}
            <div style={{background:`${COL}10`,border:`1px solid ${COL}25`,borderRadius:14,padding:"12px 16px",marginBottom:20,textAlign:"left"}}>
              <div style={{color:"rgba(255,255,255,0.4)",fontSize:11,fontWeight:800,letterSpacing:1,marginBottom:8}}>🎁 ITEM REWARDS</div>
              {[["25% pairs","⚽ Ball"],["50% pairs","🧩 Puzzle"],["75% pairs","🧸 Teddy"],["All pairs!","🎸 Guitar + 🌟 Vitamins"]].map(([c,r])=>(
                <div key={c} style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <span style={{color:"rgba(255,255,255,0.35)",fontSize:11}}>{c}</span>
                  <span style={{color:COL,fontSize:11,fontWeight:800}}>{r}</span>
                </div>
              ))}
            </div>
            <button onClick={startGame} style={{background:`linear-gradient(135deg,${COL},#7C3AED)`,color:"white",border:"none",borderRadius:16,padding:"14px 44px",fontSize:17,fontWeight:900,cursor:"pointer",fontFamily:"'Fredoka One',cursive",boxShadow:`0 10px 30px ${COL}55`}}>Let's Go! 🧠</button>
          </div>
        )}

        {started&&!ended&&(
          <>
            <div style={{display:"flex",justifyContent:"space-between",padding:"9px 16px",background:"rgba(0,0,0,0.3)"}}>
              <div style={{color:COL,fontWeight:900,fontSize:14}}>👟 {moves} moves</div>
              <div style={{color:"#A3E635",fontWeight:900,fontSize:14}}>✅ {pairs}/{D.pairs}</div>
              <div style={{color:timeLeft<=10?"#FF6060":"rgba(255,255,255,0.6)",fontWeight:900,fontSize:14}}>⏱ {timeLeft}s</div>
            </div>
            {peeking&&(
              <div style={{textAlign:"center",padding:"3px 0",background:"rgba(255,150,60,0.12)",borderBottom:"1px solid rgba(255,150,60,0.2)"}}>
                <span style={{color:"#FF9A60",fontWeight:900,fontSize:12}}>👀 Memorise! Cards hide in 2s…</span>
              </div>
            )}
            <div style={{position:"relative",padding:"10px 10px 6px"}}>
              {pops.map(p=>(
                <div key={p.id} style={{position:"absolute",top:2,left:"50%",transform:"translateX(-50%)",color:"#A3E635",fontWeight:900,fontSize:13,pointerEvents:"none",animation:"floatUp 0.9s ease forwards",zIndex:10,whiteSpace:"nowrap"}}>{p.text}</div>
              ))}
              <div style={{display:"grid",gridTemplateColumns:`repeat(${D.cols},1fr)`,gap:6}}>
                {cards.map((card,idx)=>{
                  const isFlipped = peeking || flipped.includes(idx)||matched.has(card.emoji);
                  const isMatched = matched.has(card.emoji);
                  const fontSize = D.cols>=5 ? 18 : D.cols===4 ? 22 : 26;
                  return (
                    <div key={card.id} onClick={()=>flip(idx)} style={{
                      aspectRatio:"1",borderRadius:10,cursor:isFlipped&&!isMatched?"default":"pointer",
                      background:isMatched?`linear-gradient(135deg,${COL}30,${COL}18)`:isFlipped?"linear-gradient(135deg,#1e1040,#14082e)":"linear-gradient(135deg,#A855F7,#6D28D9)",
                      border:`2px solid ${isMatched?"#A3E635":isFlipped?COL+"50":COL+"70"}`,
                      display:"flex",alignItems:"center",justifyContent:"center",fontSize,
                      transition:"all 0.18s",boxShadow:isMatched?"0 0 12px rgba(163,230,53,0.5)":isFlipped?`0 0 6px ${COL}40`:"none",
                      transform:isFlipped?"scale(1.03)":"scale(0.96)",
                    }}>
                      {isFlipped ? card.emoji : <span style={{color:"rgba(255,255,255,0.6)",fontSize:fontSize*0.75,fontWeight:900}}>?</span>}
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{padding:"0 12px 8px",display:"flex",gap:6,justifyContent:"center",flexWrap:"wrap"}}>
              {combo>=2&&<div style={{background:`${COL}20`,border:`1px solid ${COL}40`,borderRadius:8,padding:"3px 10px",color:COL,fontSize:11,fontWeight:800}}>🔥 Combo x{combo}!</div>}
            </div>
          </>
        )}

        {ended&&(
          <div style={{padding:26,textAlign:"center"}}>
            <div style={{fontSize:52,marginBottom:8}}>{pairs>=D.pairs?"🏆":pairs>=D.pairs*0.75?"🥈":pairs>=D.pairs*0.5?"🥉":"🎉"}</div>
            <div style={{color:"white",fontWeight:900,fontSize:21,fontFamily:"'Fredoka One',cursive",marginBottom:4}}>{pairs>=D.pairs?"Perfect Match!":"Time's Up!"}</div>
            <div style={{color:"rgba(255,255,255,0.3)",fontSize:12,marginBottom:16}}>{pairs}/{D.pairs} pairs · {moves} moves · best combo x{bestCombo}</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9,marginBottom:16}}>
              <div style={{background:"rgba(255,200,0,0.07)",border:"1px solid rgba(255,200,0,0.18)",borderRadius:14,padding:"13px 8px"}}>
                <div style={{color:"rgba(255,255,255,0.3)",fontSize:10,fontWeight:700,marginBottom:3}}>COINS EARNED</div>
                <div style={{color:"#FFD700",fontSize:30,fontWeight:900,fontFamily:"'Fredoka One',cursive"}}>🪙{coinsEarned}</div>
              </div>
              <div style={{background:`${COL}10`,border:`1px solid ${COL}25`,borderRadius:14,padding:"13px 8px"}}>
                <div style={{color:"rgba(255,255,255,0.3)",fontSize:10,fontWeight:700,marginBottom:3}}>ITEM UNLOCKED</div>
                <div style={{fontSize:24,minHeight:32}}>{bonusItems().length>0?bonusItems().map(id=>SHOP_ITEMS.find(i=>i.id===id)?.emoji||"").join(" "):"—"}</div>
              </div>
            </div>
            <div style={{display:"flex",gap:10,justifyContent:"center"}}>
              <button onClick={startGame} style={{background:`linear-gradient(135deg,${COL},#7C3AED)`,color:"white",border:"none",borderRadius:13,padding:"12px 22px",fontSize:14,fontWeight:900,cursor:"pointer"}}>Again 🧠</button>
              <button onClick={()=>{onEarn(coinsEarned,bonusItems());onClose();}} style={{background:"linear-gradient(135deg,#48B020,#309008)",color:"white",border:"none",borderRadius:13,padding:"12px 22px",fontSize:14,fontWeight:900,cursor:"pointer"}}>Collect 🪙</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Rhythm Tap ────────────────────────────────────────────────────
// Uses requestAnimationFrame + canvas-like DOM for smooth 60fps note movement.
// Notes stored in a ref array; a rAF loop updates a canvas div each frame.
const RHYTHM_LANES = [
  {color:"#FF6BAE", icon:"🐾", key:"a"},
  {color:"#78C8FF", icon:"💫", key:"s"},
  {color:"#A3E635", icon:"⚡", key:"d"},
  {color:"#FFD700", icon:"🌟", key:"f"},
];
const NOTE_EMOJIS = ["🎵","🎶","🎸","🥁","🎹","🎺","🎻","🪗"];
const HIT_ZONE_PCT = 0.82; // where the hit bar is (0-1)
const HIT_WINDOW   = 0.11; // ±window around hit zone counts as hit

function RhythmGame({ petName, onClose, onEarn, difficulty=0 }) {
  // Difficulty scaling:
  // 0 Novice:  2 lanes active, slow fall, 45s
  // 1 Easy:    3 lanes, normal, 45s
  // 2 Medium:  4 lanes, faster, 45s, narrower hit window
  // 3 Hard:    4 lanes, fast, 50s, narrow window, double notes
  // 4 Master:  4 lanes, very fast, 55s, very narrow, triple bursts
  const DIFF = [
    {lanes:2, baseFall:0.11, topFall:0.13, spawnBase:900, duration:45, hitWindow:0.14, label:"🌱 Novice"},
    {lanes:3, baseFall:0.13, topFall:0.17, spawnBase:700, duration:45, hitWindow:0.12, label:"⚡ Easy"},
    {lanes:4, baseFall:0.16, topFall:0.22, spawnBase:550, duration:45, hitWindow:0.11, label:"🔥 Medium"},
    {lanes:4, baseFall:0.20, topFall:0.28, spawnBase:420, duration:50, hitWindow:0.09, label:"💀 Hard"},
    {lanes:4, baseFall:0.24, topFall:0.34, spawnBase:320, duration:55, hitWindow:0.07, label:"👑 Master"},
  ][Math.min(difficulty,4)];

  const diffColors=["#86EFAC","#FFD700","#FF8C00","#FF4444","#E879F9"];
  const activeLanes = RHYTHM_LANES.slice(0, DIFF.lanes);
  const [displayNotes, setDisplayNotes] = useState([]);
  const [score, setScore]   = useState(0);
  const [combo, setCombo]   = useState(0);
  const [misses, setMisses] = useState(0);
  const [timeLeft, setTimeLeft] = useState(DIFF.duration);
  const [perfect, setPerfect]   = useState(0);
  const [pops, setPops]         = useState([]);
  const [laneFlash, setLaneFlash] = useState(null);
  const [hitRating, setHitRating] = useState(null);
  const [phase, setPhase]   = useState("intro");

  const notesRef    = useRef([]);
  const nidRef      = useRef(0);
  const scoreRef    = useRef(0);
  const comboRef    = useRef(0);
  const missesRef   = useRef(0);
  const perfectRef  = useRef(0);
  const phaseRef    = useRef("intro");
  const tlRef       = useRef(DIFF.duration);
  const rafRef      = useRef(null);
  const spawnRef    = useRef(null);
  const timerRef    = useRef(null);
  const startTimeRef= useRef(0);

  const AREA_HEIGHT = 240;

  // Fall speed scales with time left AND difficulty
  const getFallSpeed = (tl) => {
    const dur = DIFF.duration;
    const phase3 = tl < dur*0.33;
    const phase2 = tl < dur*0.67;
    return phase3 ? DIFF.topFall : phase2 ? (DIFF.baseFall+DIFF.topFall)/2 : DIFF.baseFall;
  };
  const getSpawnMs = (tl) => {
    const dur = DIFF.duration;
    const phase3 = tl < dur*0.33;
    const phase2 = tl < dur*0.67;
    const base = DIFF.spawnBase;
    return phase3 ? Math.round(base*0.5) : phase2 ? Math.round(base*0.72) : base;
  };

  // rAF loop — moves notes smoothly, removes those past bottom
  const tick = useCallback(()=>{
    if(phaseRef.current !== "playing"){ rafRef.current=null; return; }
    const now = Date.now();
    const tl = tlRef.current;
    const speed = getFallSpeed(tl);

    const updated = [];
    const missed  = [];
    for(const n of notesRef.current){
      const age = now - n.born;
      const y   = age * speed; // px from top
      if(y > AREA_HEIGHT + 40){
        // Missed — auto-remove
        missed.push(n.id);
      } else {
        updated.push({...n, y});
      }
    }
    if(missed.length > 0){
      notesRef.current = updated;
      missesRef.current += missed.length;
      comboRef.current  = 0;
      setMisses(missesRef.current);
      setCombo(0);
    } else {
      notesRef.current = updated;
    }
    setDisplayNotes([...notesRef.current]);
    rafRef.current = requestAnimationFrame(tick);
  },[]);

  const spawnNote = useCallback(()=>{
    if(phaseRef.current !== "playing") return;
    const lane  = Math.floor(Math.random()*DIFF.lanes);
    const emoji = NOTE_EMOJIS[Math.floor(Math.random()*NOTE_EMOJIS.length)];
    const id    = ++nidRef.current;
    notesRef.current = [...notesRef.current, {id, lane, emoji, born:Date.now(), y:-20}];
    // Hard/Master: occasionally spawn a second simultaneous note in a different lane
    if(difficulty>=3 && Math.random()<0.25){
      const lane2 = (lane + 1 + Math.floor(Math.random()*(DIFF.lanes-1))) % DIFF.lanes;
      const id2 = ++nidRef.current;
      notesRef.current = [...notesRef.current, {id:id2, lane:lane2, emoji:NOTE_EMOJIS[Math.floor(Math.random()*NOTE_EMOJIS.length)], born:Date.now(), y:-20}];
    }
  },[DIFF.lanes, difficulty]);

  const start = () => {
    notesRef.current=[]; nidRef.current=0;
    scoreRef.current=0; comboRef.current=0;
    missesRef.current=0; perfectRef.current=0;
    tlRef.current=DIFF.duration; phaseRef.current="playing";
    setScore(0); setCombo(0); setMisses(0); setPerfect(0);
    setTimeLeft(DIFF.duration); setDisplayNotes([]); setPops([]); setLaneFlash(null);
    setHitRating(null);
    setPhase("playing");

    // Start rAF
    if(rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);

    // Spawn interval
    if(spawnRef.current) clearInterval(spawnRef.current);
    spawnRef.current = setInterval(spawnNote, getSpawnMs(45));

    // Timer
    if(timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(()=>{
      tlRef.current -= 1;
      const tl = tlRef.current;
      setTimeLeft(tl);
      // Phase transitions — restart spawn at new rate
      if(tl===30 || tl===15){
        clearInterval(spawnRef.current);
        spawnRef.current = setInterval(spawnNote, getSpawnMs(tl));
      }
      if(tl<=0){
        // End game
        phaseRef.current = "ended";
        clearInterval(spawnRef.current);
        clearInterval(timerRef.current);
        cancelAnimationFrame(rafRef.current);
        notesRef.current = [];
        setDisplayNotes([]);
        setScore(scoreRef.current);
        setCombo(comboRef.current);
        setMisses(missesRef.current);
        setPerfect(perfectRef.current);
        setPhase("ended");
      }
    }, 1000);
  };

  // Cleanup on unmount
  useEffect(()=>()=>{
    cancelAnimationFrame(rafRef.current);
    clearInterval(spawnRef.current);
    clearInterval(timerRef.current);
  },[]);

  const tapLane = (lane) => {
    if(phaseRef.current !== "playing") return;
    if(lane >= DIFF.lanes) return; // ignore taps on inactive lanes
    setLaneFlash(lane);
    setTimeout(()=>setLaneFlash(l=>l===lane?null:l), 150);

    const hitY    = AREA_HEIGHT * HIT_ZONE_PCT;
    const window_ = AREA_HEIGHT * DIFF.hitWindow;
    const inZone  = notesRef.current
      .filter(n=>n.lane===lane && Math.abs(n.y - hitY) <= window_)
      .sort((a,b)=>Math.abs(a.y-hitY)-Math.abs(b.y-hitY));

    if(inZone.length > 0){
      const hit = inZone[0];
      notesRef.current = notesRef.current.filter(n=>n.id!==hit.id);

      const dist = Math.abs(hit.y - hitY);
      const isPerfect = dist < window_ * 0.4;
      const isGood    = dist < window_ * 0.75;

      comboRef.current += 1;
      const c = comboRef.current;
      const pts = isPerfect ? (c>=8?6:c>=4?4:3) : isGood ? (c>=4?3:2) : 1;
      scoreRef.current  += pts;
      if(isPerfect) perfectRef.current += 1;

      setScore(scoreRef.current);
      setCombo(comboRef.current);

      const rating = isPerfect?"🔥 PERFECT!":isGood?"✨ GREAT!":"👍 OK";
      const rcolor = isPerfect?"#FFD700":isGood?RHYTHM_LANES[lane].color:"rgba(255,255,255,0.6)";
      setHitRating({text:`${rating} +${pts}`, color:rcolor, key:Date.now()});

      const pid = Date.now()+Math.random();
      setPops(p=>[...p,{id:pid,text:`${rating}`,lane,color:rcolor}]);
      setTimeout(()=>setPops(p=>p.filter(x=>x.id!==pid)),700);
    } else {
      // Miss tap — only penalise if there are notes in play above the zone
      const hasNearby = notesRef.current.some(n=>n.lane===lane && n.y < AREA_HEIGHT * HIT_ZONE_PCT + AREA_HEIGHT * HIT_WINDOW);
      if(!hasNearby && notesRef.current.some(n=>n.lane===lane)){
        // Early tap — no penalty, just flash
      } else {
        comboRef.current = 0;
        missesRef.current += 1;
        setCombo(0);
        setMisses(missesRef.current);
      }
    }
  };

  // Keyboard support
  useEffect(()=>{
    const handler = (e) => {
      const idx = RHYTHM_LANES.findIndex(l=>l.key===e.key.toLowerCase());
      if(idx>=0) tapLane(idx);
    };
    window.addEventListener("keydown", handler);
    return ()=>window.removeEventListener("keydown", handler);
  },[]);

  const coinsEarned = Math.max(0, scoreRef.current*2 - missesRef.current);
  const bonusItems = () => {
    const s = scoreRef.current;
    if(s>=60) return ["c_crown","c_dress"];
    if(s>=40) return ["c_jacket"];
    if(s>=25) return ["c_bow"];
    if(s>=12) return ["c_cap"];
    return [];
  };

  const COL = "#EC4899";
  const phaseName  = timeLeft>30?"🌱 Warm Up":timeLeft>15?"⚡ Heating Up":"🔥 Finale!";
  const phaseColor = timeLeft>30?"#86EFAC":timeLeft>15?"#FFD700":"#FF6060";

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.93)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:12}}>
      <div style={{background:"linear-gradient(160deg,#1a0618,#0d0210)",border:`2px solid ${COL}44`,borderRadius:28,width:"100%",maxWidth:400,overflow:"hidden",boxShadow:`0 40px 100px rgba(0,0,0,0.9),0 0 50px ${COL}12`}}>
        {/* Header */}
        <div style={{background:"linear-gradient(135deg,#3a0820,#1a0410)",padding:"13px 18px",display:"flex",justifyContent:"space-between",alignItems:"center",borderBottom:`1px solid ${COL}22`}}>
          <div>
            <div style={{fontFamily:"'Fredoka One',cursive",color:COL,fontSize:20,lineHeight:1}}>🎵 Rhythm Tap</div>
            <div style={{color:diffColors[difficulty],fontSize:11,fontWeight:800,marginTop:2}}>{DIFF.label} · {DIFF.lanes} lanes · {DIFF.duration}s</div>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:10,color:"rgba(255,255,255,0.4)",padding:"7px 13px",cursor:"pointer",fontSize:13,fontWeight:800}}>✕</button>
        </div>

        {/* ── INTRO ── */}
        {phase==="intro"&&(
          <div style={{padding:26,textAlign:"center"}}>
            <div style={{fontSize:48,marginBottom:8}}>🎵</div>
            <div style={{color:"white",fontWeight:900,fontSize:18,marginBottom:4,fontFamily:"'Fredoka One',cursive"}}>Hit the Beat!</div>
            <div style={{color:diffColors[difficulty],fontWeight:800,fontSize:13,marginBottom:10}}>{DIFF.label}: {DIFF.lanes} lanes active · {DIFF.duration}s</div>
            <div style={{color:"rgba(255,255,255,0.35)",fontSize:12,lineHeight:1.8,marginBottom:14}}>
              Notes fall from the top. Tap when they hit the <span style={{color:COL,fontWeight:800}}>glow bar</span>.<br/>
              <span style={{color:"#FFD700",fontSize:11}}>Keyboard: {activeLanes.map(l=>l.key.toUpperCase()).join(' · ')}</span>
            </div>
            {/* Lane preview — only active lanes */}
            <div style={{display:"grid",gridTemplateColumns:`repeat(${DIFF.lanes},1fr)`,gap:6,marginBottom:14}}>
              {activeLanes.map((l,i)=>(
                <div key={i} style={{background:`${l.color}15`,border:`1.5px solid ${l.color}40`,borderRadius:10,padding:"10px 6px",textAlign:"center"}}>
                  <div style={{fontSize:22,marginBottom:2}}>{l.icon}</div>
                  <div style={{color:l.color,fontSize:10,fontWeight:800}}>[{l.key.toUpperCase()}]</div>
                </div>
              ))}
            </div>
            {/* Timing guide */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:6,marginBottom:14}}>
              {[["🔥 PERFECT","#FFD700","Center"],["✨ GREAT","#A3E635","Near"],["👍 OK","rgba(255,255,255,0.5)","Edge"]].map(([t,c,d])=>(
                <div key={t} style={{background:"rgba(255,255,255,0.04)",borderRadius:10,padding:"8px 4px",textAlign:"center"}}>
                  <div style={{color:c,fontWeight:900,fontSize:10,marginBottom:2}}>{t}</div>
                  <div style={{color:"rgba(255,255,255,0.25)",fontSize:9}}>{d}</div>
                </div>
              ))}
            </div>
            {difficulty>=3&&<div style={{color:"#FF9A60",fontSize:11,background:"rgba(255,150,60,0.1)",borderRadius:8,padding:"6px 12px",marginBottom:12,border:"1px solid rgba(255,150,60,0.3)"}}>⚠️ Double notes possible! Stay sharp.</div>}
            <div style={{background:`${COL}10`,border:`1px solid ${COL}25`,borderRadius:14,padding:"12px 16px",marginBottom:18,textAlign:"left"}}>
              <div style={{color:"rgba(255,255,255,0.4)",fontSize:11,fontWeight:800,letterSpacing:1,marginBottom:8}}>🎁 OUTFIT REWARDS</div>
              {[["12","🧢 Star Cap"],["25","🎀 Pink Bow"],["40","🧥 Jacket"],["60","👑 Crown + 👗 Dress"]].map(([c,r])=>(
                <div key={c} style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <span style={{color:"rgba(255,255,255,0.35)",fontSize:11}}>Score {c}+</span>
                  <span style={{color:COL,fontSize:11,fontWeight:800}}>{r}</span>
                </div>
              ))}
            </div>
            <button onClick={start} style={{background:`linear-gradient(135deg,${COL},#9D174D)`,color:"white",border:"none",borderRadius:16,padding:"14px 44px",fontSize:17,fontWeight:900,cursor:"pointer",fontFamily:"'Fredoka One',cursive",boxShadow:`0 10px 30px ${COL}55`}}>Play! 🎵</button>
          </div>
        )}

        {/* ── PLAYING ── */}
        {phase==="playing"&&(
          <>
            {/* HUD */}
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 16px",background:"rgba(0,0,0,0.4)"}}>
              <div style={{color:"#FFD700",fontWeight:900,fontSize:15}}>🎯 {score}</div>
              <div style={{textAlign:"center",lineHeight:1.2}}>
                <div style={{color:phaseColor,fontWeight:800,fontSize:11}}>{phaseName}</div>
                <div style={{color:timeLeft<=10?"#FF6060":"rgba(255,255,255,0.7)",fontWeight:900,fontSize:16}}>⏱ {timeLeft}s</div>
              </div>
              <div style={{color:COL,fontWeight:900,fontSize:15}}>🔥 ×{combo}</div>
            </div>

            {/* Hit rating flash */}
            {hitRating&&(
              <div key={hitRating.key} style={{textAlign:"center",padding:"3px",background:"rgba(0,0,0,0.3)",minHeight:22}}>
                <span style={{color:hitRating.color,fontWeight:900,fontSize:13,animation:"moodPop 0.25s ease"}}>{hitRating.text}</span>
              </div>
            )}

            {/* Note fall area */}
            <div style={{position:"relative",height:AREA_HEIGHT,background:"linear-gradient(180deg,#05010c,#100220 60%,#1a0430)",overflow:"hidden"}}>
              {/* Lane backgrounds */}
              {activeLanes.map((l,i)=>(
                <div key={i} style={{position:"absolute",top:0,bottom:0,left:`${i*(100/DIFF.lanes)}%`,width:`${100/DIFF.lanes}%`,background:`${l.color}05`,borderRight:i<DIFF.lanes-1?"1px solid rgba(255,255,255,0.04)":""}}/>
              ))}

              {/* Lane flash effect when tapped */}
              {laneFlash!==null&&laneFlash<DIFF.lanes&&(
                <div style={{position:"absolute",top:0,bottom:0,left:`${laneFlash*(100/DIFF.lanes)}%`,width:`${100/DIFF.lanes}%`,background:`${activeLanes[laneFlash].color}18`,pointerEvents:"none",zIndex:5}}/>
              )}

              {/* Hit zone — glowing bar */}
              <div style={{position:"absolute",left:0,right:0,top:`${HIT_ZONE_PCT*100}%`,height:4,
                background:`linear-gradient(90deg,${activeLanes.map(l=>l.color).join(",")})`,
                boxShadow:`0 0 12px 2px rgba(255,200,255,0.3)`,zIndex:3}}/>
              <div style={{position:"absolute",left:0,right:0,top:`${HIT_ZONE_PCT*100 - 1}%`,height:20,
                background:"linear-gradient(180deg,transparent,rgba(255,100,200,0.06),transparent)",
                zIndex:2,pointerEvents:"none"}}/>

              {/* Falling notes */}
              {displayNotes.map(note=>(
                <div key={note.id} style={{
                  position:"absolute",
                  left:`${note.lane*(100/DIFF.lanes)}%`,
                  top: note.y - 20,
                  width:`${100/DIFF.lanes}%`,
                  display:"flex",alignItems:"center",justifyContent:"center",
                  pointerEvents:"none",zIndex:4,
                }}>
                  <div style={{
                    background:`linear-gradient(180deg,${RHYTHM_LANES[note.lane].color},${RHYTHM_LANES[note.lane].color}88)`,
                    borderRadius:12,
                    width:38,height:38,
                    display:"flex",alignItems:"center",justifyContent:"center",
                    fontSize:20,
                    boxShadow:`0 0 14px ${RHYTHM_LANES[note.lane].color}88, inset 0 0 6px rgba(255,255,255,0.2)`,
                    border:`2px solid ${RHYTHM_LANES[note.lane].color}`,
                  }}>{note.emoji}</div>
                </div>
              ))}

              {/* Hit pop labels */}
              {pops.map(p=>(
                <div key={p.id} style={{
                  position:"absolute",
                  left:`${p.lane*(100/DIFF.lanes)+(100/DIFF.lanes/2)}%`,top:`${HIT_ZONE_PCT*100 - 15}%`,
                  transform:"translateX(-50%)",
                  color:p.color,fontWeight:900,fontSize:12,
                  pointerEvents:"none",zIndex:10,whiteSpace:"nowrap",
                  animation:"floatUp 0.7s ease forwards",
                  textShadow:`0 0 10px ${p.color}`,
                }}>{p.text}</div>
              ))}
            </div>

            {/* Tap buttons — only active lanes */}
            <div style={{display:"grid",gridTemplateColumns:`repeat(${DIFF.lanes},1fr)`,gap:0}}>
              {activeLanes.map((l,i)=>(
                <button key={i}
                  onPointerDown={()=>tapLane(i)}
                  style={{
                    background:laneFlash===i?`${l.color}50`:`${l.color}18`,
                    border:`2px solid ${laneFlash===i?l.color:l.color+"45"}`,
                    borderTop:"none",padding:"18px 0",cursor:"pointer",
                    fontSize:24,outline:"none",
                    transition:"background 0.06s, box-shadow 0.06s",
                    boxShadow:laneFlash===i?`0 0 24px ${l.color}99, inset 0 0 12px ${l.color}40`:"none",
                    userSelect:"none",WebkitUserSelect:"none",
                  }}
                >{l.icon}</button>
              ))}
            </div>

            {/* Combo bar */}
            <div style={{height:3,background:"rgba(255,255,255,0.05)"}}>
              <div style={{height:"100%",width:`${Math.min(combo*10,100)}%`,background:`linear-gradient(90deg,${COL},#FFD700)`,transition:"width 0.15s"}}/>
            </div>
          </>
        )}

        {/* ── ENDED ── */}
        {phase==="ended"&&(
          <div style={{padding:26,textAlign:"center"}}>
            <div style={{fontSize:52,marginBottom:8}}>{scoreRef.current>=60?"🏆":scoreRef.current>=40?"🥈":scoreRef.current>=25?"🥉":"🎉"}</div>
            <div style={{color:"white",fontWeight:900,fontSize:21,fontFamily:"'Fredoka One',cursive",marginBottom:4}}>Encore!</div>
            <div style={{color:"rgba(255,255,255,0.3)",fontSize:12,marginBottom:16}}>
              Score: {scoreRef.current} · Misses: {missesRef.current} · Perfects: {perfectRef.current}
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9,marginBottom:16}}>
              <div style={{background:"rgba(255,200,0,0.07)",border:"1px solid rgba(255,200,0,0.18)",borderRadius:14,padding:"13px 8px"}}>
                <div style={{color:"rgba(255,255,255,0.3)",fontSize:10,fontWeight:700,marginBottom:3}}>COINS</div>
                <div style={{color:"#FFD700",fontSize:30,fontWeight:900,fontFamily:"'Fredoka One',cursive"}}>🪙{Math.max(0,scoreRef.current*2-missesRef.current)}</div>
              </div>
              <div style={{background:`${COL}10`,border:`1px solid ${COL}25`,borderRadius:14,padding:"13px 8px"}}>
                <div style={{color:"rgba(255,255,255,0.3)",fontSize:10,fontWeight:700,marginBottom:3}}>OUTFIT WON</div>
                <div style={{fontSize:22,minHeight:28}}>
                  {(()=>{const b=bonusItems();return b.length>0?b.map(id=>SHOP_ITEMS.find(i=>i.id===id)?.emoji||"").join(" "):"—";})()}
                </div>
              </div>
            </div>
            <div style={{display:"flex",gap:10,justifyContent:"center"}}>
              <button onClick={start} style={{background:`linear-gradient(135deg,${COL},#9D174D)`,color:"white",border:"none",borderRadius:13,padding:"12px 22px",fontSize:14,fontWeight:900,cursor:"pointer"}}>Again 🎵</button>
              <button onClick={()=>{const b=bonusItems();onEarn(Math.max(0,scoreRef.current*2-missesRef.current),b);onClose();}} style={{background:"linear-gradient(135deg,#48B020,#309008)",color:"white",border:"none",borderRadius:13,padding:"12px 22px",fontSize:14,fontWeight:900,cursor:"pointer"}}>Collect 🪙</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}




// ── Word Scramble ─────────────────────────────────────────────────
// Earns: food & care items
const WORD_BANK = [
  {word:"APPLE",  hint:"🍎 A red fruit",         reward:"apple"},
  {word:"BURGER", hint:"🍔 Fast food favourite",  reward:"burger"},
  {word:"SUSHI",  hint:"🍣 Japanese treat",       reward:"sushi"},
  {word:"CAKE",   hint:"🎂 Sweet birthday thing", reward:"cake"},
  {word:"MEDS",   hint:"💊 When you feel sick",   reward:"meds"},
  {word:"SOAP",   hint:"🧴 Makes you clean",      reward:"soap"},
  {word:"BED",    hint:"🛏️ Where you sleep",      reward:"bed"},
  {word:"VITS",   hint:"🌟 Daily vitamins",       reward:"vit"},
  {word:"BONE",   hint:"🦴 Dog favourite",        reward:"ball"},
  {word:"FISH",   hint:"🐟 Swims in water",       reward:"ball"},
  {word:"BREAD",  hint:"🍞 Baked staple",         reward:"apple"},
  {word:"PIZZA",  hint:"🍕 Round Italian dish",   reward:"burger"},
  {word:"KITTY",  hint:"🐱 Small fluffy pet",     reward:"teddy"},
  {word:"PUPPY",  hint:"🐶 Baby dog",             reward:"teddy"},
  {word:"HAPPY",  hint:"😊 Feeling joyful",       reward:"cake"},
  {word:"SLEEP",  hint:"😴 Rest & recharge",      reward:"bed"},
];

function scramble(word) {
  const arr = word.split("");
  for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
  // make sure it's actually scrambled
  return arr.join("")===word ? scramble(word) : arr.join("");
}

function WordScrambleGame({ onClose, onEarn, difficulty=0 }) {
  // Difficulty scaling:
  // 0 Novice:  3-4 letter words, 20s per round, 5 rounds
  // 1 Easy:    4-5 letter words, 18s, 6 rounds
  // 2 Medium:  5-6 letter words, 15s, 6 rounds
  // 3 Hard:    6+ letter words, 12s, 7 rounds, no hint
  // 4 Master:  all words, 9s, 8 rounds, no hint, reshuffles letters randomly mid-round
  const D = [
    {minLen:3, maxLen:4, rounds:5, timePerRound:20, showHint:true,  reshuffle:false, label:"🌱 Novice"},
    {minLen:4, maxLen:5, rounds:6, timePerRound:18, showHint:true,  reshuffle:false, label:"⚡ Easy"},
    {minLen:5, maxLen:6, rounds:6, timePerRound:15, showHint:true,  reshuffle:false, label:"🔥 Medium"},
    {minLen:6, maxLen:99,rounds:7, timePerRound:12, showHint:false, reshuffle:false, label:"💀 Hard"},
    {minLen:3, maxLen:99,rounds:8, timePerRound:9,  showHint:false, reshuffle:true,  label:"👑 Master"},
  ][Math.min(difficulty,4)];

  const diffColors=["#86EFAC","#FFD700","#FF8C00","#FF4444","#E879F9"];

  // Filter word bank by length
  const wordPool = WORD_BANK.filter(w => w.word.length >= D.minLen && w.word.length <= D.maxLen);
  const effectivePool = wordPool.length >= D.rounds ? wordPool : WORD_BANK; // fallback if not enough words

  const ROUNDS = D.rounds;
  const [round,setRound]     = useState(0);
  const [current,setCurrent] = useState(null);
  const [letters,setLetters] = useState([]);
  const [answer,setAnswer]   = useState([]);
  const [timeLeft,setTimeLeft] = useState(D.timePerRound);
  const [result,setResult]   = useState(null);
  const [score,setScore]     = useState(0);
  const [items,setItems]     = useState([]);
  const [ended,setEnded]     = useState(false);
  const [started,setStarted] = useState(false);
  const [pops,setPops]       = useState([]);
  const timerRef = useRef(null);
  const lid = useRef(0);
  const roundOrderRef = useRef([]); // shuffled word order for this session

  const startRound = useCallback((roundIdx) => {
    const pool = roundOrderRef.current;
    const entry = pool[roundIdx % pool.length];
    const sc = scramble(entry.word);
    const ls = sc.split("").map(char => ({char, id:++lid.current, placed:false}));
    setCurrent(entry);
    setLetters(ls);
    setAnswer(new Array(entry.word.length).fill(null));
    setTimeLeft(D.timePerRound);
    setResult(null);
  }, [D.timePerRound]);

  // Master: reshuffle unplaced letters every 3s
  useEffect(() => {
    if (!D.reshuffle || !started || ended || result !== null) return;
    const t = setInterval(() => {
      setLetters(ls => {
        const unplaced = ls.filter(l => !l.placed);
        const placed   = ls.filter(l =>  l.placed);
        const shuffled = [...unplaced].sort(() => Math.random()-0.5);
        // reassemble in original order slots but shuffled chars for unplaced
        let si = 0;
        return ls.map(l => l.placed ? l : {...shuffled[si++]});
      });
    }, 3000);
    return () => clearInterval(t);
  }, [D.reshuffle, started, ended, result, round]);

  const startGame = () => {
    // Shuffle a fresh word order
    roundOrderRef.current = [...effectivePool].sort(() => Math.random()-0.5);
    setRound(0); setScore(0); setItems([]); setEnded(false);
    setStarted(true); setPops([]);
    startRound(0);
  };

  // Timer
  useEffect(() => {
    if (!started || ended || result !== null) return;
    timerRef.current = setInterval(() => setTimeLeft(t => {
      if (t <= 1) { setResult("timeout"); clearInterval(timerRef.current); return 0; }
      return t - 1;
    }), 1000);
    return () => clearInterval(timerRef.current);
  }, [started, ended, round, result]);

  // Auto-advance after result shown
  useEffect(() => {
    if (result === null) return;
    clearInterval(timerRef.current);
    const delay = result === "correct" ? 900 : 1500;
    const t = setTimeout(() => {
      const nextRound = round + 1;
      if (nextRound >= ROUNDS) { setEnded(true); return; }
      setRound(nextRound);
      startRound(nextRound);
    }, delay);
    return () => clearTimeout(t);
  }, [result]);

  const placeLetter = (letterId) => {
    if (result !== null) return;
    const slot = answer.findIndex(a => a === null);
    if (slot === -1) return;
    const letter = letters.find(l => l.id === letterId);
    if (!letter || letter.placed) return;
    setLetters(ls => ls.map(l => l.id === letterId ? {...l, placed:true} : l));
    const newAnswer = [...answer];
    newAnswer[slot] = {char: letter.char, letterId};
    setAnswer(newAnswer);
    // Check if complete
    if (newAnswer.every(a => a !== null)) {
      const word = newAnswer.map(a => a.char).join("");
      const correct = word === current.word;
      setResult(correct ? "correct" : "wrong");
      if (correct) {
        const pts = Math.ceil(timeLeft / 3);
        setScore(s => s + pts);
        setItems(it => [...it, current.reward]);
        const pid = Date.now();
        setPops(p => [...p, {id:pid, text:`+${pts}pts ✨`}]);
        setTimeout(() => setPops(p => p.filter(x => x.id !== pid)), 1000);
      }
    }
  };

  const removeLetter = (slotIdx) => {
    if (result !== null || answer[slotIdx] === null) return;
    const lid2 = answer[slotIdx].letterId;
    setLetters(ls => ls.map(l => l.id === lid2 ? {...l, placed:false} : l));
    const na = [...answer]; na[slotIdx] = null; setAnswer(na);
  };

  const coinsEarned = score + items.length * 2;
  const uniqueItems = [...new Set(items)];
  const COL = "#10B981";

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.93)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div style={{background:"linear-gradient(160deg,#041a10,#020e08)",border:`2px solid ${COL}44`,borderRadius:28,width:"100%",maxWidth:390,overflow:"hidden",boxShadow:`0 40px 100px rgba(0,0,0,0.9),0 0 50px ${COL}12`}}>
        <div style={{background:"linear-gradient(135deg,#072a18,#041410)",padding:"13px 18px",display:"flex",justifyContent:"space-between",alignItems:"center",borderBottom:`1px solid ${COL}22`}}>
          <div>
            <div style={{fontFamily:"'Fredoka One',cursive",color:COL,fontSize:20,lineHeight:1}}>📝 Word Scramble</div>
            <div style={{color:diffColors[difficulty],fontSize:11,fontWeight:800,marginTop:2}}>{D.label} · {D.rounds} rounds · {D.timePerRound}s each</div>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:10,color:"rgba(255,255,255,0.4)",padding:"7px 13px",cursor:"pointer",fontSize:13,fontWeight:800}}>✕</button>
        </div>

        {!started && !ended && (
          <div style={{padding:28,textAlign:"center"}}>
            <div style={{fontSize:48,marginBottom:8}}>📝</div>
            <div style={{color:"white",fontWeight:900,fontSize:18,marginBottom:4,fontFamily:"'Fredoka One',cursive"}}>Unscramble the Words!</div>
            <div style={{color:diffColors[difficulty],fontWeight:800,fontSize:13,marginBottom:10}}>{D.label}: {D.rounds} rounds · {D.timePerRound}s each{!D.showHint?" · No hints!":""}</div>
            {D.reshuffle&&<div style={{color:"#FF9A60",fontSize:11,background:"rgba(255,150,60,0.1)",borderRadius:8,padding:"6px 12px",marginBottom:10,border:"1px solid rgba(255,150,60,0.3)"}}>⚠️ Letters reshuffle every 3s!</div>}
            <div style={{color:"rgba(255,255,255,0.35)",fontSize:12,lineHeight:1.8,marginBottom:14}}>Tap letters to build the word. Faster = more points!</div>
            <div style={{background:`${COL}10`,border:`1px solid ${COL}25`,borderRadius:14,padding:"12px 16px",marginBottom:20,textAlign:"left"}}>
              <div style={{color:"rgba(255,255,255,0.4)",fontSize:11,fontWeight:800,letterSpacing:1,marginBottom:8}}>🎁 FOOD & CARE REWARDS</div>
              {[["25% correct","🍎 Apple or 🧴 Soap"],["50% correct","🍔 Burger or 💊 Meds"],["75% correct","🍣 Sushi or 🧸 Teddy"],["All correct!","🍣 Sushi + 🌟 Vitamins"]].map(([c,r])=>(
                <div key={c} style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <span style={{color:"rgba(255,255,255,0.35)",fontSize:11}}>{c}</span>
                  <span style={{color:COL,fontSize:11,fontWeight:800}}>{r}</span>
                </div>
              ))}
            </div>
            <button onClick={startGame} style={{background:`linear-gradient(135deg,${COL},#059669)`,color:"white",border:"none",borderRadius:16,padding:"14px 44px",fontSize:17,fontWeight:900,cursor:"pointer",fontFamily:"'Fredoka One',cursive",boxShadow:`0 10px 30px ${COL}55`}}>Play! 📝</button>
          </div>
        )}

        {started && !ended && current && (
          <div style={{padding:"14px 16px"}}>
            {/* HUD */}
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
              <div style={{color:COL,fontWeight:900,fontSize:13}}>Round {round+1}/{ROUNDS}</div>
              <div style={{color:timeLeft<=5?"#FF6060":"rgba(255,255,255,0.6)",fontWeight:900,fontSize:16}}>⏱ {timeLeft}s</div>
              <div style={{color:"#FFD700",fontWeight:900,fontSize:13}}>⭐ {score}pts</div>
            </div>
            {/* Progress bar */}
            <div style={{height:3,background:"rgba(255,255,255,0.07)",borderRadius:2,marginBottom:14}}>
              <div style={{height:"100%",width:`${(timeLeft/D.timePerRound)*100}%`,background:`linear-gradient(90deg,${COL},#A3E635)`,transition:"width 0.9s linear",borderRadius:2}}/>
            </div>
            {/* Hint — hidden on Hard/Master */}
            {D.showHint && (
              <div style={{textAlign:"center",marginBottom:14}}>
                <div style={{color:"rgba(255,255,255,0.5)",fontSize:13,fontWeight:700}}>{current.hint}</div>
              </div>
            )}
            {!D.showHint && (
              <div style={{textAlign:"center",marginBottom:14}}>
                <div style={{color:"rgba(255,80,80,0.55)",fontSize:12,fontWeight:700}}>🙈 No hints at this difficulty!</div>
              </div>
            )}
            {/* Answer slots */}
            <div style={{display:"flex",justifyContent:"center",gap:6,marginBottom:16,position:"relative"}}>
              {pops.map(p => <div key={p.id} style={{position:"absolute",top:-24,left:"50%",transform:"translateX(-50%)",color:"#A3E635",fontWeight:900,fontSize:14,animation:"floatUp 1s ease forwards",whiteSpace:"nowrap"}}>{p.text}</div>)}
              {answer.map((slot, i) => (
                <div key={i} onClick={() => removeLetter(i)} style={{
                  width:38, height:44, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center",
                  background: result==="correct"?"rgba(16,185,129,0.25)":result==="wrong"?"rgba(255,80,80,0.2)":slot?"rgba(255,255,255,0.12)":"rgba(255,255,255,0.05)",
                  border:`2px solid ${result==="correct"?COL:result==="wrong"?"#FF5050":slot?COL+"60":"rgba(255,255,255,0.15)"}`,
                  cursor:slot?"pointer":"default",
                  fontSize:20, fontWeight:900, color:"white",
                  transition:"all 0.15s",
                  boxShadow: result==="correct"?`0 0 12px ${COL}60`:result==="wrong"?"0 0 12px rgba(255,80,80,0.4)":"none",
                }}>
                  {slot ? slot.char : ""}
                </div>
              ))}
            </div>
            {/* Result feedback */}
            {result && (
              <div style={{textAlign:"center",marginBottom:12}}>
                <div style={{fontSize:28}}>{result==="correct"?"✅":result==="timeout"?"⏰":"❌"}</div>
                <div style={{color:result==="correct"?COL:"#FF6060",fontWeight:900,fontSize:14,marginTop:4}}>
                  {result==="correct"?"Correct! +"+Math.ceil((timeLeft+1)/3)+" pts":result==="timeout"?"Time's up! The word was "+current.word:"Wrong! The word was "+current.word}
                </div>
              </div>
            )}
            {/* Letter bank */}
            <div style={{display:"flex",justifyContent:"center",flexWrap:"wrap",gap:7}}>
              {letters.map(l => (
                <div key={l.id} onClick={() => !l.placed && placeLetter(l.id)} style={{
                  width:42, height:48, borderRadius:11, display:"flex", alignItems:"center", justifyContent:"center",
                  background: l.placed?"rgba(255,255,255,0.04)":"linear-gradient(135deg,rgba(16,185,129,0.25),rgba(5,150,105,0.15))",
                  border:`2px solid ${l.placed?"rgba(255,255,255,0.08)":COL+"60"}`,
                  cursor:l.placed?"default":"pointer",
                  fontSize:22, fontWeight:900, color:l.placed?"rgba(255,255,255,0.15)":"white",
                  transition:"all 0.12s",
                  transform:l.placed?"scale(0.92)":"scale(1)",
                }}>
                  {l.placed ? "" : l.char}
                </div>
              ))}
            </div>
          </div>
        )}

        {ended && (
          <div style={{padding:26,textAlign:"center"}}>
            <div style={{fontSize:50,marginBottom:8}}>{score>=25?"🏆":score>=15?"🥈":score>=8?"🥉":"📝"}</div>
            <div style={{color:"white",fontWeight:900,fontSize:21,fontFamily:"'Fredoka One',cursive",marginBottom:4}}>Done!</div>
            <div style={{color:"rgba(255,255,255,0.3)",fontSize:12,marginBottom:16}}>{items.length}/{ROUNDS} correct · {score} pts</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9,marginBottom:16}}>
              <div style={{background:"rgba(255,200,0,0.07)",border:"1px solid rgba(255,200,0,0.18)",borderRadius:14,padding:"13px 8px"}}>
                <div style={{color:"rgba(255,255,255,0.3)",fontSize:10,fontWeight:700,marginBottom:3}}>COINS</div>
                <div style={{color:"#FFD700",fontSize:30,fontWeight:900,fontFamily:"'Fredoka One',cursive"}}>🪙{coinsEarned}</div>
              </div>
              <div style={{background:`${COL}10`,border:`1px solid ${COL}25`,borderRadius:14,padding:"13px 8px"}}>
                <div style={{color:"rgba(255,255,255,0.3)",fontSize:10,fontWeight:700,marginBottom:3}}>ITEMS WON</div>
                <div style={{fontSize:20,minHeight:28}}>{uniqueItems.length>0?uniqueItems.map(id=>SHOP_ITEMS.find(i=>i.id===id)?.emoji||"").join(" "):"—"}</div>
              </div>
            </div>
            <div style={{display:"flex",gap:10,justifyContent:"center"}}>
              <button onClick={startGame} style={{background:`linear-gradient(135deg,${COL},#059669)`,color:"white",border:"none",borderRadius:13,padding:"12px 22px",fontSize:14,fontWeight:900,cursor:"pointer"}}>Again 📝</button>
              <button onClick={()=>{onEarn(coinsEarned,uniqueItems);onClose();}} style={{background:"linear-gradient(135deg,#48B020,#309008)",color:"white",border:"none",borderRadius:13,padding:"12px 22px",fontSize:14,fontWeight:900,cursor:"pointer"}}>Collect 🪙</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Color Burst ───────────────────────────────────────────────────
// Tap the matching colour tile as fast as possible — earns furniture
const COLOR_TILES = [
  {name:"RED",   color:"#FF4444", emoji:"🔴"},
  {name:"BLUE",  color:"#4488FF", emoji:"🔵"},
  {name:"GREEN", color:"#44CC44", emoji:"🟢"},
  {name:"GOLD",  color:"#FFD700", emoji:"🟡"},
  {name:"PINK",  color:"#FF80C0", emoji:"🩷"},
  {name:"TEAL",  color:"#00D4AA", emoji:"🩵"},
];

function ColorBurstGame({ onClose, onEarn, difficulty=0 }) {
  // Difficulty scaling:
  // 0 Novice:  2×2 grid (4 choices), 15 rounds, starts at 3.5s, min 1.4s
  // 1 Easy:    2×2 grid,             15 rounds, starts at 3.0s, min 1.2s
  // 2 Medium:  2×3 grid (6 choices), 15 rounds, starts at 2.5s, min 0.9s — includes emojis only, no labels
  // 3 Hard:    2×3 grid,             18 rounds, starts at 2.0s, min 0.7s — no labels
  // 4 Master:  3×3 grid (9 choices), 20 rounds, starts at 1.5s, min 0.55s — no labels, no name shown on target
  const D = [
    {choices:4, cols:2, rounds:15, baseTime:3500, minTime:1400, showLabel:true,  showName:true,  label:"🌱 Novice"},
    {choices:4, cols:2, rounds:15, baseTime:3000, minTime:1200, showLabel:true,  showName:true,  label:"⚡ Easy"},
    {choices:6, cols:3, rounds:15, baseTime:2500, minTime:900,  showLabel:false, showName:true,  label:"🔥 Medium"},
    {choices:6, cols:3, rounds:18, baseTime:2000, minTime:700,  showLabel:false, showName:false, label:"💀 Hard"},
    {choices:9, cols:3, rounds:20, baseTime:1500, minTime:550,  showLabel:false, showName:false, label:"👑 Master"},
  ][Math.min(difficulty,4)];

  const diffColors=["#86EFAC","#FFD700","#FF8C00","#FF4444","#E879F9"];
  const ROUNDS = D.rounds;
  const [target,setTarget]   = useState(null);
  const [choices,setChoices] = useState([]);
  const [round,setRound]     = useState(0);
  const [score,setScore]     = useState(0);
  const [streak,setStreak]   = useState(0);
  const [bestStreak,setBestStreak] = useState(0);
  const [msLeft,setMsLeft]   = useState(D.baseTime);
  const [result,setResult]   = useState(null);
  const [started,setStarted] = useState(false);
  const [ended,setEnded]     = useState(false);
  const [pops,setPops]       = useState([]);
  const msRef = useRef(D.baseTime), timerRef = useRef(null), pid = useRef(0);

  const getTimeLimit = (r) => Math.max(D.minTime, D.baseTime - r * Math.round((D.baseTime-D.minTime)/D.rounds));

  const startRound = useCallback((r) => {
    const shuffled = [...COLOR_TILES].sort(() => Math.random()-0.5);
    const tgt = shuffled[0];
    const ch = shuffled.slice(0, D.choices).sort(() => Math.random()-0.5);
    const lim = getTimeLimit(r);
    setTarget(tgt); setChoices(ch);
    setResult(null); setMsLeft(lim); msRef.current = lim;
  }, [D.choices, D.baseTime, D.minTime, D.rounds]);

  const startGame = () => {
    setRound(0); setScore(0); setStreak(0); setBestStreak(0);
    setStarted(true); setEnded(false); setPops([]);
    startRound(0);
  };

  // Countdown timer (ms precision via 50ms ticks)
  useEffect(() => {
    if (!started || ended || result !== null) return;
    timerRef.current = setInterval(() => {
      setMsLeft(m => {
        const nm = m - 50;
        if (nm <= 0) { clearInterval(timerRef.current); setResult("timeout"); setStreak(0); return 0; }
        return nm;
      });
    }, 50);
    return () => clearInterval(timerRef.current);
  }, [started, ended, round, result]);

  // Auto-advance
  useEffect(() => {
    if (result === null) return;
    clearInterval(timerRef.current);
    const t = setTimeout(() => {
      const nr = round + 1;
      if (nr >= ROUNDS) { setEnded(true); return; }
      setRound(nr);
      startRound(nr);
    }, 600);
    return () => clearTimeout(t);
  }, [result]);

  const tap = (tile) => {
    if (result !== null) return;
    clearInterval(timerRef.current);
    const correct = tile.name === target.name;
    const speed = msRef.current - msLeft; // how quickly they tapped
    const timePct = msLeft / msRef.current;
    if (correct) {
      const bonus = streak >= 4 ? 3 : streak >= 2 ? 2 : 1;
      const pts = Math.round((1 + timePct * 2) * bonus);
      setScore(s => s + pts);
      setStreak(str => { const ns=str+1; setBestStreak(b=>Math.max(b,ns)); return ns; });
      setResult("hit");
      const p = ++pid.current;
      setPops(pp => [...pp, {id:p, text:`+${pts}${streak>=4?" 🔥":""}`, color:tile.color}]);
      setTimeout(() => setPops(pp => pp.filter(x=>x.id!==p)), 700);
    } else {
      setStreak(0);
      setResult("miss");
    }
  };

  const coinsEarned = Math.floor(score * 1.5);
  const bonusItems = () => {
    if (score >= 50) return ["f_fishtank","f_tv"];
    if (score >= 35) return ["f_tv"];
    if (score >= 22) return ["f_chair"];
    if (score >= 12) return ["f_lamp"];
    if (score >= 5)  return ["f_plant"];
    return [];
  };

  const COL = "#F59E0B";
  const pct = msLeft / getTimeLimit(round);

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.93)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div style={{background:"linear-gradient(160deg,#1a1000,#0e0800)",border:`2px solid ${COL}44`,borderRadius:28,width:"100%",maxWidth:390,overflow:"hidden",boxShadow:`0 40px 100px rgba(0,0,0,0.9),0 0 50px ${COL}12`}}>
        <div style={{background:"linear-gradient(135deg,#2a1800,#180e00)",padding:"13px 18px",display:"flex",justifyContent:"space-between",alignItems:"center",borderBottom:`1px solid ${COL}22`}}>
          <div>
            <div style={{fontFamily:"'Fredoka One',cursive",color:COL,fontSize:20,lineHeight:1}}>🎨 Color Burst!</div>
            <div style={{color:diffColors[difficulty],fontSize:11,fontWeight:800,marginTop:2}}>{D.label} · {D.choices} tiles · {D.rounds} rounds</div>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:10,color:"rgba(255,255,255,0.4)",padding:"7px 13px",cursor:"pointer",fontSize:13,fontWeight:800}}>✕</button>
        </div>

        {!started && !ended && (
          <div style={{padding:26,textAlign:"center"}}>
            <div style={{fontSize:48,marginBottom:8}}>🎨</div>
            <div style={{color:"white",fontWeight:900,fontSize:18,marginBottom:4,fontFamily:"'Fredoka One',cursive"}}>Tap the Matching Color!</div>
            <div style={{color:diffColors[difficulty],fontWeight:800,fontSize:13,marginBottom:10}}>{D.label}: {D.choices} tiles · {D.rounds} rounds{!D.showLabel?" · No labels!":""}</div>
            <div style={{color:"rgba(255,255,255,0.35)",fontSize:12,lineHeight:1.8,marginBottom:14}}>A color appears at the top — tap the<br/>matching tile before time runs out!<br/>Gets faster each round. Streaks = bonus!</div>
            <div style={{background:`${COL}10`,border:`1px solid ${COL}25`,borderRadius:14,padding:"12px 16px",marginBottom:20,textAlign:"left"}}>
              <div style={{color:"rgba(255,255,255,0.4)",fontSize:11,fontWeight:800,letterSpacing:1,marginBottom:8}}>🏠 FURNITURE REWARDS</div>
              {[["5 score","🪴 Plant"],["12 score","💡 Floor Lamp"],["22 score","🪑 Armchair"],["35 score","📺 Big TV"],["50 score","🐠 Fish Tank + 📺 TV"]].map(([c,r])=>(
                <div key={c} style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <span style={{color:"rgba(255,255,255,0.35)",fontSize:11}}>{c}</span>
                  <span style={{color:COL,fontSize:11,fontWeight:800}}>{r}</span>
                </div>
              ))}
            </div>
            <button onClick={startGame} style={{background:`linear-gradient(135deg,${COL},#D97706)`,color:"white",border:"none",borderRadius:16,padding:"14px 44px",fontSize:17,fontWeight:900,cursor:"pointer",fontFamily:"'Fredoka One',cursive",boxShadow:`0 10px 30px ${COL}55`}}>Play! 🎨</button>
          </div>
        )}

        {started && !ended && target && (
          <div style={{padding:"14px 16px"}}>
            {/* HUD */}
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <div style={{color:"rgba(255,255,255,0.4)",fontSize:12,fontWeight:700}}>Round {round+1}/{ROUNDS}</div>
              <div style={{color:"#FFD700",fontWeight:900,fontSize:14}}>⭐ {score}</div>
              <div style={{color:streak>=4?"#FF9A60":"rgba(255,255,255,0.4)",fontSize:12,fontWeight:700}}>🔥{streak}</div>
            </div>
            {/* Time bar */}
            <div style={{height:6,background:"rgba(255,255,255,0.07)",borderRadius:3,marginBottom:16,overflow:"hidden"}}>
              <div style={{height:"100%",width:`${pct*100}%`,background:`linear-gradient(90deg,${pct>0.5?"#44CC44":pct>0.25?"#FFD700":"#FF4444"},${target.color})`,transition:"width 0.04s linear",borderRadius:3}}/>
            </div>
            {/* Target color display */}
            <div style={{position:"relative",textAlign:"center",marginBottom:16}}>
              {pops.map(p=>(
                <div key={p.id} style={{position:"absolute",top:-20,left:"50%",transform:"translateX(-50%)",color:p.color,fontWeight:900,fontSize:16,animation:"floatUp 0.7s ease forwards",whiteSpace:"nowrap",textShadow:`0 0 10px ${p.color}`}}>{p.text}</div>
              ))}
              <div style={{
                display:"inline-flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
                width:100,height:74,borderRadius:20,
                background:`linear-gradient(135deg,${target.color}44,${target.color}22)`,
                border:`3px solid ${result==="hit"?"#A3E635":result==="miss"?"#FF4444":result==="timeout"?"#FF8C00":target.color}`,
                boxShadow:`0 0 30px ${target.color}60`,
                transition:"border 0.15s",
              }}>
                <div style={{fontSize:34}}>{target.emoji}</div>
                {D.showName && <div style={{color:target.color,fontWeight:900,fontSize:13,letterSpacing:1}}>{target.name}</div>}
              </div>
              {result && (
                <div style={{marginTop:8,fontSize:13,fontWeight:900,color:result==="hit"?"#A3E635":result==="timeout"?"#FF8C00":"#FF5050"}}>
                  {result==="hit"?"⚡ Nice!":result==="timeout"?`⏰ Too slow! (${target.name})`:result==="miss"?`❌ Wrong! (${target.name})`:""}
                </div>
              )}
            </div>
            {/* Choice grid — variable columns */}
            <div style={{display:"grid",gridTemplateColumns:`repeat(${D.cols},1fr)`,gap:8}}>
              {choices.map(tile => (
                <button key={tile.name} onClick={() => tap(tile)} style={{
                  padding:D.choices>4?"12px 6px":"16px 8px",borderRadius:14,cursor:result?"default":"pointer",
                  background:`linear-gradient(135deg,${tile.color}28,${tile.color}14)`,
                  border:`2px solid ${result && tile.name===target.name?"#A3E635":result && tile.name!==target.name && result==="miss"?"#FF4444":tile.color+"50"}`,
                  display:"flex",flexDirection:"column",alignItems:"center",gap:3,
                  boxShadow:result===null?`0 4px 16px ${tile.color}20`:"none",
                  transition:"all 0.12s",
                  transform:result===null?"scale(1)":"scale(0.97)",
                }}>
                  <span style={{fontSize:D.choices>4?26:30}}>{tile.emoji}</span>
                  {D.showLabel && <span style={{color:tile.color,fontWeight:900,fontSize:11,letterSpacing:0.5}}>{tile.name}</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {ended && (
          <div style={{padding:26,textAlign:"center"}}>
            <div style={{fontSize:50,marginBottom:8}}>{score>=50?"🏆":score>=35?"🥈":score>=22?"🥉":"🎨"}</div>
            <div style={{color:"white",fontWeight:900,fontSize:21,fontFamily:"'Fredoka One',cursive",marginBottom:4}}>Color Expert!</div>
            <div style={{color:"rgba(255,255,255,0.3)",fontSize:12,marginBottom:16}}>{score} pts · best streak {bestStreak}</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9,marginBottom:16}}>
              <div style={{background:"rgba(255,200,0,0.07)",border:"1px solid rgba(255,200,0,0.18)",borderRadius:14,padding:"13px 8px"}}>
                <div style={{color:"rgba(255,255,255,0.3)",fontSize:10,fontWeight:700,marginBottom:3}}>COINS</div>
                <div style={{color:"#FFD700",fontSize:30,fontWeight:900,fontFamily:"'Fredoka One',cursive"}}>🪙{coinsEarned}</div>
              </div>
              <div style={{background:`${COL}10`,border:`1px solid ${COL}25`,borderRadius:14,padding:"13px 8px"}}>
                <div style={{color:"rgba(255,255,255,0.3)",fontSize:10,fontWeight:700,marginBottom:3}}>FURNITURE WON</div>
                <div style={{fontSize:20,minHeight:28}}>{bonusItems().length>0?bonusItems().map(id=>SHOP_ITEMS.find(i=>i.id===id)?.emoji||"").join(" "):"—"}</div>
              </div>
            </div>
            <div style={{display:"flex",gap:10,justifyContent:"center"}}>
              <button onClick={startGame} style={{background:`linear-gradient(135deg,${COL},#D97706)`,color:"white",border:"none",borderRadius:13,padding:"12px 22px",fontSize:14,fontWeight:900,cursor:"pointer"}}>Again 🎨</button>
              <button onClick={()=>{onEarn(coinsEarned,bonusItems());onClose();}} style={{background:"linear-gradient(135deg,#48B020,#309008)",color:"white",border:"none",borderRadius:13,padding:"12px 22px",fontSize:14,fontWeight:900,cursor:"pointer"}}>Collect 🪙</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


// ── Difficulty levels ─────────────────────────────────────────────
// Level 1 (0-14s):  slow fall, low spawn, basics only
// Level 2 (15-29s): moderate fall, more spawns, diamonds appear
// Level 3 (30-44s): fast fall, high spawn rate, bombs appear (avoid!)
// Level 4 (45-60s): very fast, frenzy spawn, lots of bombs & specials
const WAVE_LEVELS = [
  { minTime:46, level:4, label:"⚡ FRENZY",  color:"#FF4444", spawnMs:320, fallMin:700,  fallMax:1050, bombChance:0.22, specialChance:0.28 },
  { minTime:31, level:3, label:"🔥 FAST",    color:"#FF8C00", spawnMs:480, fallMin:950,  fallMax:1450, bombChance:0.14, specialChance:0.22 },
  { minTime:16, level:2, label:"⚡ MEDIUM",  color:"#FFD700", spawnMs:650, fallMin:1300, fallMax:1900, bombChance:0.06, specialChance:0.16 },
  { minTime:1,  level:1, label:"🌱 EASY",    color:"#86EFAC", spawnMs:950, fallMin:2000, fallMax:2900, bombChance:0,    specialChance:0.10 },
];
const getWave = (timeLeft) => WAVE_LEVELS.find(w => timeLeft >= w.minTime) || WAVE_LEVELS[0];

function MiniGame({ petName, onClose, onEarn, difficulty=0 }) {
  // Difficulty scaling — multiplier applied to wave speeds & bomb chance
  // 0 Novice:  standard waves, smaller play area (easier to catch)
  // 1 Easy:    standard
  // 2 Medium:  15% faster spawns, 20% faster fall, +5% bombs
  // 3 Hard:    30% faster, +10% bombs, treats are smaller
  // 4 Master:  50% faster, +15% bombs, treats tiny, fakes (bomb that looks normal for 0.3s)
  const spawnMult = [1.25, 1.0, 0.85, 0.7, 0.5][Math.min(difficulty,4)];
  const fallMult  = [0.7,  1.0, 1.2,  1.4, 1.6][Math.min(difficulty,4)];
  const bombAdd   = [0,    0,   0.05, 0.1, 0.15][Math.min(difficulty,4)];
  const treatSize = [30,   28,  26,   22,  18][Math.min(difficulty,4)];
  const diffNames = ["🌱 Novice","⚡ Easy","🔥 Medium","💀 Hard","👑 Master"];
  const diffColors= ["#86EFAC","#FFD700","#FF8C00","#FF4444","#E879F9"];

  const TOTAL_TIME = 60;
  const [treats,setTreats]=useState([]);
  const [score,setScore]=useState(0);
  const [timeLeft,setTimeLeft]=useState(TOTAL_TIME);
  const [started,setStarted]=useState(false);
  const [ended,setEnded]=useState(false);
  const [combo,setCombo]=useState(0);
  const [misses,setMisses]=useState(0);
  const [pops,setPops]=useState([]);
  const [wave,setWave]=useState(WAVE_LEVELS[WAVE_LEVELS.length-1]);
  const [waveFlash,setWaveFlash]=useState(false);
  const prevWaveRef=useRef(1);
  const areaRef=useRef(null),spawnRef=useRef(null),timerRef=useRef(null),tid=useRef(0);
  const timeLeftRef=useRef(TOTAL_TIME);

  // Update wave whenever timeLeft changes
  useEffect(()=>{
    const newWave=getWave(timeLeft);
    if(newWave.level!==prevWaveRef.current){
      prevWaveRef.current=newWave.level;
      setWave(newWave);
      setWaveFlash(true);
      setTimeout(()=>setWaveFlash(false),1200);
      // Restart spawn interval at new rate
      if(spawnRef.current){
        clearInterval(spawnRef.current);
        spawnRef.current=setInterval(spawnTreat,Math.round(newWave.spawnMs*spawnMult));
      }
    }
    timeLeftRef.current=timeLeft;
  },[timeLeft]);

  const spawnTreat=useCallback(()=>{
    const w=getWave(timeLeftRef.current);
    const effectiveBomb = Math.min(0.5, w.bombChance + bombAdd);
    const isBomb = effectiveBomb>0 && Math.random()<effectiveBomb;
    const isSpecial=!isBomb&&Math.random()<w.specialChance;
    let emoji,value;
    if(isBomb){ emoji=["💣","🧨"][Math.floor(Math.random()*2)]; value=-3; }
    else if(isSpecial){ emoji=Math.random()<0.45?"💎":"⭐"; value=emoji==="💎"?5:3; }
    else { emoji=["🍖","🐟","🧀","🍗","🥕","🍪","🎁","🦴","🥩"][Math.floor(Math.random()*9)]; value=1; }
    const id=++tid.current;
    const x=6+Math.random()*80;
    const baseDur = w.fallMin+Math.random()*(w.fallMax-w.fallMin);
    const dur = Math.round(baseDur * fallMult);
    const wobble=!isBomb&&Math.random()<0.3;
    setTreats(t=>[...t,{id,x,emoji,value,dur,isBomb,wobble}]);
    setTimeout(()=>{
      setTreats(t=>{
        const still=t.find(tr=>tr.id===id);
        if(still&&!still.isBomb) setMisses(m=>m+1);
        return t.filter(tr=>tr.id!==id);
      });
    },dur);
  },[bombAdd, fallMult]);

  const start=()=>{
    prevWaveRef.current=1;
    const startWave=getWave(TOTAL_TIME);
    setWave(startWave);
    setStarted(true);setEnded(false);setScore(0);setCombo(0);
    setMisses(0);setTreats([]);setTimeLeft(TOTAL_TIME);
    timeLeftRef.current=TOTAL_TIME;
    setWaveFlash(false);
  };

  useEffect(()=>{
    if(!started||ended)return;
    const startWave=getWave(TOTAL_TIME);
    spawnRef.current=setInterval(spawnTreat,Math.round(startWave.spawnMs*spawnMult));
    timerRef.current=setInterval(()=>setTimeLeft(t=>{
      if(t<=1){setEnded(true);return 0;}
      return t-1;
    }),1000);
    return()=>{clearInterval(spawnRef.current);clearInterval(timerRef.current);};
  },[started,ended,spawnTreat]);

  useEffect(()=>{
    if(ended){clearInterval(spawnRef.current);clearInterval(timerRef.current);setTreats([]);}
  },[ended]);

  const catchTreat=(id,value,isBomb,xP,yP)=>{
    setTreats(t=>t.filter(tr=>tr.id!==id));
    const pid=Date.now()+Math.random();
    if(isBomb){
      setScore(s=>Math.max(0,s+value));setCombo(0);
      setPops(p=>[...p,{id:pid,x:xP,y:yP,text:"💥 OUCH!",color:"#FF4444"}]);
    } else {
      setScore(s=>s+value);setCombo(c=>c+1);
      const text=combo>=4?`🔥x${combo+1}!`:`+${value}`;
      setPops(p=>[...p,{id:pid,x:xP,y:yP,text,color:value>=5?"#FFD700":value>=3?"#78C8FF":"#86EFAC"}]);
    }
    setTimeout(()=>setPops(p=>p.filter(pp=>pp.id!==pid)),900);
  };

  const earned=Math.max(0,score-Math.floor(misses*0.5));
  const timePct=(timeLeft/TOTAL_TIME)*100;

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.92)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div style={{background:"linear-gradient(160deg,#0C1A30,#080E1E)",border:`2px solid ${wave.color}44`,borderRadius:28,width:"100%",maxWidth:380,overflow:"hidden",boxShadow:`0 36px 90px rgba(0,0,0,0.85), 0 0 40px ${wave.color}18`}}>
        <div style={{background:"linear-gradient(135deg,#183668,#0C1E48)",padding:"13px 18px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <div style={{fontFamily:"'Fredoka One',cursive",color:"#78C8FF",fontSize:20,lineHeight:1}}>🎮 Treat Catch!</div>
            <div style={{color:diffColors[difficulty],fontSize:11,fontWeight:800,marginTop:2}}>{diffNames[difficulty]}</div>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,0.08)",border:"1px solid rgba(255,255,255,0.12)",borderRadius:10,color:"rgba(255,255,255,0.45)",padding:"7px 14px",cursor:"pointer",fontSize:14,fontWeight:800}}>✕</button>
        </div>

        {!started&&!ended&&(
          <div style={{padding:28,textAlign:"center"}}>
            <div style={{fontSize:48,marginBottom:10}}>🎯</div>
            <div style={{color:"white",fontWeight:800,fontSize:18,marginBottom:6}}>Catch falling treats!</div>
            <div style={{color:diffColors[difficulty],fontWeight:800,fontSize:13,marginBottom:8}}>{diffNames[difficulty]}{difficulty>=2?` · Faster & more bombs!`:""}</div>
            <div style={{color:"rgba(255,255,255,0.38)",fontSize:12,marginBottom:16,lineHeight:1.8}}>
              💎 = 5pts &nbsp;·&nbsp; ⭐ = 3pts &nbsp;·&nbsp; 🍖 = 1pt<br/>
              💣 = <span style={{color:"#FF6060"}}>-3pts AVOID!</span>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:20,textAlign:"left"}}>
              {[...WAVE_LEVELS].reverse().map(w=>(
                <div key={w.level} style={{background:`${w.color}12`,border:`1px solid ${w.color}30`,borderRadius:10,padding:"8px 12px"}}>
                  <div style={{color:w.color,fontWeight:900,fontSize:12}}>{w.label}</div>
                  <div style={{color:"rgba(255,255,255,0.35)",fontSize:10,marginTop:2}}>
                    {w.level===1?"0–15s":w.level===2?"15–30s":w.level===3?"30–45s":"45–60s"}
                  </div>
                </div>
              ))}
            </div>
            <button onClick={start} style={{background:"linear-gradient(135deg,#3478F0,#1450C8)",color:"white",border:"none",borderRadius:18,padding:"15px 44px",fontSize:18,fontWeight:900,cursor:"pointer",fontFamily:"'Fredoka One',cursive",boxShadow:"0 10px 32px rgba(52,120,240,0.55)"}}>Let's Go! 🚀</button>
          </div>
        )}

        {started&&!ended&&(
          <>
            {/* Wave flash banner */}
            {waveFlash&&(
              <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",background:"rgba(0,0,0,0.85)",border:`2px solid ${wave.color}`,borderRadius:18,padding:"12px 28px",zIndex:20,textAlign:"center",pointerEvents:"none",animation:"bounceIn 0.4s ease"}}>
                <div style={{color:wave.color,fontFamily:"'Fredoka One',cursive",fontSize:26,fontWeight:900}}>{wave.label}</div>
                <div style={{color:"rgba(255,255,255,0.5)",fontSize:12,marginTop:2}}>Level {wave.level}!</div>
              </div>
            )}
            {/* HUD */}
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"9px 14px",background:"rgba(0,0,0,0.3)"}}>
              <div style={{color:"#FFD700",fontWeight:900,fontSize:16}}>🪙 {score}</div>
              <div style={{textAlign:"center"}}>
                <div style={{color:wave.color,fontWeight:900,fontSize:13,letterSpacing:0.5}}>{wave.label}</div>
                <div style={{color:timeLeft<=10?"#FF6060":"rgba(255,255,255,0.7)",fontWeight:900,fontSize:16}}>⏱ {timeLeft}s</div>
              </div>
              <div style={{color:"#FF9A60",fontWeight:900,fontSize:16}}>🔥 x{combo}</div>
            </div>
            {/* Progress bar */}
            <div style={{height:4,background:"rgba(255,255,255,0.07)"}}>
              <div style={{height:"100%",width:`${timePct}%`,background:`linear-gradient(90deg,${wave.color},${wave.color}88)`,transition:"width 0.9s linear,background 0.6s ease"}}/>
            </div>
            {/* Play area */}
            <div ref={areaRef} style={{position:"relative",height:248,background:`linear-gradient(180deg,#060C1A,#0C1C36 70%,${wave.color}08)`,overflow:"hidden",cursor:"crosshair"}}>
              {/* Level divider hint lines (faint) */}
              {pops.map(p=>(<div key={p.id} style={{position:"absolute",left:`${p.x}%`,top:`${p.y}%`,transform:"translateX(-50%)",color:p.color||"#FFD700",fontWeight:900,fontSize:14,pointerEvents:"none",animation:"floatUp 0.9s ease forwards",zIndex:10,whiteSpace:"nowrap",textShadow:`0 0 8px ${p.color||"#FFD700"}`}}>{p.text}</div>))}
              {treats.map(tr=>(
                <div key={tr.id}
                  onClick={e=>{
                    const r=areaRef.current?.getBoundingClientRect();
                    catchTreat(tr.id,tr.value,tr.isBomb,((e.clientX-r.left)/r.width)*100,((e.clientY-r.top)/r.height)*100);
                  }}
                  style={{
                    position:"absolute",left:`${tr.x}%`,
                    fontSize:tr.value>=5?treatSize+6:tr.isBomb?treatSize+2:tr.value>=3?treatSize+2:treatSize,
                    lineHeight:1,cursor:"pointer",
                    animation:`fallDown ${tr.dur}ms linear forwards`,
                    userSelect:"none",
                    filter:tr.isBomb?"drop-shadow(0 0 8px #FF4444)":tr.value>=5?"drop-shadow(0 0 14px #FFD700)":tr.value>=3?"drop-shadow(0 0 8px #A0C8FF)":"none",
                    transform:`rotate(${tr.wobble?(Math.random()<0.5?8:-8):0}deg)`,
                  }}
                >{tr.emoji}</div>
              ))}
            </div>
          </>
        )}

        {ended&&(
          <div style={{padding:28,textAlign:"center"}}>
            <div style={{fontSize:52,marginBottom:10}}>{earned>=35?"🏆":earned>=20?"🥈":earned>=10?"🥉":"🎉"}</div>
            <div style={{color:"white",fontWeight:900,fontSize:22,marginBottom:4,fontFamily:"'Fredoka One',cursive"}}>Time's Up!</div>
            <div style={{color:"rgba(255,255,255,0.35)",fontSize:12,marginBottom:18}}>{misses} misses · {score} pts · combo best</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:20}}>
              <div style={{background:"rgba(255,200,0,0.07)",border:"1px solid rgba(255,200,0,0.2)",borderRadius:14,padding:"14px 10px"}}>
                <div style={{color:"rgba(255,255,255,0.35)",fontSize:10,fontWeight:700,marginBottom:4}}>COINS EARNED</div>
                <div style={{color:"#FFD700",fontSize:32,fontWeight:900,fontFamily:"'Fredoka One',cursive"}}>🪙 {earned}</div>
              </div>
              <div style={{background:"rgba(255,150,60,0.07)",border:"1px solid rgba(255,150,60,0.2)",borderRadius:14,padding:"14px 10px"}}>
                <div style={{color:"rgba(255,255,255,0.35)",fontSize:10,fontWeight:700,marginBottom:4}}>FOOD BONUS</div>
                <div style={{fontSize:24,minHeight:28}}>
                  {earned>=40?"🌟":earned>=25?"🍣":earned>=12?"🎂":earned>=5?"🍎":"—"}
                </div>
              </div>
            </div>
            <div style={{display:"flex",gap:10,justifyContent:"center"}}>
              <button onClick={start} style={{background:"linear-gradient(135deg,#3478F0,#1450C8)",color:"white",border:"none",borderRadius:13,padding:"12px 24px",fontSize:14,fontWeight:900,cursor:"pointer"}}>Play Again</button>
              <button onClick={()=>{
                const bonusItems=[];
                if(earned>=40) bonusItems.push("vit");
                else if(earned>=25) bonusItems.push("sushi");
                else if(earned>=12) bonusItems.push("cake");
                else if(earned>=5) bonusItems.push("apple");
                onEarn(earned,bonusItems);onClose();
              }} style={{background:"linear-gradient(135deg,#48B020,#309008)",color:"white",border:"none",borderRadius:13,padding:"12px 24px",fontSize:14,fontWeight:900,cursor:"pointer"}}>Collect 🪙</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Furniture Placement System ────────────────────────────────────

// Zones per item: {room, label, description, x, y} — x/y are SVG coords in the room (0-400, 0-248)
const FURNITURE_ZONES = {
  f_tv: [
    { room:"living", zone:"tv-left",   label:"Left Wall",   desc:"By the window",      x:105, y:148 },
    { room:"living", zone:"tv-center", label:"Center Wall", desc:"Main feature wall",   x:190, y:148 },
    { room:"living", zone:"tv-right",  label:"Right Wall",  desc:"By the bookshelf",   x:262, y:148 },
  ],
  f_chair: [
    { room:"living", zone:"ch-left",  label:"By Window",   desc:"Cozy reading spot",   x:95,  y:184 },
    { room:"living", zone:"ch-mid",   label:"Center",      desc:"Middle of the room",  x:175, y:184 },
    { room:"living", zone:"ch-right", label:"Right Side",  desc:"Near the bookshelf",  x:260, y:184 },
    { room:"bedroom",zone:"ch-bed",   label:"Beside Bed",  desc:"Bedside chair",       x:280, y:185 },
  ],
  f_blanket: [
    { room:"bedroom", zone:"bl-bed",    label:"On the Bed",    desc:"Cozy bed cover",     x:200, y:194 },
    { room:"living",  zone:"bl-couch",  label:"On Couch",      desc:"Sofa throw blanket", x:200, y:188 },
  ],
  f_picture: [
    { room:"living",  zone:"pic-left",   label:"Left Wall",  desc:"Above window",         x:165, y:107 },
    { room:"living",  zone:"pic-center", label:"Center",     desc:"Main wall focal point", x:210, y:107 },
    { room:"bedroom", zone:"pic-bed",    label:"Above Bed",  desc:"Dreamy bedroom art",    x:200, y:107 },
    { room:"kitchen", zone:"pic-kit",    label:"Kitchen",    desc:"Brighten the kitchen",  x:260, y:108 },
  ],
  f_lamp: [
    { room:"living",  zone:"lm-left",  label:"Left Corner",  desc:"By the window",         x:220, y:172 },
    { room:"living",  zone:"lm-right", label:"Right Corner", desc:"Near the bookshelf",    x:310, y:172 },
    { room:"bedroom", zone:"lm-night", label:"Nightstand",   desc:"Bedside reading light", x:121, y:172 },
    { room:"bedroom", zone:"lm-dresser",label:"Dresser Side",desc:"Warm bedroom glow",     x:310, y:172 },
  ],
  f_plant: [
    { room:"living",  zone:"pl-left",   label:"By Window",   desc:"Gets plenty of light",  x:236, y:193 },
    { room:"living",  zone:"pl-right",  label:"Right Corner",desc:"Corner decoration",      x:305, y:193 },
    { room:"bedroom", zone:"pl-bed",    label:"Bedroom",     desc:"Fresh air while you sleep",x:282,y:194},
    { room:"kitchen", zone:"pl-kit",    label:"Kitchen",     desc:"Herbs & greenery",        x:350, y:170},
  ],
  f_clock: [
    { room:"living",  zone:"cl-shelf",  label:"Bookshelf",   desc:"On the bookshelf",       x:208, y:114 },
    { room:"living",  zone:"cl-wall",   label:"Center Wall", desc:"Above the furniture",    x:240, y:114 },
    { room:"bedroom", zone:"cl-bed",    label:"Bedroom Wall",desc:"Wake up on time!",        x:230, y:114 },
    { room:"kitchen", zone:"cl-kit",    label:"Kitchen",     desc:"Time your cooking",       x:268, y:108 },
  ],
  f_fishtank: [
    { room:"living",  zone:"ft-left",   label:"Left Side",   desc:"Living room centerpiece",x:155, y:156 },
    { room:"living",  zone:"ft-shelf",  label:"By Bookshelf",desc:"Next to the books",       x:230, y:156 },
    { room:"kitchen", zone:"ft-kit",    label:"Kitchen",     desc:"Watch fish while cooking",x:200, y:158 },
  ],
};

// Room colours for placement UI
const ROOM_COLORS = {
  living:"#FB923C", kitchen:"#F59E0B", bedroom:"#A78BFA", bathroom:"#38BDF8"
};
const ROOM_LABELS = {
  living:"🛋️ Living Room", kitchen:"🍳 Kitchen", bedroom:"🛏️ Bedroom", bathroom:"🛁 Bathroom"
};


// Furniture size hints for rendering the ghost in the placer (SVG units)
const ITEM_SIZE = {
  f_tv:       { w:62, h:48, type:"floor" },
  f_chair:    { w:44, h:36, type:"floor" },
  f_blanket:  { w:90, h:18, type:"floor" },
  f_picture:  { w:40, h:30, type:"wall"  },
  f_lamp:     { w:22, h:48, type:"floor" },
  f_plant:    { w:26, h:30, type:"floor" },
  f_clock:    { w:26, h:26, type:"wall"  },
  f_fishtank: { w:56, h:36, type:"floor" },
};

// Which rooms each item can go in
const ITEM_ROOMS = {
  f_tv:       ["living"],
  f_chair:    ["living","bedroom"],
  f_blanket:  ["bedroom","living"],
  f_picture:  ["living","bedroom","kitchen"],
  f_lamp:     ["living","bedroom"],
  f_plant:    ["living","bedroom","kitchen"],
  f_clock:    ["living","bedroom","kitchen"],
  f_fishtank: ["living","kitchen"],
};

// Valid y-range for wall vs floor items
const PLACE_RULES = {
  wall:  { yMin:102, yMax:170, hint:"Drag onto the wall area" },
  floor: { yMin:172, yMax:212, hint:"Drag onto the floor area" },
};

function FurniturePlacer({ item, currentFurniture, onPlace, onCancel }) {
  const existing = currentFurniture[item.id];
  const allowedRooms = ITEM_ROOMS[item.id] || ["living"];
  const [activeRoom, setActiveRoom] = useState(
    existing?.room && allowedRooms.includes(existing.room) ? existing.room : allowedRooms[0]
  );

  const sz = ITEM_SIZE[item.id] || { w:40, h:36, type:"floor" };
  const rule = PLACE_RULES[sz.type];

  // Position in SVG coords (400×248)
  const [pos, setPos] = useState(() => {
    if(existing?.x && existing?.room === (existing?.room && allowedRooms.includes(existing.room) ? existing.room : allowedRooms[0])) {
      return { x: existing.x, y: existing.y };
    }
    return null;
  });
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef(null);

  const evToSVG = (e) => {
    const svg = svgRef.current;
    if(!svg) return null;
    const rect = svg.getBoundingClientRect();
    const client = e.touches ? e.touches[0] : e;
    const px = client.clientX - rect.left;
    const py = client.clientY - rect.top;
    return {
      x: Math.round((px / rect.width) * 400),
      y: Math.round((py / rect.height) * 248),
    };
  };

  const clamp = (raw) => {
    if(!raw) return raw;
    const hw = sz.w / 2;
    return {
      x: Math.max(hw + 6, Math.min(400 - hw - 6, raw.x)),
      y: Math.max(rule.yMin, Math.min(rule.yMax, raw.y)),
    };
  };

  const handleDown = (e) => {
    e.preventDefault();
    setDragging(true);
    const p = clamp(evToSVG(e));
    if(p) setPos(p);
  };
  const handleMove = (e) => {
    if(!dragging) return;
    e.preventDefault();
    const p = clamp(evToSVG(e));
    if(p) setPos(p);
  };
  const handleUp = () => setDragging(false);

  const switchRoom = (r) => {
    setActiveRoom(r);
    setPos(existing?.room === r && existing?.x ? { x:existing.x, y:existing.y } : null);
  };

  const rc = ROOM_COLORS[activeRoom] || "#FB923C";

  // Simple room backdrop per room
  const Backdrop = () => {
    if(activeRoom==="living") return (<>
      <rect width="400" height="100" fill="#B8E6F8"/>
      <circle cx="48" cy="28" r="18" fill="#FFDA18"/>
      <rect x="0" y="96" width="400" height="112" fill="#FFF5E4"/>
      {[110,126,142,158,174].map((y,i)=><line key={i} x1="0" y1={y} x2="400" y2={y} stroke="rgba(160,120,60,0.06)" strokeWidth="1"/>)}
      <rect x="0" y="204" width="400" height="44" fill="#B08020"/>
      {[0,1,2,3,4,5,6].map(i=><rect key={i} x={i*58} y="204" width="57.5" height="44" fill="none" stroke="rgba(100,70,18,0.12)" strokeWidth="1.2"/>)}
      {/* Window */}
      <rect x="20" y="108" width="68" height="62" rx="4" fill="#C8ECFF" stroke="#C4A038" strokeWidth="2"/>
      <line x1="54" y1="108" x2="54" y2="170" stroke="#C4A038" strokeWidth="1.8"/>
      <line x1="20" y1="139" x2="88" y2="139" stroke="#C4A038" strokeWidth="1.8"/>
      {/* Bookshelf */}
      <rect x="310" y="105" width="82" height="87" rx="5" fill="#7A5230" stroke="#563A18" strokeWidth="1.5"/>
      {[109,132,155].map((y,i)=><rect key={i} x="314" y={y} width="74" height="3" rx="1" fill="#9A7248"/>)}
      {/* Rug */}
      <ellipse cx="185" cy="220" rx="120" ry="13" fill="#A85E20" opacity="0.38"/>
    </>);
    if(activeRoom==="kitchen") return (<>
      <rect width="400" height="100" fill="#B8E6F8"/>
      <rect x="0" y="96" width="400" height="112" fill="#FFFDE8"/>
      <rect x="0" y="96" width="400" height="56" fill="#F5F0DC"/>
      {[0,1,2,3,4,5,6,7,8,9].map(i=>[0,1].map(j=>(
        <rect key={`t${i}${j}`} x={i*44} y={96+j*28} width="43" height="27" rx="1" fill="none" stroke="rgba(180,160,100,0.3)" strokeWidth="1"/>
      )))}
      <rect x="0" y="204" width="400" height="44" fill="#C0B870"/>
      {/* Counters */}
      <rect x="0" y="148" width="130" height="60" fill="#7A5830"/>
      <rect x="0" y="148" width="130" height="10" rx="2" fill="#D0C890"/>
      <rect x="270" y="148" width="130" height="60" fill="#7A5830"/>
      <rect x="270" y="148" width="130" height="10" rx="2" fill="#D0C890"/>
      <rect x="143" y="195" width="114" height="9" rx="4" fill="#9A7038"/>
    </>);
    if(activeRoom==="bedroom") return (<>
      <rect width="400" height="100" fill="#C0B8E8"/>
      <rect x="0" y="96" width="400" height="112" fill="#EEE8FF"/>
      {[110,126,142,158,174].map((y,i)=><line key={i} x1="0" y1={y} x2="400" y2={y} stroke="rgba(180,160,220,0.08)" strokeWidth="1"/>)}
      <rect x="0" y="204" width="400" height="44" fill="#8070B8"/>
      {[0,1,2,3,4,5,6].map(i=><rect key={i} x={i*58} y="204" width="57.5" height="44" fill="none" stroke="rgba(80,60,100,0.12)" strokeWidth="1.2"/>)}
      {/* Window with curtains */}
      <rect x="16" y="108" width="68" height="62" rx="4" fill="#C8ECFF" stroke="#9080C8" strokeWidth="2"/>
      <line x1="50" y1="108" x2="50" y2="170" stroke="#9080C8" strokeWidth="1.8"/>
      <path d="M12,108 Q6,130 10,172 L22,172 Q16,150 18,108Z" fill="#D8C0F8" opacity="0.9"/>
      <path d="M84,108 Q90,130 86,172 L74,172 Q80,150 78,108Z" fill="#D8C0F8" opacity="0.9"/>
      {/* Bed */}
      <rect x="112" y="185" width="180" height="26" rx="5" fill="#6A5090"/>
      <rect x="114" y="185" width="180" height="8" rx="4" fill="#7A6098"/>
      <rect x="116" y="182" width="176" height="16" rx="6" fill="#FFF0E8"/>
      <rect x="110" y="174" width="180" height="11" rx="5" fill="#5A3878"/>
      {/* Dresser */}
      <rect x="320" y="142" width="74" height="66" rx="4" fill="#3A2A58" stroke="#5A4878" strokeWidth="1.5"/>
      {[144,159,174,189].map((y,i)=><rect key={i} x={323} y={y} width={68} height={13} rx={2} fill="#4A3868"/>)}
      {/* Rug */}
      <ellipse cx="200" cy="220" rx="100" ry="12" fill="rgba(160,140,200,0.28)"/>
    </>);
    if(activeRoom==="bathroom") return (<>
      <rect width="400" height="100" fill="#E8F8FF"/>
      <rect x="0" y="96" width="400" height="112" fill="#F0FAFF"/>
      {[0,1,2,3,4,5,6,7,8,9].map(i=>[0,1,2,3].map(j=>(
        <rect key={`wt${i}${j}`} x={i*44} y={96+j*28} width="43" height="27" rx="1" fill="none" stroke="rgba(140,180,200,0.28)" strokeWidth="1"/>
      )))}
      <rect x="0" y="204" width="400" height="44" fill="#B8D8E8"/>
      {/* Bathtub */}
      <path d="M114,180 Q114,224 200,227 Q286,224 286,180 L114,180Z" fill="#E8EEF8" stroke="#C0C8D8" strokeWidth="2"/>
      <path d="M116,197 Q200,208 284,197 L284,220 Q200,226 116,220Z" fill="#44A0D8" opacity="0.55"/>
      {/* Sink */}
      <rect x="14" y="160" width="100" height="44" fill="#B8C8D8"/>
      <rect x="14" y="157" width="100" height="8" rx="2" fill="#D0DDE8"/>
      {/* Toilet */}
      <rect x="298" y="176" width="66" height="32" rx="12" fill="#E8F2F8" stroke="#B0C8D8" strokeWidth="1.5"/>
      <ellipse cx="331" cy="192" rx="29" ry="13" fill="#E8F4FC"/>
      <rect x="294" y="162" width="74" height="17" rx="6" fill="#E0EEF8" stroke="#B0C8D8" strokeWidth="1.5"/>
      {/* Bath mat */}
      <ellipse cx="200" cy="220" rx="68" ry="11" fill="rgba(255,200,220,0.45)"/>
    </>);
    return null;
  };

  return (
    <div
      style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.93)",zIndex:3000,
        display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
        padding:"10px",gap:0}}
      onMouseMove={handleMove} onMouseUp={handleUp}
      onTouchMove={handleMove} onTouchEnd={handleUp}>

      {/* Header */}
      <div style={{width:"100%",maxWidth:450,
        background:"linear-gradient(145deg,#1e1e32,#181828)",
        borderRadius:"18px 18px 0 0",
        border:"1.5px solid rgba(255,255,255,0.1)",borderBottom:"none",
        padding:"13px 16px 11px",
        display:"flex",alignItems:"center",gap:10}}>
        <span style={{fontSize:30,lineHeight:1}}>{item.emoji}</span>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontFamily:"'Fredoka One',cursive",fontSize:18,color:"white",lineHeight:1.1}}>
            Place {item.name}
          </div>
          <div style={{fontSize:10,color:pos?"#86EFAC":"rgba(255,255,255,0.38)",marginTop:2,transition:"color 0.2s"}}>
            {pos ? `📍 Placed · drag to reposition · hit Confirm` : `👆 ${rule.hint}`}
          </div>
        </div>
        <button onClick={onCancel}
          style={{background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.1)",
            borderRadius:9,padding:"6px 11px",color:"rgba(255,255,255,0.4)",
            fontWeight:800,fontSize:12,cursor:"pointer",flexShrink:0}}>✕</button>
      </div>

      {/* Room tabs — only if multiple rooms allowed */}
      {allowedRooms.length > 1 && (
        <div style={{width:"100%",maxWidth:450,display:"flex",
          background:"rgba(0,0,0,0.6)",
          borderLeft:"1.5px solid rgba(255,255,255,0.08)",
          borderRight:"1.5px solid rgba(255,255,255,0.08)"}}>
          {allowedRooms.map(r=>(
            <button key={r} onClick={()=>switchRoom(r)} style={{
              flex:1,padding:"8px 4px",border:"none",
              borderBottom:`2.5px solid ${activeRoom===r ? ROOM_COLORS[r] : "transparent"}`,
              background:"transparent",
              color:activeRoom===r ? ROOM_COLORS[r] : "rgba(255,255,255,0.28)",
              fontSize:10,fontWeight:800,cursor:"pointer",transition:"all 0.15s",letterSpacing:0.3,
            }}>{ROOM_LABELS[r]}</button>
          ))}
        </div>
      )}

      {/* The draggable room canvas */}
      <div style={{width:"100%",maxWidth:450,position:"relative",lineHeight:0,
        borderLeft:"1.5px solid rgba(255,255,255,0.08)",
        borderRight:"1.5px solid rgba(255,255,255,0.08)",
        cursor:dragging?"grabbing":"crosshair",userSelect:"none",touchAction:"none"}}
        onMouseDown={handleDown} onTouchStart={handleDown}>

        <svg ref={svgRef} width="100%" viewBox="0 0 400 248"
          preserveAspectRatio="xMidYMid meet" style={{display:"block"}}>

          <Backdrop/>

          {/* Valid drop zone highlight */}
          <rect x="6" y={rule.yMin} width="388" height={rule.yMax - rule.yMin}
            fill={rc} opacity={dragging ? 0.12 : 0.06}
            stroke={rc} strokeWidth="1.5" strokeDasharray="5 4" rx="4"
            style={{transition:"opacity 0.2s"}}/>
          {!pos && (
            <text x="200" y={rule.yMin + (rule.yMax-rule.yMin)/2 + 4}
              textAnchor="middle" fontSize="10" fill={rc} opacity="0.65"
              fontWeight="800" fontFamily="sans-serif">
              {rule.hint}
            </text>
          )}

          {/* Placed item */}
          {pos && (() => {
            const ix = pos.x - sz.w/2;
            const iy = pos.y - sz.h/2;
            return (
              <g transform={`translate(${ix},${iy})`}>
                {/* Drop shadow */}
                <ellipse cx={sz.w/2} cy={sz.h + 5} rx={sz.w*0.42} ry={5}
                  fill="rgba(0,0,0,0.32)" opacity={dragging?0.6:0.4}/>
                {/* Item box */}
                <rect width={sz.w} height={sz.h} rx="7"
                  fill={dragging ? `${rc}55` : `${rc}30`}
                  stroke={rc} strokeWidth={dragging ? 2.5 : 2}
                  style={{transition:dragging?"none":"fill 0.15s,stroke-width 0.15s"}}/>
                {/* Emoji */}
                <text x={sz.w/2} y={sz.h/2 + Math.min(sz.h*0.26, 11)}
                  textAnchor="middle" dominantBaseline="middle"
                  fontSize={Math.min(sz.h * 0.65, 26)} fontFamily="sans-serif"
                  style={{userSelect:"none",pointerEvents:"none"}}>
                  {item.emoji}
                </text>
                {/* Anchor pin when settled */}
                {!dragging && <>
                  <circle cx={sz.w/2} cy={-6} r="5" fill={rc}/>
                  <line x1={sz.w/2} y1={-1} x2={sz.w/2} y2={0}
                    stroke={rc} strokeWidth="2"/>
                </>}
              </g>
            );
          })()}

          {/* Tap-anywhere hint when nothing placed */}
          {!pos && !dragging && (
            <text x="200" y="136" textAnchor="middle" fontSize="11"
              fill="rgba(255,255,255,0.22)" fontFamily="sans-serif">
              tap anywhere to place
            </text>
          )}
        </svg>
      </div>

      {/* Confirm bar */}
      <div style={{width:"100%",maxWidth:450,
        background:"linear-gradient(145deg,#1e1e32,#181828)",
        borderRadius:"0 0 18px 18px",
        border:"1.5px solid rgba(255,255,255,0.1)",borderTop:"none",
        padding:"11px 14px 13px",display:"flex",gap:9}}>
        <button onClick={onCancel}
          style={{flex:1,background:"rgba(255,255,255,0.05)",
            border:"1px solid rgba(255,255,255,0.08)",borderRadius:12,
            padding:"11px",color:"rgba(255,255,255,0.35)",
            fontWeight:800,fontSize:12,cursor:"pointer"}}>
          Cancel
        </button>
        <button
          disabled={!pos}
          onClick={()=>{ if(pos) onPlace(item.id, {room:activeRoom, x:pos.x, y:pos.y, zone:`custom-${activeRoom}`}); }}
          style={{
            flex:2.5,
            background: pos ? `linear-gradient(135deg,${rc}DD,${rc}99)` : "rgba(255,255,255,0.06)",
            border:"none",borderRadius:12,padding:"11px",
            color: pos ? "white" : "rgba(255,255,255,0.18)",
            fontWeight:900,fontSize:13,
            cursor: pos ? "pointer" : "not-allowed",
            boxShadow: pos ? `0 4px 18px ${rc}50` : "none",
            transition:"all 0.2s",
          }}>
          {pos ? `✅ Confirm in ${ROOM_LABELS[activeRoom]}` : "Place item first"}
        </button>
      </div>
    </div>
  );
}


// ── Main App ──────────────────────────────────────────────────────
export default function App() {
  const [screen,setScreen]=useState("create");
  const [petName,setPetName]=useState("");
  const [petIdx,setPetIdx]=useState(0);
  const [coins,setCoins]=useState(100);
  const [stats,setStats]=useState({hunger:70,happiness:70,health:80,energy:80});
  const [activity,setActivity]=useState("idle");
  const [currentRoom,setCurrentRoom]=useState("living");
  const [inventory,setInventory]=useState({});
  const [shopTab,setShopTab]=useState("food");
  const [msg,setMsg]=useState("");
  const [age,setAge]=useState(0);
  const [floats,setFloats]=useState([]);
  const [level,setLevel]=useState(1);
  const [xp,setXP]=useState(0);
  const [showLevelUp,setShowLevelUp]=useState(null);
  const [activeGame,setActiveGame]=useState(null); // null|'treat'|'memory'|'rhythm'|'puzzle'|'picker'
  const [saveStatus,setSaveStatus]=useState("");
  const [furniture,setFurniture]=useState({});
  const [equipped,setEquipped]=useState({});
  const [placingItem,setPlacingItem]=useState(null); // item being placed after purchase

  const handlePlace=(id, placement)=>{
    setFurniture(f=>({...f,[id]:placement}));
    const item=SHOP_ITEMS.find(i=>i.id===id);
    addFloat(`${item.emoji} placed!`);
    showMsg(`${item.name} placed in ${ROOM_LABELS[placement.room]}! ${item.emoji}`);
    setPlacingItem(null);
    // Navigate to the room it was placed in
    setCurrentRoom(placement.room);
    if(screen==="shop") setScreen("game");
  };
  // Per-game difficulty (0=novice,1,2,3,4=master) — increments each time you collect rewards
  const [gameDiffs,setGameDiffs]=useState({treat:0,memory:0,rhythm:0,words:0,colors:0});

  const nameRef=useRef(),msgTimer=useRef(),actTimer=useRef(),saveTimer=useRef();
  const stage=getStage(level),mood=getMood(stats);
  const xpNeeded=xpForLevel(level),xpPct=Math.min(100,(xp/xpNeeded)*100);
  const overall=Math.round((stats.hunger+stats.happiness+stats.health+stats.energy)/4);
  const PreviewComp=PET_COMPONENTS[petIdx];

  const saveGame=useCallback(async()=>{
    if(!window.storage)return;
    try{
      await window.storage.set("aewondongmul-save",JSON.stringify({petName,petIdx,coins,stats,inventory,age,level,xp,furniture,equipped,gameDiffs,savedAt:Date.now()}));
      setSaveStatus("saved");clearTimeout(saveTimer.current);saveTimer.current=setTimeout(()=>setSaveStatus(""),2000);
    }catch{setSaveStatus("error");}
  },[petName,petIdx,coins,stats,inventory,age,level,xp,furniture,equipped,gameDiffs]);

  const loadGame=useCallback(async()=>{
    if(!window.storage)return false;
    try{
      const r=await window.storage.get("aewondongmul-save");
      if(!r)return false;
      const d=JSON.parse(r.value);
      setPetName(d.petName);setPetIdx(d.petIdx);setCoins(d.coins);setStats(d.stats);
      setActivity("idle");setInventory(d.inventory);setAge(d.age);setLevel(d.level);
      setXP(d.xp);if(d.furniture)setFurniture(d.furniture);if(d.equipped)setEquipped(d.equipped);
      if(d.gameDiffs)setGameDiffs(d.gameDiffs);
      setSaveStatus("loaded");clearTimeout(saveTimer.current);saveTimer.current=setTimeout(()=>setSaveStatus(""),2500);
      return true;
    }catch{return false;}
  },[]);

  useEffect(()=>{if(screen!=="game")return;const t=setInterval(saveGame,30000);return()=>clearInterval(t);},[screen,saveGame]);

  // Tick counter ref — age advances once per real 24 hours (28800 ticks × 3s = 86400s)
  const tickRef=useRef(0);
  const TICKS_PER_DAY=28800;

  useEffect(()=>{
    if(screen!=="game")return;
    const t=setInterval(()=>{
      setStats(s=>({
        hunger:clamp(s.hunger-(activity==="eating"?-4:1.3)),
        happiness:clamp(s.happiness-(activity==="playing"?-3:activity==="sleeping"?.2:.75)),
        health:clamp(s.health-(s.hunger<20?1.6:.22)+(activity==="bathing"?.6:0)),
        energy:clamp(s.energy-(activity==="sleeping"?-5:activity==="playing"?1.8:.55)),
      }));
      grantXP(2);
      tickRef.current+=1;
      if(tickRef.current>=TICKS_PER_DAY){tickRef.current=0;setAge(a=>a+1);}
    },3000);
    return()=>clearInterval(t);
  },[screen,activity]);

  // Real-time clock for day/night cycle display
  const [clock,setClock]=useState(()=>{const n=new Date();return{h:n.getHours(),m:n.getMinutes()};});
  useEffect(()=>{
    if(screen!=="game")return;
    const t=setInterval(()=>{const n=new Date();setClock({h:n.getHours(),m:n.getMinutes()});},60000);
    setClock(()=>{const n=new Date();return{h:n.getHours(),m:n.getMinutes()};});
    return()=>clearInterval(t);
  },[screen]);
  const clockStr=`${String(clock.h).padStart(2,"0")}:${String(clock.m).padStart(2,"0")}`;
  const isDaytime=clock.h>=6&&clock.h<20;
  const timeEmoji=clock.h>=6&&clock.h<12?"🌅":clock.h>=12&&clock.h<17?"☀️":clock.h>=17&&clock.h<20?"🌆":"🌙";

  const showMsg=m=>{setMsg(m);clearTimeout(msgTimer.current);msgTimer.current=setTimeout(()=>setMsg(""),2600);};
  const addFloat=t=>{const id=Date.now()+Math.random();setFloats(f=>[...f,{id,t}]);setTimeout(()=>setFloats(f=>f.filter(x=>x.id!==id)),1600);};
  const grantXP=amt=>{setXP(cx=>{setLevel(cl=>{const r=addXP(cx,cl,amt);if(r.level>cl)setShowLevelUp({level:r.level,stage:r.newStage,evolved:r.evolved});setXP(r.xp);return r.level;});return cx;});};

  const doAction=act=>{
    if(act==="playing"&&stats.energy<15){showMsg("Too tired to play! 😴");return;}
    if(act==="eating"&&stats.hunger>95){showMsg("Not hungry right now! 😌");return;}
    setActivity(act);clearTimeout(actTimer.current);actTimer.current=setTimeout(()=>setActivity("idle"),7000);
    grantXP({eating:8,playing:12,sleeping:6,bathing:10}[act]||5);
    ({
      eating:()=>{setStats(s=>({...s,hunger:clamp(s.hunger+30)}));addFloat("+30 🍖");showMsg(`${petName} runs to the bowl!`);},
      playing:()=>{setStats(s=>({...s,happiness:clamp(s.happiness+22),energy:clamp(s.energy-14)}));addFloat("+22 ⭐");showMsg(`${petName} is playing!`);},
      sleeping:()=>{setStats(s=>({...s,energy:clamp(s.energy+40),happiness:clamp(s.happiness+5)}));addFloat("+40 💤");showMsg(`${petName} hops into bed!`);},
      bathing:()=>{setStats(s=>({...s,happiness:clamp(s.happiness+18),health:clamp(s.health+14)}));addFloat("+14 ❤️");showMsg(`${petName} splashes in!`);},
    })[act]?.();
  };

  const buyItem=item=>{
    if(coins<item.price){showMsg("Not enough coins! 💸");return;}
    if(item.furniture&&furniture[item.id]){showMsg("Already in your home! 🏠");return;}
    if(item.outfit&&furniture[item.id]){showMsg("Already owned! Try it on! "+item.emoji);return;}
    setCoins(c=>c-item.price);
    if(item.furniture){
      setStats(s=>{const ns={...s};Object.entries(item.effect).forEach(([k,v])=>{ns[k]=clamp((ns[k]||0)+v);});return ns;});
      // Open placement UI
      setPlacingItem(item);
    } else if(item.outfit){
      setFurniture(f=>({...f,[item.id]:true}));
      setEquipped(e=>({...e,[item.slot]:item.id}));
      setStats(s=>{const ns={...s};Object.entries(item.effect).forEach(([k,v])=>{ns[k]=clamp((ns[k]||0)+v);});return ns;});
      addFloat(`${item.emoji} wearing!`);showMsg(`${petName} is now wearing ${item.name}! ${item.emoji}`);
    } else {
      setInventory(inv=>({...inv,[item.id]:(inv[item.id]||0)+1}));
      showMsg(`Bought ${item.name}! ${item.emoji}`);
    }
  };
  const toggleEquip=id=>{
    const item=SHOP_ITEMS.find(i=>i.id===id);
    if(!item)return;
    setEquipped(e=>{
      if(e[item.slot]===id){const ne={...e};delete ne[item.slot];showMsg(`Took off ${item.name}`);return ne;}
      showMsg(`${petName} is wearing ${item.name}! ${item.emoji}`);
      return {...e,[item.slot]:id};
    });
  };
  const useItem=id=>{
    if(!inventory[id]||inventory[id]<=0)return;
    const item=SHOP_ITEMS.find(i=>i.id===id);
    setStats(s=>{const ns={...s};Object.entries(item.effect).forEach(([k,v])=>{ns[k]=clamp((ns[k]||0)+v);});return ns;});
    setInventory(inv=>({...inv,[id]:inv[id]-1}));
    grantXP(5);addFloat(`${item.emoji}`);showMsg(`${petName} loved the ${item.name}!`);
  };

  const BG="radial-gradient(ellipse at 25% 12%, #1A3824, #0A1420 52%, #1A0C06 100%)";
  const css=`
    @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Fredoka+One&family=Gowun+Dodum&display=swap');
    @keyframes floatUp{0%{opacity:1;transform:translateX(-50%) translateY(0)}100%{opacity:0;transform:translateX(-50%) translateY(-65px)}}
    @keyframes fallDown{0%{top:-9%;opacity:1}100%{top:110%;opacity:0.15}}
    @keyframes msgPop{0%{opacity:0;transform:translateY(9px) scale(0.93)}12%{opacity:1;transform:translateY(0) scale(1)}88%{opacity:1}100%{opacity:0}}
    @keyframes fadeIn{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}
    @keyframes bounceIn{0%{transform:scale(0.15) rotate(-12deg)}55%{transform:scale(1.22) rotate(4deg)}78%{transform:scale(0.88)}100%{transform:scale(1)}}
    @keyframes idleBob{0%,100%{transform:rotate(-2.5deg) translateY(0)}50%{transform:rotate(2.5deg) translateY(-7px)}}
    @keyframes tailWag{0%,100%{transform-origin:60px 84px;transform:rotate(0deg)}25%{transform-origin:60px 84px;transform:rotate(18deg)}75%{transform-origin:60px 84px;transform:rotate(-18deg)}}
    @keyframes earTwitch{0%,90%,100%{transform:rotate(0deg)}95%{transform:rotate(-8deg)}}
    @keyframes noseSniff{0%,100%{transform:scaleX(1)}50%{transform:scaleX(1.3)}}
    @keyframes blinkEye{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(0.08)}}
    @keyframes speechBounce{0%{opacity:0;transform:scale(0.5) translateY(6px)}18%{opacity:1;transform:scale(1.1) translateY(0)}28%{transform:scale(1)}75%{opacity:1}100%{opacity:0;transform:translateY(-8px)}}
    @keyframes hopBounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
    @keyframes tongueWag{0%,100%{transform:scaleX(1) rotate(0deg)}50%{transform:scaleX(1.1) rotate(4deg)}}
    @keyframes moodPop{0%{transform:scale(0.65) translateX(8px);opacity:0}100%{transform:scale(1) translateX(0);opacity:1}}
    .btn{transition:all .16s cubic-bezier(0.34,1.56,0.64,1);cursor:pointer;border:none;}
    .btn:hover{transform:translateY(-3px) scale(1.07);filter:brightness(1.13);}
    .btn:active{transform:scale(0.93);}
    .actbtn{transition:all .2s cubic-bezier(0.34,1.56,0.64,1);cursor:pointer;border:none;}
    .actbtn:hover{transform:translateY(-5px) scale(1.11);}
    .actbtn:active{transform:scale(0.9);}
    .fi{animation:fadeIn 0.5s ease forwards;}
    .card{transition:transform .22s,box-shadow .22s,border-color .22s;}
    .card:hover{transform:translateY(-5px);box-shadow:0 22px 50px rgba(0,0,0,0.55)!important;border-color:rgba(255,255,255,0.2)!important;}
    input:focus{border-color:rgba(134,239,172,0.65)!important;box-shadow:0 0 0 3px rgba(134,239,172,0.14)!important;outline:none;}
    .moodanim{animation:moodPop 0.45s cubic-bezier(0.34,1.56,0.64,1) forwards;}
    ::-webkit-scrollbar{width:4px;}::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:99px;}
  `;

  // CREATE SCREEN
  if(screen==="create") return (
    <div style={{minHeight:"100vh",background:BG,display:"flex",alignItems:"center",justifyContent:"center",padding:20,fontFamily:"'Nunito',sans-serif"}}>
      <style>{css}</style>
      <div className="fi" style={{background:"rgba(255,255,255,0.042)",border:"1.5px solid rgba(255,255,255,0.1)",borderRadius:32,padding:"38px 30px",maxWidth:395,width:"100%",backdropFilter:"blur(28px)",boxShadow:"0 36px 90px rgba(0,0,0,0.72),inset 0 1px 0 rgba(255,255,255,0.07)"}}>
        <div style={{textAlign:"center",marginBottom:26}}>
          <div style={{fontSize:10,letterSpacing:5.5,color:"#86EFAC",textTransform:"uppercase",fontWeight:800,marginBottom:12}}>WELCOME TO</div>
          <div style={{fontFamily:"'Fredoka One',cursive",fontSize:40,background:"linear-gradient(135deg,#D8FC68,#78D038,#46A80E)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",lineHeight:1.1}}>aewondongmul</div>
          <div style={{color:"rgba(255,255,255,0.28)",fontSize:13,marginTop:9,fontFamily:"'Gowun Dodum',sans-serif"}}>애완동물 · Your cozy pet home 🏡</div>
        </div>
        <div style={{textAlign:"center",marginBottom:24,background:"rgba(255,255,255,0.032)",borderRadius:22,padding:"20px 0 12px",border:"1px solid rgba(255,255,255,0.055)"}}>
          <div style={{display:"inline-block",animation:"idleBob 2.4s ease-in-out infinite"}}>
            <PreviewComp activity="idle" size={112} stage={EVOLUTION_STAGES[0]}/>
          </div>
        </div>
        <div style={{marginBottom:18}}>
          <label style={{display:"block",color:"rgba(255,255,255,0.35)",fontSize:10,fontWeight:800,marginBottom:8,letterSpacing:3.5,textTransform:"uppercase"}}>Name Your Pal</label>
          <input ref={nameRef} value={petName} onChange={e=>setPetName(e.target.value)} placeholder="Mochi, Luna, Biscuit..." maxLength={16}
            style={{width:"100%",padding:"13px 17px",borderRadius:15,border:"1.5px solid rgba(255,255,255,0.1)",background:"rgba(255,255,255,0.052)",color:"white",fontSize:16,fontFamily:"'Nunito',sans-serif",fontWeight:700,boxSizing:"border-box",transition:"border-color .2s,box-shadow .2s"}}/>
        </div>
        <div style={{marginBottom:28}}>
          <label style={{display:"block",color:"rgba(255,255,255,0.35)",fontSize:10,fontWeight:800,marginBottom:10,letterSpacing:3.5,textTransform:"uppercase"}}>Choose Species</label>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:11}}>
            {PET_COMPONENTS.map((PC,i)=>(
              <div key={i} onClick={()=>setPetIdx(i)} style={{background:petIdx===i?"rgba(134,239,172,0.1)":"rgba(255,255,255,0.038)",border:`1.5px solid ${petIdx===i?"rgba(134,239,172,0.55)":"rgba(255,255,255,0.07)"}`,borderRadius:18,padding:"15px 6px 11px",textAlign:"center",cursor:"pointer",transition:"all .22s cubic-bezier(0.34,1.56,0.64,1)",transform:petIdx===i?"scale(1.08)":"scale(1)",boxShadow:petIdx===i?"0 8px 28px rgba(134,239,172,0.18)":"none"}}>
                <div style={{display:"inline-block",animation:petIdx===i?"idleBob 2s ease-in-out infinite":"none"}}>
                  <PC activity="idle" size={72} stage={EVOLUTION_STAGES[0]}/>
                </div>
                <div style={{fontSize:11,color:petIdx===i?"#86EFAC":"rgba(255,255,255,0.28)",fontWeight:800,marginTop:6}}>{PET_NAMES[i]}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{display:"flex",gap:10}}>
          <button className="btn" onClick={()=>{if(!petName.trim()){nameRef.current?.focus();return;}setScreen("game");}}
            style={{flex:1,padding:17,borderRadius:16,fontSize:18,fontWeight:900,background:"linear-gradient(135deg,#72C830,#4A9808)",color:"#fff",fontFamily:"'Fredoka One',cursive",boxShadow:"0 12px 36px rgba(90,190,30,0.48)"}}>
            Move In! 🏡
          </button>
          <button className="btn" onClick={async()=>{const ok=await loadGame();if(ok)setScreen("game");else showMsg("No save found!");}}
            style={{padding:"17px 20px",borderRadius:16,fontSize:14,fontWeight:900,background:"rgba(255,255,255,0.058)",color:"rgba(255,255,255,0.48)",border:"1.5px solid rgba(255,255,255,0.1)"}}>
            📂 Load
          </button>
        </div>
        {msg&&<div style={{marginTop:13,textAlign:"center",color:"#86EFAC",fontWeight:800,fontSize:13}}>{msg}</div>}
      </div>
    </div>
  );

  // SHOP SCREEN
  if(screen==="shop") {
    const filtered=SHOP_ITEMS.filter(i=>i.cat===shopTab);
    const TAB_META={food:{icon:"🍔",label:"Food"},toy:{icon:"🎮",label:"Toys"},care:{icon:"💊",label:"Care"},home:{icon:"🏠",label:"Home"},outfit:{icon:"👗",label:"Fits"}};
    return (
      <div style={{minHeight:"100vh",background:BG,fontFamily:"'Nunito',sans-serif",padding:"20px 14px 110px"}}>
        <style>{css}</style>
        <div style={{maxWidth:450,margin:"0 auto"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:22}}>
            <button className="btn" onClick={()=>setScreen("game")} style={{background:"rgba(255,255,255,0.058)",border:"1.5px solid rgba(255,255,255,0.1)",borderRadius:13,padding:"10px 17px",color:"rgba(255,255,255,0.58)",fontSize:13,fontWeight:800}}>← Back</button>
            <div style={{fontFamily:"'Fredoka One',cursive",color:"#86EFAC",fontSize:30}}>🛒 Shop</div>
            <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:5}}>
          <div style={{background:"rgba(255,200,0,0.07)",border:"1.5px solid rgba(255,200,0,0.22)",borderRadius:13,padding:"9px 15px",color:"#FFD700",fontWeight:900,fontSize:16}}>🪙 {coins}</div>
          <div style={{background:isDaytime?"rgba(255,200,80,0.1)":"rgba(80,100,200,0.1)",border:`1.5px solid ${isDaytime?"rgba(255,200,80,0.3)":"rgba(80,100,200,0.3)"}`,borderRadius:10,padding:"5px 12px",color:isDaytime?"#FDE68A":"#A5B4FC",fontWeight:800,fontSize:13,letterSpacing:1}}>{timeEmoji} {clockStr}</div>
        </div>
          </div>
          {msg&&<div style={{textAlign:"center",background:"rgba(134,239,172,0.09)",border:"1.5px solid rgba(134,239,172,0.28)",borderRadius:13,padding:"10px 18px",color:"#86EFAC",fontWeight:800,marginBottom:18,fontSize:13,animation:"msgPop 2.6s ease forwards"}}>{msg}</div>}
          <div style={{display:"flex",gap:9,marginBottom:18}}>
            {["food","toy","care","home","outfit"].map(tab=>(
              <button key={tab} className="btn" onClick={()=>setShopTab(tab)} style={{flex:1,padding:"12px 4px",borderRadius:14,border:`1.5px solid ${shopTab===tab?"rgba(134,239,172,0.48)":"rgba(255,255,255,0.07)"}`,background:shopTab===tab?"rgba(134,239,172,0.09)":"rgba(255,255,255,0.038)",color:shopTab===tab?"#86EFAC":"rgba(255,255,255,0.32)",fontWeight:800,fontSize:12}}>
                <div style={{fontSize:19,marginBottom:2}}>{TAB_META[tab].icon}</div>{TAB_META[tab].label}
              </button>
            ))}
          </div>
          {shopTab==="home"&&(
            <div style={{background:"rgba(255,255,255,0.038)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:14,padding:"12px 15px",marginBottom:16}}>
              <div style={{fontSize:10,color:"rgba(255,255,255,0.28)",fontWeight:800,textTransform:"uppercase",letterSpacing:1.8,marginBottom:10}}>🏠 Your Home Decor</div>
              {Object.entries(furniture).filter(([id,v])=>v&&SHOP_ITEMS.find(i=>i.id===id)?.furniture).length===0
                ? <span style={{color:"rgba(255,255,255,0.18)",fontSize:12}}>Nothing yet — start decorating!</span>
                : <div style={{display:"flex",flexDirection:"column",gap:7}}>
                  {Object.entries(furniture).filter(([id,v])=>v&&SHOP_ITEMS.find(i=>i.id===id)?.furniture).map(([id,placement])=>{
                    const it=SHOP_ITEMS.find(i=>i.id===id);
                    if(!it) return null;
                    const roomLabel = placement?.room ? ROOM_LABELS[placement.room] : "Unplaced";
                    const zoneName = placement?.zone && placement.zone!=="unplaced"
                      ? (FURNITURE_ZONES[id]||[]).find(z=>z.zone===placement.zone)?.label || ""
                      : "";
                    return (
                      <div key={id} style={{display:"flex",alignItems:"center",gap:10,background:"rgba(255,255,255,0.03)",borderRadius:10,padding:"8px 10px"}}>
                        <span style={{fontSize:24,filter:"drop-shadow(0 2px 6px rgba(0,0,0,0.5))"}}>{it.emoji}</span>
                        <div style={{flex:1}}>
                          <div style={{fontSize:12,color:"white",fontWeight:800}}>{it.name}</div>
                          <div style={{fontSize:10,color:placement?.zone==="unplaced"?"#FCA5A5":"rgba(255,255,255,0.38)"}}>
                            {placement?.zone==="unplaced" ? "⚠️ Not placed yet" : `${roomLabel}${zoneName?` · ${zoneName}`:""}`}
                          </div>
                        </div>
                        <button onClick={()=>setPlacingItem(it)} style={{background:"rgba(251,146,60,0.15)",color:"#FB923C",border:"1px solid rgba(251,146,60,0.3)",borderRadius:8,padding:"5px 10px",fontSize:10,fontWeight:800,cursor:"pointer"}}>
                          📍 Move
                        </button>
                      </div>
                    );
                  })}
                </div>
              }
            </div>
          )}
          {shopTab==="outfit"&&(
            <div style={{background:"rgba(255,255,255,0.038)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:14,padding:"12px 15px",marginBottom:16}}>
              <div style={{fontSize:10,color:"rgba(255,255,255,0.28)",fontWeight:800,textTransform:"uppercase",letterSpacing:1.8,marginBottom:8}}>👔 Currently Wearing</div>
              <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
                {Object.keys(equipped).length===0
                  ?<span style={{color:"rgba(255,255,255,0.18)",fontSize:12}}>Nothing equipped — go shopping!</span>
                  :Object.entries(equipped).map(([slot,id])=>{const it=SHOP_ITEMS.find(i=>i.id===id);return it?<span key={id} style={{fontSize:22,filter:"drop-shadow(0 2px 6px rgba(0,0,0,0.5))",cursor:"pointer"}} title={`${it.name} (tap to remove)`} onClick={()=>toggleEquip(id)}>{it.emoji}</span>:null;})
                }
              </div>
            </div>
          )}
          {shopTab!=="home"&&shopTab!=="outfit"&&(
            <div style={{background:"rgba(255,255,255,0.038)",borderRadius:13,padding:"10px 14px",border:"1px solid rgba(255,255,255,0.06)",marginBottom:16,display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
              <span style={{color:"rgba(255,255,255,0.22)",fontSize:11,fontWeight:800,textTransform:"uppercase",letterSpacing:1}}>🎒</span>
              {Object.entries(inventory).filter(([,q])=>q>0).length===0
                ?<span style={{color:"rgba(255,255,255,0.15)",fontSize:12}}>Bag is empty</span>
                :Object.entries(inventory).filter(([,q])=>q>0).map(([id,qty])=>{const it=SHOP_ITEMS.find(i=>i.id===id);return<span key={id} style={{fontSize:12,color:"rgba(255,255,255,0.5)",background:"rgba(255,255,255,0.07)",borderRadius:8,padding:"3px 9px"}}>{it.emoji} x{qty}</span>;})
              }
            </div>
          )}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
            {filtered.map(item=>(
              <div key={item.id} className="card" style={{background:"rgba(255,255,255,0.045)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:20,padding:15,boxShadow:"0 6px 24px rgba(0,0,0,0.35)",position:"relative",overflow:"hidden"}}>
                {(item.furniture||item.outfit)&&furniture[item.id]&&(
                  <div style={{position:"absolute",top:10,right:10,background:item.outfit&&equipped[item.slot]===item.id?"rgba(255,160,200,0.2)":"rgba(134,239,172,0.15)",border:`1px solid ${item.outfit&&equipped[item.slot]===item.id?"rgba(255,160,200,0.5)":"rgba(134,239,172,0.35)"}`,borderRadius:7,padding:"2px 8px",fontSize:9,color:item.outfit&&equipped[item.slot]===item.id?"#FFB0CC":"#86EFAC",fontWeight:800}}>{item.outfit&&equipped[item.slot]===item.id?"💗 ON":"✓ OWNED"}</div>
                )}
                <div style={{fontSize:40,textAlign:"center",marginBottom:8,filter:"drop-shadow(0 4px 8px rgba(0,0,0,0.4))"}}>{item.emoji}</div>
                <div style={{fontWeight:900,color:"white",fontSize:14,textAlign:"center",marginBottom:3,fontFamily:"'Fredoka One',cursive"}}>{item.name}</div>
                <div style={{color:"rgba(255,255,255,0.28)",fontSize:11,textAlign:"center",marginBottom:4}}>{item.desc}</div>
                {item.outfit&&<div style={{textAlign:"center",marginBottom:8}}><span style={{fontSize:9,background:"rgba(255,160,200,0.1)",color:"#FFA0C8",borderRadius:6,padding:"2px 8px",fontWeight:700,border:"1px solid rgba(255,160,200,0.2)",textTransform:"uppercase",letterSpacing:1}}>{item.slot}</span></div>}
                <div style={{display:"flex",gap:4,marginBottom:11,flexWrap:"wrap",justifyContent:"center"}}>
                  {Object.entries(item.effect).map(([k,v])=>(
                    <span key={k} style={{fontSize:10,background:"rgba(80,220,120,0.1)",color:"#70EEA0",borderRadius:6,padding:"3px 8px",fontWeight:700,border:"1px solid rgba(80,220,120,0.2)"}}>+{v} {k}</span>
                  ))}
                </div>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                  <span style={{color:"#FFD700",fontWeight:900,fontSize:15}}>🪙{item.price}</span>
                  {item.outfit
                    ? furniture[item.id]
                      ? <button className="btn" onClick={()=>toggleEquip(item.id)}
                          style={{background:equipped[item.slot]===item.id?"linear-gradient(135deg,#F472B6,#EC4899)":"rgba(244,114,182,0.15)",color:equipped[item.slot]===item.id?"white":"#F9A8D4",border:`1px solid ${equipped[item.slot]===item.id?"#F472B6":"rgba(244,114,182,0.3)"}`,borderRadius:10,padding:"8px 14px",fontSize:12,fontWeight:900}}>
                          {equipped[item.slot]===item.id?"Take off":"Wear"}
                        </button>
                      : <button className="btn" onClick={()=>buyItem(item)} disabled={coins<item.price}
                          style={{background:coins>=item.price?"linear-gradient(135deg,#F472B6,#EC4899)":"rgba(255,255,255,0.07)",color:coins>=item.price?"white":"rgba(255,255,255,0.22)",border:"none",borderRadius:10,padding:"8px 16px",fontSize:12,fontWeight:900,cursor:coins>=item.price?"pointer":"not-allowed"}}>
                          Buy
                        </button>
                    : item.furniture && furniture[item.id]
                      ? <button className="btn" onClick={()=>setPlacingItem(item)}
                          style={{background:"rgba(251,146,60,0.15)",color:"#FB923C",border:"1px solid rgba(251,146,60,0.35)",borderRadius:10,padding:"8px 14px",fontSize:11,fontWeight:900,cursor:"pointer"}}>
                          📍 Move
                        </button>
                      : <button className="btn" onClick={()=>buyItem(item)} disabled={coins<item.price}
                          style={{background:coins>=item.price?"linear-gradient(135deg,#68C828,#48A010)":"rgba(255,255,255,0.07)",color:coins>=item.price?"white":"rgba(255,255,255,0.22)",border:"none",borderRadius:10,padding:"8px 16px",fontSize:12,fontWeight:900,cursor:coins>=item.price?"pointer":"not-allowed"}}>
                          Buy
                        </button>
                  }
                </div>
                {!item.furniture&&!item.outfit&&inventory[item.id]>0&&(
                  <button className="btn" onClick={()=>useItem(item.id)} style={{width:"100%",background:"rgba(100,220,160,0.1)",color:"#70EEA0",border:"1px solid rgba(100,220,160,0.22)",borderRadius:10,padding:"8px",fontSize:11,fontWeight:900,marginTop:8}}>
                    Use x{inventory[item.id]}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // GAME SCREEN
  return (
    <div style={{minHeight:"100vh",background:BG,fontFamily:"'Nunito',sans-serif",display:"flex",flexDirection:"column",alignItems:"center",padding:"14px 12px 32px"}}>
      <style>{css}</style>

      {showLevelUp&&<LevelUpOverlay level={showLevelUp.level} stage={showLevelUp.stage} evolved={showLevelUp.evolved} onDone={()=>setShowLevelUp(null)}/>}
      {placingItem&&<FurniturePlacer item={placingItem} currentFurniture={furniture} onPlace={handlePlace} onCancel={()=>{setPlacingItem(null);showMsg(`${placingItem.name} bought! Place it from the Home tab anytime.`);setFurniture(f=>({...f,[placingItem.id]:{zone:"unplaced",room:"living",x:0,y:0}}));}}/>}
      {activeGame==="picker"&&<GamePicker onClose={()=>setActiveGame(null)} onSelect={g=>setActiveGame(g)} gameDiffs={gameDiffs}/>}
      {activeGame==="treat"&&<MiniGame petName={petName} difficulty={gameDiffs.treat} onClose={()=>setActiveGame(null)} onEarn={(coins,items)=>{setCoins(c=>c+coins);if(items)items.forEach(id=>setInventory(inv=>({...inv,[id]:(inv[id]||0)+1})));grantXP(coins*2);setGameDiffs(d=>({...d,treat:Math.min(4,d.treat+1)}));}}/>}
      {activeGame==="memory"&&<MemoryGame petName={petName} difficulty={gameDiffs.memory} onClose={()=>setActiveGame(null)} onEarn={(coins,items)=>{setCoins(c=>c+coins);if(items)items.forEach(id=>setInventory(inv=>({...inv,[id]:(inv[id]||0)+1})));grantXP(coins*2);setGameDiffs(d=>({...d,memory:Math.min(4,d.memory+1)}));}}/>}
      {activeGame==="rhythm"&&<RhythmGame petName={petName} difficulty={gameDiffs.rhythm} onClose={()=>setActiveGame(null)} onEarn={(coins,items)=>{setCoins(c=>c+coins);if(items)items.forEach(id=>setInventory(inv=>({...inv,[id]:(inv[id]||0)+1})));grantXP(coins*2);setGameDiffs(d=>({...d,rhythm:Math.min(4,d.rhythm+1)}));}}/>}
      {activeGame==="words"&&<WordScrambleGame difficulty={gameDiffs.words} onClose={()=>setActiveGame(null)} onEarn={(coins,items)=>{setCoins(c=>c+coins);if(items)items.forEach(id=>setInventory(inv=>({...inv,[id]:(inv[id]||0)+1})));grantXP(coins*2);setGameDiffs(d=>({...d,words:Math.min(4,d.words+1)}));}}/>}
      {activeGame==="colors"&&<ColorBurstGame difficulty={gameDiffs.colors} onClose={()=>setActiveGame(null)} onEarn={(coins,items)=>{setCoins(c=>c+coins);if(items)items.forEach(id=>{const it=SHOP_ITEMS.find(s=>s.id===id);if(it?.furniture){const zones=FURNITURE_ZONES[id];if(zones&&zones.length>0){setPlacingItem(it);}else setFurniture(f=>({...f,[id]:{zone:"unplaced",room:"living",x:0,y:0}}));}else setInventory(inv=>({...inv,[id]:(inv[id]||0)+1}));});grantXP(coins*2);setGameDiffs(d=>({...d,colors:Math.min(4,d.colors+1)}));}}/>}

      {floats.map(f=>(
        <div key={f.id} style={{position:"fixed",top:"20%",left:"50%",pointerEvents:"none",fontSize:16,fontWeight:900,color:"#D4F880",animation:"floatUp 1.6s ease forwards",zIndex:999,whiteSpace:"nowrap"}}>{f.t}</div>
      ))}

      {/* Header */}
      <div style={{width:"100%",maxWidth:450,display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
        <div>
          <div style={{fontFamily:"'Fredoka One',cursive",fontSize:21,color:"#D4F880",lineHeight:1}}>{petName}'s Home 🏠</div>
          <div style={{fontSize:10,color:"rgba(255,255,255,0.28)",fontWeight:700,marginTop:2}}>Age {age}d · {PET_NAMES[petIdx]} · {overall>70?"✨ Thriving":overall>40?"🙂 Good":"😟 Needs care"}</div>
        </div>
        <div style={{display:"flex",gap:7,alignItems:"center"}}>
          <div style={{background:"rgba(255,200,0,0.08)",border:"1.5px solid rgba(255,200,0,0.22)",borderRadius:11,padding:"7px 12px",color:"#FFD700",fontWeight:900,fontSize:14}}>🪙{coins}</div>
          <button className="btn" onClick={()=>setActiveGame("picker")} style={{background:"linear-gradient(135deg,#3878F0,#1850C0)",color:"white",borderRadius:11,padding:"9px 13px",fontSize:12,fontWeight:900,boxShadow:"0 4px 18px rgba(56,120,240,0.4)"}}>🎮</button>
          <button className="btn" onClick={()=>setScreen("shop")} style={{background:"linear-gradient(135deg,#68C828,#48A010)",color:"white",borderRadius:11,padding:"9px 13px",fontSize:12,fontWeight:900,boxShadow:"0 4px 18px rgba(104,200,40,0.4)"}}>🛒</button>
        </div>
      </div>

      {/* Level + Mood */}
      <div style={{width:"100%",maxWidth:450,display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
        <div style={{flex:1,background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:15,padding:"10px 14px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
            <div style={{display:"flex",alignItems:"center",gap:8}}>
              <div style={{background:`linear-gradient(135deg,${stage.color}30,${stage.color}18)`,border:`1.5px solid ${stage.color}55`,borderRadius:10,padding:"3px 11px",color:stage.color,fontWeight:900,fontSize:12}}>{stage.badge} Lv.{level}</div>
              <span style={{color:"rgba(255,255,255,0.3)",fontSize:11,fontWeight:700}}>{stage.name}</span>
            </div>
            <span style={{color:"rgba(255,255,255,0.25)",fontSize:10}}>{xp}/{xpNeeded} XP</span>
          </div>
          <div style={{height:7,background:"rgba(0,0,0,0.4)",borderRadius:99,overflow:"hidden",border:"1px solid rgba(255,255,255,0.05)"}}>
            <div style={{height:"100%",width:`${xpPct}%`,background:`linear-gradient(90deg,${stage.color}70,${stage.color})`,borderRadius:99,transition:"width 0.9s ease",boxShadow:`0 0 8px ${stage.color}60`}}/>
          </div>
          {level<20&&<div style={{fontSize:9,color:"rgba(255,255,255,0.18)",marginTop:4}}>Next: {level<5?"Teen at Lv.5":level<10?"Adult at Lv.10":"Elder at Lv.20"}</div>}
        </div>
        <div className="moodanim" key={mood.key}><MoodBubble mood={mood}/></div>
      </div>

      {/* House */}
      <div style={{width:"100%",maxWidth:450,borderRadius:22,overflow:"hidden",boxShadow:"0 28px 72px rgba(0,0,0,0.7),0 0 0 1.5px rgba(255,255,255,0.06)"}}>
        <div style={{background:"linear-gradient(135deg,#C02010,#8A1000)",padding:"7px 18px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{fontSize:12,color:"rgba(255,255,255,0.6)",fontWeight:800,fontFamily:"'Fredoka One',cursive"}}>🏠 {petName}'s House</div>
          <div style={{fontSize:11,color:"rgba(255,255,255,0.35)",fontWeight:700}}>{{"living":"🛋️ Living Room","kitchen":"🍳 Kitchen","bedroom":"🛏️ Bedroom","bathroom":"🛁 Bathroom"}[currentRoom]}</div>
        </div>
        <Room petIdx={petIdx} activity={activity} hunger={stats.hunger} stage={stage} furniture={furniture} equipped={equipped} currentRoom={currentRoom} onRoomChange={setCurrentRoom}/>
      </div>

      {msg&&<div style={{marginTop:10,background:"rgba(134,239,172,0.08)",border:"1.5px solid rgba(134,239,172,0.25)",borderRadius:12,padding:"9px 22px",color:"#86EFAC",fontWeight:800,fontSize:13,animation:"msgPop 2.6s ease forwards",maxWidth:450,textAlign:"center",width:"100%"}}>{msg}</div>}

      {/* Stats */}
      <div style={{width:"100%",maxWidth:450,background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:18,padding:"15px 18px",marginTop:11,backdropFilter:"blur(12px)"}}>
        <StatBar label="Hunger"    value={stats.hunger}    color="#FB923C" icon="🍖"/>
        <StatBar label="Happiness" value={stats.happiness} color="#A3E635" icon="⭐"/>
        <StatBar label="Health"    value={stats.health}    color="#34D399" icon="❤️"/>
        <StatBar label="Energy"    value={stats.energy}    color="#60A5FA" icon="⚡"/>
      </div>

      {/* Actions */}
      <div style={{width:"100%",maxWidth:450,display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:9,marginTop:11}}>
        {[
          {act:"eating", label:"Feed",  emoji:"🍖",color:"#FB923C",glow:"rgba(251,146,60,0.4)"},
          {act:"playing",label:"Play",  emoji:"⚽",color:"#C084FC",glow:"rgba(192,132,252,0.4)"},
          {act:"sleeping",label:"Sleep",emoji:"💤",color:"#60A5FA",glow:"rgba(96,165,250,0.4)"},
          {act:"bathing", label:"Bath", emoji:"🛁",color:"#2DD4BF",glow:"rgba(45,212,191,0.4)"},
        ].map(({act,label,emoji,color,glow})=>(
          <button key={act} className="actbtn" onClick={()=>doAction(act)}
            style={{background:activity===act?`linear-gradient(155deg,${color}22,${color}11)`:"rgba(255,255,255,0.04)",border:`1.5px solid ${activity===act?color+"80":"rgba(255,255,255,0.08)"}`,borderRadius:17,padding:"14px 4px 12px",textAlign:"center",color:activity===act?color:"rgba(255,255,255,0.35)",fontWeight:900,fontSize:12,fontFamily:"'Nunito',sans-serif",boxShadow:activity===act?`0 8px 24px ${glow},inset 0 1px 0 ${color}20`:"none"}}>
            <div style={{fontSize:26,marginBottom:4,filter:activity===act?`drop-shadow(0 2px 6px ${glow})`:"none"}}>{emoji}</div>{label}
          </button>
        ))}
      </div>

      {/* Save */}
      <div style={{width:"100%",maxWidth:450,display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:10,gap:10}}>
        <button className="btn" onClick={saveGame} style={{flex:1,background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:12,padding:"11px",color:"rgba(255,255,255,0.38)",fontWeight:800,fontSize:13}}>💾 Save Game</button>
        {saveStatus==="saved"&&<span style={{color:"#86EFAC",fontWeight:800,fontSize:12,whiteSpace:"nowrap"}}>✓ Saved!</span>}
        {saveStatus==="loaded"&&<span style={{color:"#93C5FD",fontWeight:800,fontSize:12,whiteSpace:"nowrap"}}>✓ Loaded!</span>}
        {saveStatus==="error"&&<span style={{color:"#FCA5A5",fontWeight:800,fontSize:12,whiteSpace:"nowrap"}}>⚠ Error</span>}
      </div>

      {/* Quick Use */}
      {Object.entries(inventory).some(([,q])=>q>0)&&(
        <div style={{width:"100%",maxWidth:450,background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:14,padding:"11px 14px",marginTop:10}}>
          <div style={{fontSize:10,color:"rgba(255,255,255,0.25)",fontWeight:800,marginBottom:8,textTransform:"uppercase",letterSpacing:1.5}}>🎒 Quick Use</div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {Object.entries(inventory).filter(([,q])=>q>0).map(([id,qty])=>{
              const item=SHOP_ITEMS.find(i=>i.id===id);
              return(
                <button key={id} className="btn" onClick={()=>useItem(id)} style={{background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:11,padding:"8px 13px",color:"rgba(255,255,255,0.6)",fontWeight:800,fontSize:12,display:"flex",alignItems:"center",gap:6}}>
                  <span style={{fontSize:20}}>{item.emoji}</span>
                  <span style={{color:"rgba(255,255,255,0.28)",fontSize:10}}>x{qty}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
