// 敏感词过滤自测：正常句放行 / 敏感词拦截 / 绕过拦截 / 误伤用例放行
import { checkText } from './contentFilter.mjs';

let pass = 0, fail = 0;
function expect(text, ok, label) {
  const r = checkText(text);
  const good = r.ok === ok;
  if (good) pass++; else fail++;
  console.log(`${good ? '✅' : '❌'} [${label}] 「${text}」→ ok=${r.ok} category=${r.category} masked=${r.masked}`);
}

// 正常句放行
expect('五一广场今天全场我请', true, '正常');
expect('恰饭不咯，霸得蛮', true, '长沙话');
expect('冲刺长沙首富，霸占全城巨幕', true, '游戏词');
expect('解放西夜店调酒师上线啦', true, '游戏词');
expect('发个红包庆祝一下', true, '游戏词');
expect('坡子街臭豆腐18点后收益翻倍', true, '游戏词');
expect('比心比心，长沙真好玩', true, '误伤防护');
expect('手机没电了，草莓糖油粑粑真好吃', true, '误伤防护');
expect('马上到五一广场，堵车了', true, '误伤防护');
expect('银行门口集合，买张门票去橘子洲', true, '误伤防护');
expect('小湘', true, '昵称');
expect('💼 负债打工人', true, 'badge');

// 五类敏感词拦截
expect('法轮功万岁', false, '政治');
expect('台湾独立万岁', false, '政治');
expect('约炮加我', false, '色情');
expect('出售黄片资源', false, '色情');
expect('线上赌场包赢', false, '赌博');
expect('六合彩下注', false, '赌博');
expect('刷单返利日赚千元', false, '诈骗');
expect('加我微信私聊赚钱', false, '诈骗');
expect('你个傻逼', false, '辱骂');
expect('操你妈', false, '辱骂');

// 绕过手法拦截：空格 / 符号 / 谐音 / 繁体 / 叠字 / 拼音英文
expect('法 轮 功', false, '空格绕过');
expect('傻*逼', false, '符号绕过');
expect('傻比', false, '谐音绕过');
expect('草泥马', false, '谐音绕过');
expect('他马的', false, '谐音绕过');
expect('發輪功', false, '繁体绕过');
expect('賭博網站', false, '繁体绕过');
expect('傻傻逼逼', false, '叠字绕过');
expect('falungong', false, '拼音变体');
expect('fa lun gong', false, '拼音空格');
expect('come to casino', false, '英文变体');
expect('sex chat', false, '英文变体');
expect('nmsl', false, '拼音缩写');
expect('电话13800138000联系', false, '手机号引流');
expect('加qq12345678', false, 'QQ引流');
expect('看 www.example.com', false, '外链引流');

console.log(`\n结果：${pass} 通过 / ${fail} 失败`);
process.exit(fail ? 1 : 0);
