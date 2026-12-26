import type { EntityVariant, Lang } from './types';

export interface EntityMeta {
  name: string;
  desc: string;
}

export interface TranslationPack {
  docTitle: string;
  titleLine1: string;
  titleLine2: string;
  titleEyebrow: string;
  titleSub: string;
  modeStandard: string;
  modeDaily: string;
  modeMood: string;
  btnEnter: string;
  btnHowTo: string;
  btnCodex: string;
  btnCloseDoor: string;
  btnClosedState: string;
  btnOpeningWait: string;
  btnMovingState: string;
  btnReplay: string;
  btnHome: string;
  btnShare: string;
  btnCopySeed: string;
  copied: string;
  closeKeyHint: string;
  rescuedLabel: string;
  floorUnit: string;
  seedLabel: string;
  soundOn: string;
  soundOff: string;
  reduceScareLabel: string;
  reduceScareDesc: string;
  warningSub: string;
  howToTitle: string;
  howToTabs: { human: string; mimic: string; monster: string; chase: string };
  howToRules: {
    humanTitle: string;
    humanBody: string;
    mimicTitle: string;
    mimicBody: string;
    monsterTitle: string;
    monsterBody: string;
    chaseTitle: string;
    chaseBody: string;
    extraTip: string;
  };
  gotIt: string;
  codexTitle: string;
  codexProgress: string;
  codexTabHuman: string;
  codexTabMimic: string;
  codexTabMonster: string;
  codexLocked: string;
  moodTitle: string;
  moodScoreLabel: string;
  moodBadge: string;
  moodRules: Record<string, { title: string; rule: string; verdictPass: string; verdictChaos: string }>;
  toastSaved: string;
  toastBlocked: string;
  toastMoodBonus: string;
  toastMoodReject: string;
  toastDoorLocked: string;
  endingPerfectTitle: string;
  endingPerfectSub: string;
  endingEscapedTitle: string;
  endingEscapedSub: string;
  endingBreachedTitle: string;
  endingBreachedSub: string;
  endingMoodChaosTitle: string;
  endingMoodChaosSub: string;
  endingMoodMasterTitle: string;
  endingMoodMasterSub: string;
  statFloor: string;
  statSaved: string;
  statBlocked: string;
  statMissed: string;
  statTime: string;
  statBest: string;
  newBestBadge: string;
  tipMissedL2: string;
  tipMissedChase: string;
  tipDoorEarly: string;
  shareHeader: string;
  entities: Record<EntityVariant, EntityMeta>;
}

