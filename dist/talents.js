// Original fan-game talents: passive character differentiation inspired by Richman.
// Values were retuned on 2026-12-05 with tools/balance-sim.mjs so that every
// character lands near a fair win rate in 4-player AI games.
export const TALENT_VALUES={naichong:75,naigouWin:190,naigouLoss:50,naidanCash:10,naidanEvery:7,naichaEvery:3,naichaCash:200,naishuRent:.5};
const V=TALENT_VALUES;
export const TALENTS={
 naiwa:{name:'稳稳经营',icon:'⌂',text:'常规加盖花费减少 15%；正向经过起点额外获得 80 奶币。'},
 naichong:{name:'细水长流',icon:'▱',text:`每次出发领取 ${V.naichong} 奶币；到店购卡只需原价的 80% 点券。`},
 naishu:{name:'精打细算',icon:'⚑',text:`支付租金减少 ${Math.round((1-V.naishuRent)*100)}%；购地卡收购价再打九折，业主按实际成交价收款。`},
 naigou:{name:'傻狗有傻福',icon:'♧',text:`每次出发有一半机会捡到 ${V.naigouWin} 奶币，否则摔丢最多 ${V.naigouLoss} 奶币；步数不受影响。`},
 naidan:{name:'躺着也能赢',icon:'★',text:`每次出发自动获得 ${V.naidanCash} 奶币；每 ${V.naidanEvery} 次出发，为自己最低级的一块地产免费加盖一层。无需操作，最高五级。`,strong:true},
 naicha:{name:'暖心补给',icon:'♡',text:`罚款等非租金费用减少 50%；每 ${V.naichaEvery} 次出发补充 ${V.naichaCash} 奶币、20 点券和一张野生狗奶。满包按原规则补偿。`}
};
export const hasTalent=(g,p,id=p.character)=>g.s.talents===true&&p.character===id;
export function departureTalent(g){const p=g.player;if(!g.s.talents||p.talentReady)return false;p.talentReady=true;p.departures=(p.departures||0)+1;const id=p.character;
 if(id==='naichong')g.income(p,V.naichong,'【细水长流】');
 if(id==='naigou'){if(g.int(2)===0)g.income(p,V.naigouWin,'【傻狗有傻福】捡到钱包');else{const loss=Math.min(V.naigouLoss,p.money);p.money-=loss;if(p.stats)p.stats.skillIncome-=loss;g.log(`奶狗【傻狗有傻福】摔丢 ${loss} 奶币，拍拍肚子继续走。`);}}
 if(id==='naidan'){if(V.naidanCash)g.income(p,V.naidanCash,'【躺着也能赢】');const own=p.departures%V.naidanEvery===0&&g.owned(p).filter(o=>o.level<g.buildingLimit(o)).sort((a,b)=>a.level-b.level||a.tile.id-b.tile.id)[0];if(own){const o=g.s.ownership[own.tile.id];if(o.level===0)o.buildingType='residence';o.level++;g.afterBuild?.(own.tile.id);g.log(`奶蛋【躺着也能赢】「${own.tile.name}」免费加盖至 ${o.level} 级。`);}}
 if(id==='naicha'&&p.departures%V.naichaEvery===0){const before=p.tickets;if(V.naichaCash)g.income(p,V.naichaCash,'【暖心补给】');g.coupons(p,20);g.log(`奶茶【暖心补给】获得 ${p.tickets-before} 点券${p.tickets-before<20?'（已达上限）':''}。`);g.giveCard(p,'recover');}return true;
}