export const TRANSLATIONS: Record<Lang, TranslationPack> = {
  'zh-Hant': {
    docTitle: '最後一部電梯 — 陰客禁入｜鬼樓 50F → 1F',
    titleLine1: '最後一部電梯',
    titleLine2: '陰客禁入',
    titleEyebrow: '50F → 1F · 鬼月夜行',
    titleSub: '鐵門開闔之間，站著的是活人，還是畫皮紙人？放不放進來，全看你今晚的造化。',
    modeStandard: '標準求生',
    modeDaily: '每日鬼樓',
    modeMood: '心情模式',
    btnEnter: '踏入電梯',
    btnHowTo: '禁忌',
    btnCodex: '鬼錄',
    btnCloseDoor: '闔門',
    btnClosedState: '封閉',
    btnOpeningWait: '開門中',
    btnMovingState: '下墜中',
    btnReplay: '再搭一趟',
    btnHome: '回大廳',
    btnShare: '複製籤文',
    btnCopySeed: '複製棟號',
    copied: '已複製',
    closeKeyHint: 'SPACE',
    rescuedLabel: '陽人',
    floorUnit: 'F',
    seedLabel: '棟號',
    soundOn: '音效',
    soundOff: '靜音',
    reduceScareLabel: '減弱驚嚇演出',
    reduceScareDesc: '降低血色閃屏、晃動與嗩吶突襲音量',
    warningSub: '強烈建議開啟音效 · 含血腥紙人、民俗恐怖與突發驚嚇',
    howToTitle: '鬼樓搭乘禁忌',
    howToTabs: { human: '活人', mimic: '畫皮偽人', monster: '陰煞邪祟', chase: '追殺' },
    howToRules: {
      humanTitle: '確認是活人，等踏過黃線再闔門',
      humanBody: '盯緊左下角「陽人」數字增加後，再按「闔門」或空白鍵。行動遲緩的阿嬤請多留幾秒。',
      mimicTitle: '一見畫皮崩裂，立即封門拒載',
      mimicBody: '畫皮偽人走入燈籠光下會裂開紙紮血笑、旋成吞眼血渦、脖子折斷呈吊頸狀、淚流黑血或伸長鬼爪。發現異狀，門全開後立刻闔門！',
      monsterTitle: '絕不可讓陰煞越過門檻',
      monsterBody: '空走廊先靜聽 2 秒：天花板可能砸落倒懸屍，右側 404 符咒木門會被破開，但左側 2 號門後也許躲著第 15 位活人！',
      chaseTitle: '先看清逃命的人是不是紙紮替身',
      chaseBody: '追逐戰有時會有 2 位活人接連奔入，數清全數上梯再趁黑無常撲前關門。每局必有 1 次「替身誘餌」：領跑求救的本身就是紙紮偽人！',
      extraTip: '鐵律：鐵門必須 100% 完全滑開，「闔門」鍵才會解鎖。提早連打只會發出空響。',
    },
    gotIt: '牢記在心',
    codexTitle: '百鬼見聞錄',
    codexProgress: '已登錄',
    codexTabHuman: '活人',
    codexTabMimic: '畫皮偽人',
    codexTabMonster: '陰煞邪祟',
    codexLocked: '未曾目擊',
    moodTitle: '今晚管理員心情',
    moodScoreLabel: '心情契合',
    moodBadge: '看心情',
    moodRules: {
      suit_only: {
        title: '體面優先',
        rule: '今晚偏愛西裝客，就算臉裂成畫皮也破例放他上梯（純陰煞依舊拒載）！',
        verdictPass: '你依著怪癖篩選了體面乘客，鬼樓竟然安分了。',
        verdictChaos: '那名西裝偽人對你咧嘴一笑，整層樓的燈全滅了。',
      },
      allow_mimic: {
        title: '紙人共乘日',
        rule: '今晚興致來了，破例允許 1 隻畫皮偽人搭到 1 樓——但陰煞不行！',
        verdictPass: '人與紙人在死寂中並肩抵達大廳，誰也沒回頭看。',
        verdictChaos: '放進來的東西早已超出你的容忍額度……',
      },
      reject_runners: {
        title: '陰廊禁奔跑',
        rule: '最煩喘氣奔跑的傢伙！凡是跑過來的都拒載，只留安靜慢走的活人。',
        verdictPass: '鴉雀無聲，規規矩矩。完美的鬼月之夜。',
        verdictChaos: '你終究還是對狂奔的腳步心軟了。',
      },
      allow_blue: {
        title: '冷色同好',
        rule: '藍色系制服優先（上班族、管理伯、護理師、快遞），避開紅衣新娘。',
        verdictPass: '整座鐵籠裡散發著令人安心的冷青色。',
        verdictChaos: '血紅浸染了所有燈籠。',
      },
    },
    toastSaved: '活人已上梯',
    toastBlocked: '成功鎮在門外！',
    toastMoodBonus: '正合心意 +1',
    toastMoodReject: '拒載奔跑者 +1',
    toastDoorLocked: '鐵門尚未完全打開',
    endingPerfectTitle: '十五人還陽',
    endingPerfectSub: '一個不少，清晨的霧氣終於驅散了門外紙灰。',
    endingEscapedTitle: '苟活還陽',
    endingEscapedSub: '鐵門緩緩滑開，晨光灑進大廳，背後卻仍傳來輕微抓門聲。',
    endingBreachedTitle: '凶 · 牠進來了',
    endingBreachedSub: '嗩吶聲在耳邊炸開，你的影子被永遠留在了這部鐵籠裡……',
    endingMoodChaosTitle: '紙人也懂禮數',
    endingMoodChaosSub: '偽人能不能上電梯果然全看你心情，1 樓保全當場嚇昏。',
    endingMoodMasterTitle: '鬼樓陰陽總管',
    endingMoodMasterSub: '整棟樓的活人與厲鬼都學會了看你臉色。',
    statFloor: '停駐樓層',
    statSaved: '還陽人數',
    statBlocked: '鎮阻陰煞',
    statMissed: '遺留鬼樓',
    statTime: '歷時',
    statBest: '最高紀錄',
    newBestBadge: '破紀錄',
    tipMissedL2: '忌諱提醒：空無一人的走廊，左側 2 號木門會在 2 秒後緩緩推開，裡面藏著第 15 位活人。',
    tipMissedChase: '忌諱提醒：追殺層可能會有 2 位活人接連衝入，等全數跨線再闔門。',
    tipDoorEarly: '忌諱提醒：鐵門必須 100% 滑開，「闔門」鍵才會解除封鎖。',
    shareHeader: '最後一部電梯：陰客禁入',
    entities: {
      salaryman: { name: '夜班職員', desc: '提著舊公事包趕末班的活人，臉色疲憊但仍有呼吸。' },
      office_lady: { name: '歸家女子', desc: '著風衣的年輕住戶，腳步急促卻未折頸。' },
      elderly: { name: '阿嬤', desc: '拄著木枴慢步前行的長者，請多留點耐心。' },
      student: { name: '補習學生', desc: '背著書包驚惶回家的少年。' },
      courier: { name: '夜間快遞', desc: '抱著浸濕紙箱的配送員。' },
      nurse: { name: '診所護理師', desc: '剛值完大夜班的醫護人員。' },
      hoodie: { name: '帽 T 青年', desc: '低著頭快步走向電梯的住戶。' },
      guard: { name: '大樓管理伯', desc: '手電筒閃爍不定的老警衛。' },
      worker: { name: '水電師傅', desc: '提著紅色鐵工具箱的維修工。' },
      jogger: { name: '逃命住戶', desc: '滿身冷汗從樓梯間逃出的青年。' },
      spiral_face: { name: '血渦畫皮', desc: '走進燈籠光下，整張臉撕開捲成藏滿瞳孔的旋轉血渦。' },
      neck_snap: { name: '吊頸鬼婦', desc: '頸部浮現發黑勒痕，伴隨骨裂聲歪折 98 度，眼珠暴凸滴血。' },
      wide_grin: { name: '笑口紙紮', desc: '死白龜裂的喪葬紙人臉，兩頰滴著血紅腮紅，獠牙裂至耳根。' },
      hollow_eyes: { name: '泣血無目', desc: '眼眶化作深不見底的黑洞，血淚順著縫死的嘴巴湧出。' },
      long_arms: { name: '伸手長臂鬼', desc: '雙臂節節拉長至地板拖行，指尖在磁磚上刮出尖響。' },
      false_runner: { name: '紙紮替身', desc: '假裝遭追殺的領跑者——其實面具底下早就是裂口紙人！' },
      tall_shadow: { name: '長身黑無常', desc: '戴著「一見生財」高帽的瘦長鬼影，猩紅長舌拖至胸口。' },
      ceiling_drop: { name: '倒懸陰屍', desc: '伏於空走廊天花板檢修口，敲梆子後猛然砸地反折狂爬。' },
      door_breach: { name: '404 破門紅煞', desc: '撞碎貼滿黃符的 404 號木門，頂著裂口紙人臉撲向電梯。' },
      quad_sprint: { name: '反折爬行屍', desc: '身裹白布的屍體四肢反折，貼地疾速爬行逼近。' },
      red_floater: { name: '冥婚紅衣新娘', desc: '雙腳離地浮行的血紅嫁衣新娘，半掀紅蓋頭露出血紅雙頰。' },
      split_twitch: { name: '雙生紙偶', desc: '一紅一綠兩具連體喪葬紙人，在閃爍燈火間抽搐瞬移。' },
      giant_eye: { name: '血瞳神龕', desc: '四張鎮魂黃符環繞的巨型充血豎瞳，紅光籠罩整條陰廊。' },
      chaser_brute: { name: '索命黑無常', desc: '緊追逃命活人咆哮衝鋒的索命巨影。' },
    },
  },
  'zh-Hans': {
    docTitle: '最后一部电梯 — 伪人禁入｜50F → 1F',
    titleLine1: '最后一部电梯',
    titleLine2: '伪人禁入',
    titleEyebrow: '50F → 1F · 夜间紧急运行',
    titleSub: '门外是人还是伪人？能不能上电梯，全看你的判断——和今天的心情。',
    modeStandard: '标准求生',
    modeDaily: '每日大楼',
    modeMood: '心情模式',
    btnEnter: '进入电梯',
    btnHowTo: '玩法',
    btnCodex: '图鉴',
    btnCloseDoor: '关门',
    btnClosedState: '闭锁',
    btnOpeningWait: '开门中',
    btnMovingState: '下降中',
    btnReplay: '再搭一次',
    btnHome: '返回大厅',
    btnShare: '复制战报',
    btnCopySeed: '复制同局链接',
    copied: '已复制',
    closeKeyHint: 'SPACE',
    rescuedLabel: '乘客',
    floorUnit: 'F',
    seedLabel: '栋号',
    soundOn: '音效',
    soundOff: '静音',
    reduceScareLabel: '降低惊吓强度',
    reduceScareDesc: '减少结算闪屏、震动与高频突袭音量',
    warningSub: '建议开启音效 · 含心理惊悚与突然出现画面',
    howToTitle: '搭乘守则',
    howToTabs: { human: '普通人', mimic: '伪人', monster: '怪物', chase: '追逐战' },
    howToRules: {
      humanTitle: '确认是真人后，再按下关门',
      humanBody: '等对方双脚踏入轿厢、左下角“乘客”数字增加后再按“关门”或空格键。行动较慢的老人请多等几秒。',
      mimicTitle: '识破伪装，立刻关门拒载',
      mimicBody: '伪人远看与人类无异，走近灯光后会露出脸部漩涡、脖子扭折、裂口怪笑、无眼黑洞或拉长双臂。一旦发现异常，门全开后立刻关门！',
      monsterTitle: '别让任何怪物越过黄线',
      monsterBody: '怪物会从走廊深处狂奔、从天花板坠落、或撞开右侧第 2 扇房门。空走廊先听 2 秒门锁声，左侧第 2 扇门可能会走出第 15 位幸存者！',
      chaseTitle: '看清跑在前面的人是不是人',
      chaseBody: '遇到追逐战时，可能有 1～2 位真人接连奔逃，数清全部进门再趁怪物扑到前关门。但每局必有 1 次“伪人诱饵”：跑在最前面求救的本身就是伪人！',
      extraTip: '重要机制：电梯门必须 100% 完全滑开到位，“关门”键才会解锁生效。提前连按只会发出空按声。',
    },
    gotIt: '知道了',
    codexTitle: '遭遇图鉴',
    codexProgress: '已登录',
    codexTabHuman: '幸存者',
    codexTabMimic: '伪人',
    codexTabMonster: '异常怪物',
    codexLocked: '尚未遭遇',
    moodTitle: '今日管理员心情',
    moodScoreLabel: '心情契合',
    moodBadge: '看心情',
    moodRules: {
      suit_only: {
        title: '体面优先',
        rule: '今天只喜欢穿正装的西装客，就算他是“伪人”也能破例放进来（纯怪物依旧拒载）！',
        verdictPass: '你按心情严格筛选了体面乘客。',
        verdictChaos: '伪人西装客对你点头致谢，整座大楼都安静了。',
      },
      allow_mimic: {
        title: '伪人体验日',
        rule: '今天心情意外不错，允许放行 1 位伪装者共乘到底——但怪物还是不行！',
        verdictPass: '这部电梯今晚意外和平，人与伪人相安无事抵达大厅。',
        verdictChaos: '放进来的东西似乎超出“心情好”的额度了……',
      },
      reject_runners: {
        title: '走廊禁止奔跑',
        rule: '管理员最讨厌喘气奔跑的人！凡是跑过来的都拒载，只放优雅慢走的人类。',
        verdictPass: '安静、守规矩、没人喘气。完美的电梯之夜。',
        verdictChaos: '你终究还是对狂奔而来的身影心软了。',
      },
      allow_blue: {
        title: '冷色调同好',
        rule: '蓝色系制服/外套优先（上班族、保安、护士、快递），顺手躲开红色漂浮物。',
        verdictPass: '整部电梯的色调协调得令人舒适。',
        verdictChaos: '气氛偏离了清爽的冷色系。',
      },
    },
    toastSaved: '乘客已安全登梯',
    toastBlocked: '成功阻挡！',
    toastMoodBonus: '符合今日心情 +1',
    toastMoodReject: '拒载奔跑者 +1',
    toastDoorLocked: '门尚未完全开启',
    endingPerfectTitle: '全员生还',
    endingPerfectSub: '15 位幸存者一个不少，清晨的阳光穿透了 1 楼大厅。',
    endingEscapedTitle: '成功逃脱',
    endingEscapedSub: '电梯抵达 1 楼，门外终于传来真实的车声与空气。',
    endingBreachedTitle: '它进来了',
    endingBreachedSub: '你没能在门完全合上前看清它的真面目……',
    endingMoodChaosTitle: '管理员的奇怪品味',
    endingMoodChaosSub: '伪人能不能上电梯果然全看你心情，只是 1 楼保安好像吓晕了。',
    endingMoodMasterTitle: '本日最佳看心情司梯',
    endingMoodMasterSub: '谁能上电梯全由你裁决，大楼住户与伪人都学会了尊重。',
    statFloor: '抵达楼层',
    statSaved: '救出人类',
    statBlocked: '成功拦截',
    statMissed: '遗留楼层',
    statTime: '耗时',
    statBest: '最高纪录',
    newBestBadge: '新纪录',
    tipMissedL2: '提示：某层看似空无一人的走廊，左侧第 2 扇房门会在 2 秒后打开走出迟到的幸存者。',
    tipMissedChase: '提示：追逐战有时会有 2 位幸存者接连冲进来，记得等两位都入梯再关门。',
    tipDoorEarly: '提示：电梯门必须 100% 全开后“关门”键才会解锁，看到异常先沉住气。',
    shareHeader: '最后一部电梯：伪人禁入',
    entities: {
      salaryman: { name: '上班族', desc: '提着公文包准备下班的住户，步调稳健。' },
      office_lady: { name: 'OL 职员', desc: '身着米色风衣的女性上班族，目光专注。' },
      elderly: { name: '老奶奶', desc: '拄着拐杖慢步前行的长者，请多等她几秒。' },
      student: { name: '高中生', desc: '背着书包回家的学生，步伐轻快。' },
      courier: { name: '快递员', desc: '抱着纸箱的夜班配送员，眼神疲惫但真诚。' },
      nurse: { name: '护士', desc: '刚结束夜班的医护人员，着淡青色制服。' },
      hoodie: { name: '卫衣青年', desc: '戴着耳机的年轻住户，低头快步走来。' },
      guard: { name: '大楼保安', desc: '手电筒早已没电的值夜警卫，脸庞清晰可辨。' },
      worker: { name: '维修技师', desc: '提着工具箱的工程师，身着深蓝工作服。' },
      jogger: { name: '夜跑住户', desc: '刚从楼梯逃离的运动装男子，喘着气呼喊。' },
      spiral_face: { name: '涡面伪人', desc: '远看像普通上班族，走进灯光下整张脸会卷成旋转黑洞漩涡。' },
      neck_snap: { name: '折颈伪人', desc: '看似焦急的女性，靠近时颈部会伴随骨裂声突然歪折 90 度。' },
      wide_grin: { name: '裂口伪人', desc: '脸上挂着僵硬微笑，越走越近嘴角会一直裂开至耳根。' },
      hollow_eyes: { name: '无目伪人', desc: '双眼位置只剩漆黑空洞，头部不自然地左右机械摆动。' },
      long_arms: { name: '长臂伪人', desc: '卫衣下的双臂在走廊中不断拉长垂地，指尖刮过地砖。' },
      false_runner: { name: '伪人诱饵', desc: '假装被怪物追杀而呼救的领跑者——其实它自己就是伪人。' },
      tall_shadow: { name: '长身黑影', desc: '高近天花板的瘦长黑影，在远端闪烁灯管下直直逼近。' },
      ceiling_drop: { name: '倒悬坠怪', desc: '藏身空走廊天花板检修口，开门 1.5 秒后猛然砸落冲门。' },
      door_breach: { name: '破门巨怪', desc: '埋伏在右侧第 2 扇门后，伴随剧烈震动撞碎门板扑出。' },
      quad_sprint: { name: '四足奔兽', desc: '肢体反折的苍白人形，在地上四肢狂奔冲向电梯。' },
      red_floater: { name: '红裙浮影', desc: '双脚离地漂浮的红衣长影，没有脚步声却极速滑行。' },
      split_twitch: { name: '闪帧畸体', desc: '双重残影般不断抽搐位移的异常体，在明暗间瞬移。' },
      giant_eye: { name: '监视巨眼', desc: '被巨大充血瞳孔占据躯干的怪物，红光笼罩整条长廊。' },
      chaser_brute: { name: '追击狂魔', desc: '总是跟在逃难人类身后咆哮狂奔的巨大异形。' },
    },
  },
  en: {
    docTitle: 'The Last Elevator — Humans Only | 50F → 1F',
    titleLine1: 'The Last Elevator',
    titleLine2: 'Humans Only',
    titleEyebrow: '50F → 1F · Night Emergency Descent',
    titleSub: 'Who gets to ride? Watch closely, wait for the doors, and shut out every mimic.',
    modeStandard: 'Survival',
    modeDaily: 'Daily Tower',
    modeMood: 'Mood Mode',
    btnEnter: 'Enter Elevator',
    btnHowTo: 'Rules',
    btnCodex: 'Archive',
    btnCloseDoor: 'CLOSE',
    btnClosedState: 'SHUT',
    btnOpeningWait: 'OPENING',
    btnMovingState: 'DESCENDING',
    btnReplay: 'Ride Again',
    btnHome: 'Lobby',
    btnShare: 'Copy Report',
    btnCopySeed: 'Copy Seed Link',
    copied: 'Copied',
    closeKeyHint: 'SPACE',
    rescuedLabel: 'ABOARD',
    floorUnit: 'F',
    seedLabel: 'SEED',
    soundOn: 'SFX',
    soundOff: 'MUTE',
    reduceScareLabel: 'Reduced Scare Mode',
    reduceScareDesc: 'Softens flashes, camera shake, and peak sting volume',
    warningSub: 'Audio recommended · Mild psychological horror & sudden scares',
    howToTitle: 'Elevator Rules',
    howToTabs: { human: 'Humans', mimic: 'Mimics', monster: 'Monsters', chase: 'Chases' },
    howToRules: {
      humanTitle: 'Let real humans step aboard',
      humanBody: 'Wait until the survivor crosses the threshold and the passenger counter ticks up, then press CLOSE (or Space). Elderly residents walk more slowly.',
      mimicTitle: 'Spot the flaw, slam CLOSE',
      mimicBody: 'Mimics look normal at a distance. Under the mid-hall light their face spirals, neck snaps, grin stretches, eyes hollow out, or arms elongate. Shut them out immediately!',
      monsterTitle: 'Nothing inhuman past the line',
      monsterBody: 'Watch empty halls for 2 seconds: a monster may drop from the ceiling or burst out of Right Door #2—or the 15th human may quietly exit Left Door #2.',
      chaseTitle: 'Verify the runner first',
      chaseBody: 'In chases, up to 2 humans may sprint in back-to-back ahead of a brute. Once per run, a FALSE RUNNER decoy leads the chase—shut it out!',
      extraTip: 'Critical rule: CLOSE only unlocks once the doors are 100% open. Hammering it early produces only a dead latch click.',
    },
    gotIt: 'Got It',
    codexTitle: 'Encounter Archive',
    codexProgress: 'Logged',
    codexTabHuman: 'Survivors',
    codexTabMimic: 'Mimics',
    codexTabMonster: 'Anomalies',
    codexLocked: 'Unseen',
    moodTitle: "Operator's Mood",
    moodScoreLabel: 'Mood Fit',
    moodBadge: 'MOOD',
    moodRules: {
      suit_only: {
        title: 'Suits Only',
        rule: 'Feeling picky: suited passengers get a pass even if they are mimics (never pure monsters!).',
        verdictPass: 'Impeccably dressed elevator tonight.',
        verdictChaos: 'The suited mimic nodded politely. The building fell silent.',
      },
      allow_mimic: {
        title: 'One Free Pass',
        rule: 'Feeling generous today: allow exactly 1 mimic aboard to 1F—no monsters!',
        verdictPass: 'Humans and one polite mimic descended in peace.',
        verdictChaos: 'You let in something well past your generous quota...',
      },
      reject_runners: {
        title: 'No Running in Halls',
        rule: 'Hate panting runners! Slam the door on anyone sprinting—calm walkers only.',
        verdictPass: 'Quiet, orderly, zero footsteps echoing.',
        verdictChaos: 'You couldn’t resist letting a frantic runner inside.',
      },
      allow_blue: {
        title: 'Cool Tones Club',
        rule: 'Prefer blue/cool uniforms (salaryman, guard, nurse, courier) and reject red floaters.',
        verdictPass: 'Color-coordinated survival achieved.',
        verdictChaos: 'The elevator vibe went distinctly crimson.',
      },
    },
    toastSaved: 'Passenger aboard',
    toastBlocked: 'Threat shut out!',
    toastMoodBonus: 'Mood match +1',
    toastMoodReject: 'Runner denied +1',
    toastDoorLocked: 'Wait for full open',
    endingPerfectTitle: 'Everyone Survived',
    endingPerfectSub: 'All 15 passengers made it down as dawn light poured into the lobby.',
    endingEscapedTitle: 'You Escaped',
    endingEscapedSub: 'The lobby doors open to fresh air and distant traffic.',
    endingBreachedTitle: 'You Let It In',
    endingBreachedSub: 'The doors failed to seal before it crossed the yellow line...',
    endingMoodChaosTitle: 'Questionable Taste',
    endingMoodChaosSub: 'Whether mimics ride is up to your mood—still, lobby security fainted.',
    endingMoodMasterTitle: 'Mood Master Operator',
    endingMoodMasterSub: 'Every rider lived by your whim tonight, human or otherwise.',
    statFloor: 'Floor',
    statSaved: 'Saved',
    statBlocked: 'Blocked',
    statMissed: 'Left Behind',
    statTime: 'Time',
    statBest: 'Best',
    newBestBadge: 'NEW BEST',
    tipMissedL2: 'Tip: On one quiet hall, Left Door #2 opens after 2.0 seconds with the 15th survivor.',
    tipMissedChase: 'Tip: Chases can bring 2 survivors in a row—make sure both step inside before closing.',
    tipDoorEarly: 'Tip: CLOSE unlocks only at 100% open. Stay calm and watch the door edge.',
    shareHeader: 'The Last Elevator: Humans Only',
    entities: {
      salaryman: { name: 'Salaryman', desc: 'A calm office worker holding a briefcase.' },
      office_lady: { name: 'Office Lady', desc: 'Resident in a beige trench coat walking briskly.' },
      elderly: { name: 'Grandmother', desc: 'Moves carefully with a cane. Give her extra time.' },
      student: { name: 'Student', desc: 'High schooler carrying a satchel after cram school.' },
      courier: { name: 'Courier', desc: 'Late-shift delivery worker clutching a parcel.' },
      nurse: { name: 'Nurse', desc: 'Exhausted night-shift nurse in teal scrubs.' },
      hoodie: { name: 'Hoodie Youth', desc: 'Quiet resident wearing headphones.' },
      guard: { name: 'Night Guard', desc: 'Security guard carrying a dead flashlight.' },
      worker: { name: 'Technician', desc: 'Maintenance worker with a heavy toolbox.' },
      jogger: { name: 'Stair Runner', desc: 'Breathless resident who escaped the stairwell.' },
      spiral_face: { name: 'Spiral Face', desc: 'Looks human from afar, then unravels into a black vortex.' },
      neck_snap: { name: 'Neck Snapper', desc: 'Its neck breaks sideways 90° under the hallway light.' },
      wide_grin: { name: 'Wide Grin', desc: 'A rigid smile splits impossibly wide ear-to-ear.' },
      hollow_eyes: { name: 'Hollow Eyes', desc: 'Empty black sockets replace its eyes as its head jerks.' },
      long_arms: { name: 'Long Arms', desc: 'Sleeves stretch as thin arms drag across the tiles.' },
      false_runner: { name: 'Decoy Runner', desc: 'Pretends to flee a monster—while wearing a mimic’s face.' },
      tall_shadow: { name: 'Tall Shadow', desc: 'Ceiling-grazing silhouette striding straight toward you.' },
      ceiling_drop: { name: 'Ceiling Drop', desc: 'Hides above an empty hall and slams down after 1.5s.' },
      door_breach: { name: 'Door Breacher', desc: 'Shatters Right Door #2 with violent thuds.' },
      quad_sprint: { name: 'Crawler Sprint', desc: 'Pale figure charging low on reversed limbs.' },
      red_floater: { name: 'Red Floater', desc: 'Hovers silently above the floor in crimson tatters.' },
      split_twitch: { name: 'Stutter Twin', desc: 'Flickers sideways between twin distorted silhouettes.' },
      giant_eye: { name: 'All-Seeing Eye', desc: 'A bloated glowing iris bathing the hall in red.' },
      chaser_brute: { name: 'Hall Brute', desc: 'Thunderous pursuer tearing after fleeing residents.' },
    },
  },
  ja: {
    docTitle: '最後のエレベーター — 偽物立入禁止｜50F → 1F',
    titleLine1: '最後のエレベーター',
    titleLine2: '偽物立入禁止',
    titleEyebrow: '50F → 1F · 夜間緊急運転',
    titleSub: '乗せるか閉めるか、見極めて判断せよ——今日の気分しだいで。',
    modeStandard: '標準サバイバル',
    modeDaily: 'デイリー棟',
    modeMood: '気分モード',
    btnEnter: 'エレベーターへ',
    btnHowTo: '遊び方',
    btnCodex: '図鑑',
    btnCloseDoor: '閉',
    btnClosedState: '閉鎖',
    btnOpeningWait: '開放中',
    btnMovingState: '下降中',
    btnReplay: 'もう一度乗る',
    btnHome: 'ロビーへ',
    btnShare: '結果をコピー',
    btnCopySeed: '同シード共有',
    copied: 'コピー済',
    closeKeyHint: 'SPACE',
    rescuedLabel: '乗客',
    floorUnit: 'F',
    seedLabel: '棟番号',
    soundOn: '音あり',
    soundOff: '消音',
    reduceScareLabel: '恐怖演出を軽減',
    reduceScareDesc: '点滅・画面揺れ・突発音量を抑えます',
    warningSub: '音声オン推奨 · ホラー表現・突然の演出を含みます',
    howToTitle: '乗車ルール',
    howToTabs: { human: '人間', mimic: '偽物', monster: '怪物', chase: '追跡' },
    howToRules: {
      humanTitle: '人間なら乗ってから閉める',
      humanBody: '完全に入り、左下の人数が増えてから「閉」またはスペースキー。高齢の方はゆっくり歩きます。',
      mimicTitle: '違和感を見たら即「閉」',
      mimicBody: '遠くは普通でも、近づくと顔の渦・首折れ・裂け口・空洞の目・長腕が現れます。すぐ閉めましょう。',
      monsterTitle: '黄線を越えさせるな',
      monsterBody: '無人の廊下でも 2 秒待つこと。天井落下や右 2 番ドアの突破に注意しつつ、左 2 番ドアから出る 15 人目を見逃すな！',
      chaseTitle: '先頭の逃走者も確認',
      chaseBody: '最大 2 人が連続で逃げ込みます。ただし 1 回だけ「先頭が偽物」の罠があります！',
      extraTip: '重要：扉が 100% 開ききるまで「閉」ボタンは反応しません。',
    },
    gotIt: '了解',
    codexTitle: '遭遇図鑑',
    codexProgress: '記録済',
    codexTabHuman: '生存者',
    codexTabMimic: '偽物',
    codexTabMonster: '異常体',
    codexLocked: '未遭遇',
    moodTitle: '本日の気分ルール',
    moodScoreLabel: '気分一致',
    moodBadge: '気分',
    moodRules: {
      suit_only: {
        title: 'スーツ優先',
        rule: '今日はスーツ姿が好み。たとえ偽物でもスーツなら乗車OK（怪物は不可）！',
        verdictPass: '見事なドレスコード管理でした。',
        verdictChaos: 'スーツの偽物が丁寧に会釈し、廊下が静まり返った。',
      },
      allow_mimic: {
        title: '偽物1名ご優待',
        rule: '今日は機嫌がいいので偽物を 1 名だけ乗せて 1F へ（怪物は不可）。',
        verdictPass: '人間と偽物が不思議な平和を保ち 1F に着いた。',
        verdictChaos: '機嫌の許容量を超えてしまった……。',
      },
      reject_runners: {
        title: '廊下は走るな',
        rule: '息切れして走る人は全員拒否！静かに歩く人間だけを乗せよう。',
        verdictPass: '静かで礼儀正しい完璧な夜だった。',
        verdictChaos: '全力疾走に思わず手を貸してしまった。',
      },
      allow_blue: {
        title: '青系クール統一',
        rule: '青系の制服（会社員・警備・看護師・配達員）を優先し、赤い浮遊体は拒否。',
        verdictPass: '車内が清涼な色調で統一された。',
        verdictChaos: '車内の空気が赤く濁ってしまった。',
      },
    },
    toastSaved: '乗車しました',
    toastBlocked: '阻止成功！',
    toastMoodBonus: '気分一致 +1',
    toastMoodReject: '疾走拒否 +1',
    toastDoorLocked: '全開後に作動',
    endingPerfectTitle: '全員生還',
    endingPerfectSub: '15 人全員が朝日の差す 1F ロビーへ辿り着きました。',
    endingEscapedTitle: '脱出成功',
    endingEscapedSub: '1F に到着。外の空気が扉から流れ込んできた。',
    endingBreachedTitle: '入れてしまった',
    endingBreachedSub: '扉が閉まる前に、奴が入り込んでしまった……。',
    endingMoodChaosTitle: '独特の審美眼',
    endingMoodChaosSub: '乗せるか否かは気分次第。ただ 1F の警備員は気絶した。',
    endingMoodMasterTitle: '気分屋名オペレーター',
    endingMoodMasterSub: '誰が乗るかはあなた次第。建物中が敬意を払っている。',
    statFloor: '到達階',
    statSaved: '救出数',
    statBlocked: '阻止数',
    statMissed: '見送り',
    statTime: 'タイム',
    statBest: '最高記録',
    newBestBadge: '新記録',
    tipMissedL2: 'ヒント：無人の廊下でも、左 2 番ドアが 2 秒後に開き 15 人目が現れます。',
    tipMissedChase: 'ヒント：追跡フロアは 2 人連続で走ってくる場合があります。',
    tipDoorEarly: 'ヒント：「閉」は扉が完全に開ききってから有効になります。',
    shareHeader: '最後のエレベーター：偽物立入禁止',
    entities: {
      salaryman: { name: '会社員', desc: '鞄を持った穏やかな住人。' },
      office_lady: { name: 'OL', desc: 'ベージュのコートを着た女性会社員。' },
      elderly: { name: 'お婆さん', desc: '杖をついて歩くため到着に時間がかかる。' },
      student: { name: '高校生', desc: 'カバンを背負った帰宅途中の生徒。' },
      courier: { name: '配達員', desc: '箱を抱えた夜勤の配達スタッフ。' },
      nurse: { name: '看護師', desc: '夜勤明けの医療スタッフ。' },
      hoodie: { name: 'パーカー青年', desc: 'ヘッドホンをした静かな若者。' },
      guard: { name: '警備員', desc: '電池切れの懐中電灯を持つ夜警。' },
      worker: { name: '点検作業員', desc: '工具箱を下げた青い作業服の技術者。' },
      jogger: { name: '避難ランナー', desc: '階段から逃れてきた住人。' },
      spiral_face: { name: '渦顔の偽物', desc: '照明下で顔が黒い渦に変わる。' },
      neck_snap: { name: '首折れ偽物', desc: '接近すると骨音と共に首が 90 度折れる。' },
      wide_grin: { name: '裂け口偽物', desc: '微笑みが耳元まで異常に裂け広がる。' },
      hollow_eyes: { name: '虚目の偽物', desc: '両目が真っ黒な空洞になり首が揺れる。' },
      long_arms: { name: '長腕偽物', desc: '両腕が床を引きずるほど異常に伸びる。' },
      false_runner: { name: '偽物の囮', desc: '逃げている先頭自体が偽物という罠。' },
      tall_shadow: { name: '長身の影', desc: '天井に届く痩せ細った黒い影。' },
      ceiling_drop: { name: '天井落下体', desc: '無人廊下の天井から 1.5 秒後に落下する。' },
      door_breach: { name: '扉破り', desc: '右 2 番ドアを激しく破壊して飛び出す。' },
      quad_sprint: { name: '四つ足疾走体', desc: '関節が逆向きのまま猛スピードで迫る。' },
      red_floater: { name: '赤い浮遊影', desc: '足音もなく宙を滑る赤い衣の影。' },
      split_twitch: { name: '残像畸形', desc: '二重に震えながら瞬時に距離を詰める。' },
      giant_eye: { name: '監視の巨眼', desc: '赤い光を放つ巨大な瞳の化け物。' },
      chaser_brute: { name: '追跡の巨体', desc: '逃げる人間を追う恐ろしい巨影。' },
    },
  },
};

export const HUMAN_IDS: EntityVariant[] = [
  'salaryman', 'office_lady', 'elderly', 'student', 'courier',
  'nurse', 'hoodie', 'guard', 'worker', 'jogger',
];

export const MIMIC_IDS: EntityVariant[] = [
  'spiral_face', 'neck_snap', 'wide_grin', 'hollow_eyes', 'long_arms', 'false_runner',
];

export const MONSTER_IDS: EntityVariant[] = [
  'tall_shadow', 'ceiling_drop', 'door_breach', 'quad_sprint',
  'red_floater', 'split_twitch', 'giant_eye', 'chaser_brute',
];
