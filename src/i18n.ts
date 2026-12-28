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
  warningGate: {
    title: string;
    lead: string;
    item1: string;
    item2: string;
    item3: string;
    epilepsy: string;
    btnEnter: string;
    btnLeave: string;
  };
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
  alertJam: string;
  alertListenHold: string;
  alertListenSafe: string;
  alertRebound: string;
  alertFakeLobby: string;
  btnJamMash: string;
  btnHoldStill: string;
  subliminalCurses: string[];
  shaftLedGlitches: string[];
  alertStowaway: string;
  alertSeamPry: string;
  btnEject: string;
  btnPryMash: string;
  toastSeamSlam: string;
  toastEjected: string;
  toastNotHuman: string;
  alertBloodFog: string;
  alertCeiling: string;
  cursedBtnLabels: string[];
  entities: Record<EntityVariant, EntityMeta>;
}

const BASE_ZH_HANT_ENTITIES: Record<EntityVariant, EntityMeta> = {
  // 12 Humans
  salaryman: { name: '夜班職員', desc: '穿著深藍西裝與白襯衫、提著公事包的疲憊上班族。' },
  office_lady: { name: '歸家女子', desc: '米白色長風衣的女性住戶，神情緊張但雙眼清澈。' },
  elderly: { name: '阿嬤', desc: '米灰針織開衫、拄著木枴慢步前行的長者，請耐心等她。' },
  student: { name: '夜歸學生', desc: '背著書包的藍白制服少年，眼神清朗。' },
  courier: { name: '夜間快遞', desc: '亮橘棕色外套、抱著紙箱的配送員。' },
  nurse: { name: '夜班護理師', desc: '淺湖綠色護理服的醫護人員，急著逃離大樓。' },
  hoodie: { name: '連帽衫青年', desc: '淺灰藍色連帽外套的住戶，低頭快步走來。' },
  guard: { name: '大樓保全', desc: '亮藍襯衫徽章制服的值夜警衛，臉龐清晰可辨。' },
  worker: { name: '維修技師', desc: '藍黃反光工作服與紅色工具箱的工程師。' },
  jogger: { name: '逃命住戶', desc: '白色運動外套、滿臉驚恐從樓梯逃出的男子。' },
  doctor: { name: '值班醫師', desc: '潔白無血漬醫師袍、配戴聽診器的真實醫生。' },
  raincoat: { name: '黃雨衣女孩', desc: '亮黃色防雨外套的年輕住戶，衣擺滴著雨水。' },
  chef: { name: '夜班主廚', desc: '潔白雙排扣廚師服與高帽，兩手空空的普通餐廳廚師。' },
  mother: { name: '抱嬰母親', desc: '穿著橄欖灰大衣、輕抱熟睡嬰兒的焦急母親。' },
  priest: { name: '驅魔神父', desc: '佩戴銀十字架與白領黑袍、手捧舊聖經的沉穩神父。' },
  firefighter: { name: '值勤消防員', desc: '反光黃條防火衣、腋下夾著頭盔的救難人員。' },
  bride: { name: '紅旗袍新娘', desc: '未蒙蓋頭、神情溫柔的年輕女子，雙手乾淨無血。' },

  // 17 Gore / Deceptive Actor Mimics
  spiral_face: { name: '血渦畫皮', desc: '皮肉撕裂捲成深不見底的旋轉血渦，內裡擠滿了充血轉動的瞳孔。' },
  neck_snap: { name: '吊頸鬼婦', desc: '頸部浮現紫黑深陷勒痕，骨裂歪折 98 度，一隻眼暴凸流血、一隻眼化作黑洞。' },
  wide_grin: { name: '笑口紙紮', desc: '龜裂死白的喪葬紙人面具，臉頰滲著血紅圓腮，黑嘴裂開露出兩排尖針碎牙。' },
  hollow_eyes: { name: '泣血無目', desc: '雙眼被硬生生挖空的血肉坑洞，黑血順著縫死的嘴巴不斷往下淌。' },
  long_arms: { name: '伸手畸肢', desc: '皮肉裂開拉長至地板拖行的慘白鬼臂，尖銳指甲在磁磚上抓出長條血痕。' },
  false_runner: { name: '偽裝誘餌', desc: '尖叫奔逃的領跑者——其實衣領滲滿血漿，回頭露出裂口到耳根的血笑！' },
  kuchisake: { name: '裂口剪刀女', desc: '口罩滑落瞬間露出剪至耳根的生肉裂頰，血紅牙齦與外露臼齒淌著唾液與血絲。' },
  skinned_face: { name: '剝皮生肉面', desc: '整張臉皮被完整掀開撕脫，露出濕滑鮮紅的面部肌肉纖維與毫無眼皮的暴凸白眼！' },
  centipede_mouth: { name: '多顎蟲口', desc: '下巴縱向裂開至鎖骨，漆黑喉管內疊著三層濕漉漉咬合的血齒與複眼！' },
  melted_wax: { name: '融肉畸臉', desc: '五官像融化的帶血蠟燭般不對稱塌陷垂落，左眼連同眼皮拖掛在臉頰邊。' },
  spider_head: { name: '背顱裂頭', desc: '走近燈下頭顱硬生生 180 度反轉，後腦勺裂開第二張淌血狂笑的慘白臉孔！' },
  surgical_staple: { name: '縫合屍皮', desc: '由多具屍塊拼接而成、釘滿閃亮鐵訂書釘的潰爛假臉，縫線正滲出暗紅腐血。' },
  bride_veil: { name: '冥婚畫皮', desc: '極擅偽裝的紅嫁衣偽人，幾乎走到門前才掀出空洞血淚眼與撕裂獠牙！' },
  fake_elderly: { name: '折背偽叟', desc: '拄枴慢行的虛弱老人——直到門前最後兩米才折斷胸腔露出腐爛肋骨狂撲！' },
  swaddled_thing: { name: '襁褓肉瘤', desc: '看似焦急護子的母親，接近後襁褓裂開露出四眼嚙肉嬰頭與裂嘴狂笑！' },
  smiling_butcher: { name: '開膛廚鬼', desc: '低頭走近的安靜廚師，現形瞬間肚皮爆開拖出腸臟、揮舞生鏽砍肉刀！' },
  corrupted_priest: { name: '逆十字偽父', desc: '胸前浮現滲血倒十字架、空眼窩流淌黑紅血淚的假神父。' },

  // 16 Pure Nightmare Monsters
  tall_shadow: { name: '長身黑無常', desc: '高頂天花板、「一見生財」高帽配拖至胸口猩紅長舌與漆黑利爪的索命高影。' },
  ceiling_drop: { name: '倒懸血屍', desc: '盤踞天花板檢修口，重重砸落地面後關節反折、滿嘴黑血狂爬撲門。' },
  door_breach: { name: '404 破門屠夫', desc: '撞碎貼滿符咒與血痕的 404 號木門，頂著鮮血淋漓的巨口肉軀撲殺。' },
  quad_sprint: { name: '反折爬行獸', desc: '蒼白脫皮的人形脊椎反折，四肢並用如蛛蟲般貼地高速衝刺。' },
  red_floater: { name: '冥婚紅衣新娘', desc: '雙腳離地無聲浮行的血嫁衣新娘，半掀紅蓋頭露出滴血紙人雙頰。' },
  split_twitch: { name: '雙生紙偶', desc: '一紅一綠兩具連體喪葬紙人，伴隨噪點在明暗燈光間抽搐瞬移。' },
  giant_eye: { name: '血瞳神龕', desc: '佈滿爆裂血管與豎瞳的巨型眼球，四周飄浮符紙、紅光籠罩長廊。' },
  chaser_brute: { name: '索命屠影', desc: '緊追逃難活人咆哮衝鋒的龐大染血黑影。' },
  meat_surgeon: { name: '斷臂血醫', desc: '白袍浸透鮮紅動脈噴濺血漬、手持生鏽斷骨砍刀的碎面屠醫。' },
  pyramid_cage: { name: '鐵籠刑徒', desc: '頭套生鏽滴血鐵籠的無聲劊子手，籠縫中窺出十幾隻發紅的眼珠。' },
  mannequin_head: { name: '裂瓷假人', desc: '百貨公司遺棄的龜裂慘白假人，臉上按滿血手印、空眼窩閃爍紅光抽搐逼近。' },
  tv_static: { name: '訊號畸靈', desc: '類比恐怖鬼影，頭部是碎裂閃爍雜訊的舊 CRT 螢幕，螢幕裡的人臉正尖叫滲血。' },
  door_peeker: { name: '門縫死眼', desc: '0 幀貼門！電梯門剛開一條縫，慘白裂皮鬼臉與黑甲血爪就已經死死扒住門框！' },
  plague_butcher: { name: '鳥嘴屠醫', desc: '縫滿屍皮的鳥喙面罩下亮著紅點，拖曳鋸齒骨鋸與生鏽鐵鉤逼近。' },
  bell_wraith: { name: '引魂屍鈴', desc: '纏滿濕爛屍布與青銅喪鈴的浮游腐屍，歪頭盯視門內活人。' },
  skin_crawler: { name: '剝皮爬屍', desc: '全身脫皮、胸骨外露的血肉爬行怪物，貼地低速扭曲逼近後猛衝。' },
};

const BASE_EN_ENTITIES: Record<EntityVariant, EntityMeta> = {
  salaryman: { name: 'Salaryman', desc: 'Tired office worker in a crisp shirt, dark blue suit, and briefcase.' },
  office_lady: { name: 'Office Lady', desc: 'Woman in a light beige trench coat walking briskly with clear eyes.' },
  elderly: { name: 'Grandmother', desc: 'Kind elder in a cream cardigan leaning on a wooden cane.' },
  student: { name: 'Student', desc: 'Teen in a bright blue-and-white uniform carrying a satchel.' },
  courier: { name: 'Courier', desc: 'Night delivery worker in an orange-brown jacket holding a box.' },
  nurse: { name: 'Night Nurse', desc: 'Nurse in clean teal scrubs rushing to escape the tower.' },
  hoodie: { name: 'Hoodie Youth', desc: 'Resident wearing a light slate-blue hoodie and headphones.' },
  guard: { name: 'Watchman', desc: 'Security guard in a light-blue badge shirt with clear features.' },
  worker: { name: 'Technician', desc: 'Maintenance worker in bright workwear carrying a red toolbox.' },
  jogger: { name: 'Stair Runner', desc: 'Breathless resident in a white track jacket fleeing the stairs.' },
  doctor: { name: 'On-Call Doctor', desc: 'Real physician in a spotless white lab coat with a stethoscope.' },
  raincoat: { name: 'Yellow Raincoat', desc: 'Young woman in a vivid yellow raincoat dripping hallway rainwater.' },
  chef: { name: 'Night Chef', desc: 'Clean white double-breasted chef coat and toque, empty-handed.' },
  mother: { name: 'Young Mother', desc: 'Anxious mother in an olive coat cradling a peacefully sleeping infant.' },
  priest: { name: 'Parish Priest', desc: 'Composed priest wearing a clerical collar and carrying a worn bible.' },
  firefighter: { name: 'Firefighter', desc: 'Rescue worker in reflective bunker gear holding a helmet.' },
  bride: { name: 'Red Qipao Bride', desc: 'Calm young woman in a spotless red dress with clean hands and no veil.' },

  spiral_face: { name: 'Blood Vortex', desc: 'Torn skin swirls into a crimson vortex packed with rotating staring eyes.' },
  neck_snap: { name: 'Hanged Woman', desc: 'Black rope ligature marks the throat as the neck snaps 98° sideways.' },
  wide_grin: { name: 'Paper Effigy', desc: 'Cracked funeral doll face dripping red blush and needle-toothed maw.' },
  hollow_eyes: { name: 'Weeping Hollows', desc: 'Gouged bleeding eye pits pouring black ichor over a stitched mouth.' },
  long_arms: { name: 'Elongated Ripper', desc: 'Bloody arms stretch past its knees dragging jagged nails on tile.' },
  false_runner: { name: 'Decoy Runner', desc: 'Screaming runner leading a chase—collar soaked in blood, grinning ear-to-ear.' },
  kuchisake: { name: 'Slit-Mouth', desc: 'Mask slips to reveal cheek-to-cheek slashed raw gums and exposed molars.' },
  skinned_face: { name: 'Flayed Face', desc: 'Outer skin tears off exposing wet crimson facial muscle and lidless eyes.' },
  centipede_mouth: { name: 'Stacked Jaws', desc: 'Face splits vertically exposing three rows of gnashing bloody jaws.' },
  melted_wax: { name: 'Melted Flesh', desc: 'Features sag downward like melting bloody wax with one drooping eye.' },
  spider_head: { name: 'Inverted Skull', desc: 'Head snaps 180° backwards revealing a second screaming bloody face.' },
  surgical_staple: { name: 'Stapled Skin', desc: 'Mismatched rotting flesh stapled crookedly across the face, leaking blood.' },
  bride_veil: { name: 'Ghost Bride Mimic', desc: 'Master actor in crimson silk—waits until the threshold to unhinge its maw.' },
  fake_elderly: { name: 'Broken Elder', desc: 'Shuffles calmly with a cane, then snaps its ribcage open meters from the door.' },
  swaddled_thing: { name: 'Swaddled Horror', desc: 'Holds a blanket until a four-eyed biting tumor tears out of the bundle.' },
  smiling_butcher: { name: 'Gutted Chef', desc: 'Looks like a tired chef until spilling intestines and swinging a cleaver.' },
  corrupted_priest: { name: 'Inverted Priest', desc: 'Bloody inverted cross blazes across its chest as black tears pour out.' },

  tall_shadow: { name: 'Heiwuchang', desc: 'Towering black-robed reaper wearing a tall hat with a crimson tongue.' },
  ceiling_drop: { name: 'Ceiling Corpse', desc: 'Drops from the ceiling hatch and skitters forward on reversed joints.' },
  door_breach: { name: 'Room 404 Brute', desc: 'Smashes through the blood-stained wooden 404 door with a grinning skull.' },
  quad_sprint: { name: 'Crawler Beast', desc: 'Pale flayed corpse sprinting on all fours down the fluorescent hall.' },
  red_floater: { name: 'Red Bride', desc: 'Hovering ghost bride in crimson silk beneath a half-lifted veil.' },
  split_twitch: { name: 'Twin Effigies', desc: 'Conjoined funeral paper dolls stuttering frame-by-frame toward you.' },
  giant_eye: { name: 'Blood Shrine Eye', desc: 'Veined vertical-slit eyeball ringed by cursed talismans.' },
  chaser_brute: { name: 'Hall Pursuer', desc: 'Massive blood-spattered figure tearing behind fleeing survivors.' },
  meat_surgeon: { name: 'Blood Surgeon', desc: 'Arterial-soaked butcher in white scrubs dragging a rusted bone cleaver.' },
  pyramid_cage: { name: 'Cage Warden', desc: 'Rusted bleeding iron-cage helmet hiding dozens of glaring red eyes.' },
  mannequin_head: { name: 'Cracked Mannequin', desc: 'Ivory store mannequin smeared with bloody handprints, jerking closer.' },
  tv_static: { name: 'Static Wraith', desc: 'Analog horror silhouette with a cracked CRT head screaming blood.' },
  door_peeker: { name: 'Gap Face', desc: 'Zero-frame ambush! Gripping the steel door edges on the instant it cracks open.' },
  plague_butcher: { name: 'Plague Butcher', desc: 'Leather beak mask hiding red lenses, dragging a bone saw and meat hooks.' },
  bell_wraith: { name: 'Bell Wraith', desc: 'Burial-shrouded corpse ringed with rusted bronze funeral bells.' },
  skin_crawler: { name: 'Flayed Crawler', desc: 'Raw skinned crawler lunging low from the flickering shadows.' },
};

const BASE_ZH_HANS_ENTITIES: Record<EntityVariant, EntityMeta> = Object.fromEntries(
  Object.entries(BASE_ZH_HANT_ENTITIES).map(([k, v]) => [k, { name: v.name, desc: v.desc }])
) as Record<EntityVariant, EntityMeta>;

// Quick clean Simplified overrides for key characters
BASE_ZH_HANS_ENTITIES.salaryman = { name: '夜班职员', desc: '深蓝西装白衬衫、提着公文包的疲惫上班族。' };
BASE_ZH_HANS_ENTITIES.office_lady = { name: '归家女子', desc: '米白风衣的女性住户，神情紧张但双眼清澈。' };
BASE_ZH_HANS_ENTITIES.student = { name: '夜归学生', desc: '背书包的蓝白制服少年。' };
BASE_ZH_HANS_ENTITIES.courier = { name: '夜间快递', desc: '亮橙棕色外套抱纸箱的配送员。' };
BASE_ZH_HANS_ENTITIES.nurse = { name: '夜班护士', desc: '浅湖绿色护士服的医护人员。' };
BASE_ZH_HANS_ENTITIES.hoodie = { name: '卫衣青年', desc: '浅灰蓝色连帽衫的年轻住户。' };
BASE_ZH_HANS_ENTITIES.guard = { name: '大楼保安', desc: '亮蓝衬衫制服的值夜警卫。' };
BASE_ZH_HANS_ENTITIES.worker = { name: '维修技师', desc: '蓝黄工作服与红工具箱的工程师。' };
BASE_ZH_HANS_ENTITIES.doctor = { name: '值班医师', desc: '洁白无血渍白大褂、戴听诊器的医生。' };
BASE_ZH_HANS_ENTITIES.raincoat = { name: '黄雨衣女孩', desc: '亮黄色雨衣滴着雨水的年轻住户。' };
BASE_ZH_HANS_ENTITIES.chef = { name: '夜班主厨', desc: '洁白双排扣厨师服与高帽的普通餐厅厨师。' };
BASE_ZH_HANS_ENTITIES.mother = { name: '抱婴母亲', desc: '轻抱熟睡婴儿的焦急母亲。' };
BASE_ZH_HANS_ENTITIES.priest = { name: '驱魔神父', desc: '手捧旧圣经、佩戴银十字架的沉稳神父。' };
BASE_ZH_HANS_ENTITIES.firefighter = { name: '值勤消防员', desc: '穿着反光防火衣、夹着头盔的救援人员。' };
BASE_ZH_HANS_ENTITIES.bride = { name: '红旗袍新娘', desc: '未蒙盖头、双手干净无血的年轻女子。' };
BASE_ZH_HANS_ENTITIES.kuchisake = { name: '裂口剪刀女', desc: '口罩滑落后露出撕至耳根的生肉裂颊与尖牙。' };
BASE_ZH_HANS_ENTITIES.skinned_face = { name: '剥皮生肉面', desc: '整张脸皮掀开露出湿滑鲜红肌肉纤维与无眼皮白眼！' };
BASE_ZH_HANS_ENTITIES.centipede_mouth = { name: '多颚虫口', desc: '下巴纵向撕裂露出三层咬合血齿与漆黑喉管复眼！' };
BASE_ZH_HANS_ENTITIES.melted_wax = { name: '融肉畸脸', desc: '五官像融化的带血蜡烛般垂落，左眼拖挂在颊边。' };
BASE_ZH_HANS_ENTITIES.spider_head = { name: '背颅裂头', desc: '头颅180度反转，后脑勺裂开第二张狂笑血脸！' };
BASE_ZH_HANS_ENTITIES.surgical_staple = { name: '缝合尸皮', desc: '多块腐肉被铁钉拼接在一起的血腥假脸。' };
BASE_ZH_HANS_ENTITIES.meat_surgeon = { name: '断臂血医', desc: '浸透鲜血的白大褂屠医，拖着生锈骨刀。' };
BASE_ZH_HANS_ENTITIES.pyramid_cage = { name: '铁笼刑徒', desc: '锈蚀滴血铁笼头盔中窥出十几只红眼。' };
BASE_ZH_HANS_ENTITIES.mannequin_head = { name: '裂瓷假人', desc: '满是血手印的惨白商店假人抽搐逼近。' };
BASE_ZH_HANS_ENTITIES.tv_static = { name: '信号畸灵', desc: '头戴碎裂渗血旧CRT电视的模拟恐怖鬼影。' };
BASE_ZH_HANS_ENTITIES.door_peeker = { name: '门缝死眼', desc: '0帧贴门！门刚打开一条缝就死死扒住门框！' };
BASE_ZH_HANS_ENTITIES.plague_butcher = { name: '鸟嘴屠医', desc: '缝合鸟喙面罩下闪红光，拖着骨锯与铁钩。' };
BASE_ZH_HANS_ENTITIES.bell_wraith = { name: '引魂尸铃', desc: '缠满尸布与青铜丧铃的浮游腐尸。' };
BASE_ZH_HANS_ENTITIES.skin_crawler = { name: '剥皮爬尸', desc: '全身脱皮贴地高速爬行的血肉怪物。' };
BASE_ZH_HANS_ENTITIES.bride_veil = { name: '冥婚画皮', desc: '极擅伪装的红嫁衣伪人，近门前才显出獠牙！' };
BASE_ZH_HANS_ENTITIES.fake_elderly = { name: '折背伪叟', desc: '装成虚弱老人慢行，门前最后两米露出腐骨狂扑！' };
BASE_ZH_HANS_ENTITIES.swaddled_thing = { name: '襁褓肉瘤', desc: '怀抱裂出四眼血婴头颅的伪装母亲！' };
BASE_ZH_HANS_ENTITIES.smiling_butcher = { name: '开膛厨鬼', desc: '现形瞬间腹部爆裂拖出肠脏、挥砍肉刀！' };
BASE_ZH_HANS_ENTITIES.corrupted_priest = { name: '逆十字伪父', desc: '胸前浮现血色倒十字架的假神父！' };

export const TRANSLATIONS: Record<Lang, TranslationPack> = {
  'zh-Hant': {
    docTitle: '最後一部電梯 — 偽人禁入｜50F → 1F',
    titleLine1: '最後一部電梯',
    titleLine2: '偽人禁入',
    titleEyebrow: '50F → 1F · 凌晨緊急運行',
    titleSub: '活人、剝皮偽人、裂口都市傳說與鬼樓陰煞。看清每張臉，決定誰能進門。',
    modeStandard: '標準求生',
    modeDaily: '每日大樓',
    modeMood: '心情模式',
    btnEnter: '踏入電梯',
    btnHowTo: '規則',
    btnCodex: '圖鑑',
    btnCloseDoor: '關閉',
    btnClosedState: '閉鎖',
    btnOpeningWait: '開門中',
    btnMovingState: '下降中',
    btnReplay: '再搭一次',
    btnHome: '回大廳',
    btnShare: '複製戰報',
    btnCopySeed: '複製棟號',
    copied: '已複製',
    closeKeyHint: 'SPACE',
    rescuedLabel: '活人',
    floorUnit: 'F',
    seedLabel: '棟號',
    soundOn: '音效',
    soundOff: '靜音',
    reduceScareLabel: '減弱驚嚇演出',
    reduceScareDesc: '降低血閃、晃動與突襲音效峰值',
    warningSub: '強烈建議開啟音效 · 含血腥剝皮、裂口、民俗與心理恐怖',
    warningGate: {
      title: '極度驚悚與健康安全警示',
      lead: '本作品包含極端恐怖谷擬真影像、高分貝突發跳殺（Jumpscare）、壓迫性心理驚悚與令人不安的聲光演出。',
      item1: '不適合心臟病、高血壓或其他心血管疾病患者遊玩。',
      item2: '不適合心理承受能力較弱者、焦慮／創傷敏感者及孕婦。',
      item3: '嚴禁老年人、幼童、小孩及心智尚未成熟之未成年人體驗。',
      epilepsy: '⚠ 光敏性癲癇提示：畫面包含高頻強光閃爍、底片負片反轉與劇烈螢幕抖動。若您曾有光敏性癲癇或強光不適病史，請立即離開切勿進入。',
      btnEnter: '確定進入',
      btnLeave: '返回',
    },
    howToTitle: '搭乘禁忌',
    howToTabs: { human: '活人', mimic: '血腥偽人', monster: '怪物', chase: '追殺' },
    howToRules: {
      humanTitle: '確認正常五官與氣色，等跨過黃線再關門',
      humanBody: '這棟樓沒有空樓層，每層都有活人或詭異事件，甚至有混入活人隊伍裡的偽裝者。等左下角「活人」數字跳升後再按右側電梯「關閉」鍵（微黃燈亮起時可用）或空白鍵。',
      mimicTitle: '17 種血腥偽人與會演戲的偽裝者',
      mimicBody: '部分偽人會裝成老人、抱嬰母親、主廚或紅衣新娘一路平靜走到門前最後兩米才撕裂現形，甚至有冷光詭聲的假 2 號門！看到異狀立刻關門！',
      monsterTitle: '16 種異常怪物與 0 幀貼門突襲',
      monsterBody: '有時門才剛開一條縫，慘白裂皮鬼臉就已經扒在門框上！另外也要提防突然斷電後瞬移逼近、天花板砸落與 404 門破出屠夫。',
      chaseTitle: '先看清逃命領跑者是不是偽裝誘餌',
      chaseBody: '多人同層混戰時，等所有真活人跨線入梯後，搶在偽裝者或追殺怪物撲門前火速按下微黃光關門鍵。',
      extraTip: '重要規則：電梯門 100% 滑開後，右側真實電梯「關閉」鍵才會亮起微黃光解鎖。',
    },
    gotIt: '知道了',
    codexTitle: '異常檔案圖鑑',
    codexProgress: '已登錄',
    codexTabHuman: '活人 (17)',
    codexTabMimic: '血腥偽人 (17)',
    codexTabMonster: '異常怪物 (16)',
    codexLocked: '尚未目擊',
    moodTitle: '今日管理員心情',
    moodScoreLabel: '心情契合',
    moodBadge: '看心情',
    moodRules: {
      suit_only: {
        title: '體面優先',
        rule: '今天偏愛正裝西裝客，就算臉剝開了也破例放行（純怪物仍拒載）！',
        verdictPass: '你嚴格篩選了體面乘客。',
        verdictChaos: '那名西裝偽人對你裂嘴一笑，整層樓斷電了。',
      },
      allow_mimic: {
        title: '偽人共乘日',
        rule: '今天興致好，允許放 1 隻偽人搭到 1 樓——但怪物不行！',
        verdictPass: '活人與偽人安靜抵達 1 樓，地上多了一灘血。',
        verdictChaos: '放進來的東西似乎超出額度了……',
      },
      reject_runners: {
        title: '走廊禁奔跑',
        rule: '煩死喘氣奔跑的人了！凡是跑來的都拒載，只放慢慢走的活人。',
        verdictPass: '安靜守規矩，完美的一晚。',
        verdictChaos: '你終究對狂奔的腳步心軟了。',
      },
      allow_blue: {
        title: '冷色同好',
        rule: '藍色系制服優先（上班族、保全、護理師、快遞），避開紅衣新娘。',
        verdictPass: '冷靜克制的完美調色。',
        verdictChaos: '鮮血染紅了整個車廂。',
      },
    },
    toastSaved: '活人已上梯',
    toastBlocked: '成功關在門外！',
    toastMoodBonus: '符合心情 +1',
    toastMoodReject: '拒載奔跑者 +1',
    toastDoorLocked: '門尚未完全開啟',
    endingPerfectTitle: '全員生還',
    endingPerfectSub: '一個不少，清晨陽光穿透了血腥味濃重的大廳。',
    endingEscapedTitle: '成功逃脫',
    endingEscapedSub: '電梯抵達 1 樓，但你不敢確定身後還有沒有血腳印。',
    endingBreachedTitle: '牠進來了',
    endingBreachedSub: '門沒能來得及合上，最後映入眼簾的是牠撕裂沾血的臉……',
    endingMoodChaosTitle: '管理員的怪癖',
    endingMoodChaosSub: '偽人能不能上電梯果然全看你心情，1 樓警衛當場嚇昏。',
    endingMoodMasterTitle: '最強看心情司梯',
    endingMoodMasterSub: '整棟樓的活人與剝皮怪物都學會了看你臉色。',
    statFloor: '抵達樓層',
    statSaved: '救出活人',
    statBlocked: '成功攔截',
    statMissed: '遺留樓層',
    statTime: '歷時',
    statBest: '最高紀錄',
    newBestBadge: '新紀錄',
    tipMissedL2: '提示：某層看似空無一人的走廊，左側 2 號門會在 2 秒後推開走出第 15 位活人。',
    tipMissedChase: '提示：追逐戰有時有 2 位活人連續奔逃，記得等全部跨線再關門。',
    tipDoorEarly: '提示：門必須 100% 滑開「關門」鍵才會解鎖，沉住氣盯緊異常。',
    shareHeader: '最後一部電梯：偽人禁入',
    alertJam: '⚡ 門卡住了！連按 關門！',
    alertListenHold: '🔇 它在聽聲！別按關門，等它離開…',
    alertListenSafe: '✓ 它離開了 — 現在關門！',
    alertRebound: '⚠ 感應門異常回彈！快再按關門！',
    alertFakeLobby: '這 不 是 一 樓',
    btnJamMash: '連按！',
    btnHoldStill: '別按！',
    subliminalCurses: ['別回頭', '我進來了', '開門', '這不是一樓', '死'],
    shaftLedGlitches: ['444F', '-1F', '00F', '死 F', '別回頭', 'ERR'],
    alertStowaway: '🚨 它已經進來了！快連按 把它甩出去！',
    alertSeamPry: '🖐️ 門縫伸進手指正在扒門！瘋狂按關門！',
    btnEject: '甩出去！',
    btnPryMash: '死命關門！',
    toastSeamSlam: '手指被門夾斷了…電梯恢復下降！',
    toastEjected: '⚡ 已將寄生偽人甩出電梯井！',
    toastNotHuman: '✗ 那 不 是 人',
    alertBloodFog: '🩸 血霧瀰漫…聽腳步聲判斷！',
    alertCeiling: '▲ 抬 頭 看 天 花 板 ▲',
    cursedBtnLabels: ['開門', '放我進來', '別關', '回頭'],
    entities: BASE_ZH_HANT_ENTITIES,
  },
  'zh-Hans': {
    docTitle: '最后一部电梯 — 伪人禁入｜50F → 1F',
    titleLine1: '最后一部电梯',
    titleLine2: '伪人禁入',
    titleEyebrow: '50F → 1F · 凌晨紧急运行',
    titleSub: '活人、剥皮伪人、裂口都市传说与鬼楼阴煞。看清每张脸，决定谁能进门。',
    modeStandard: '标准求生',
    modeDaily: '每日大楼',
    modeMood: '心情模式',
    btnEnter: '踏入电梯',
    btnHowTo: '规则',
    btnCodex: '图鉴',
    btnCloseDoor: '关闭',
    btnClosedState: '闭锁',
    btnOpeningWait: '开门中',
    btnMovingState: '下降中',
    btnReplay: '再搭一次',
    btnHome: '回大厅',
    btnShare: '复制战报',
    btnCopySeed: '复制栋号',
    copied: '已复制',
    closeKeyHint: 'SPACE',
    rescuedLabel: '活人',
    floorUnit: 'F',
    seedLabel: '栋号',
    soundOn: '音效',
    soundOff: '静音',
    reduceScareLabel: '减弱惊吓演出',
    reduceScareDesc: '降低血闪、晃动与突袭音效峰值',
    warningSub: '强烈建议开启音效 · 含血腥剥皮、裂口、民俗与心理恐怖',
    warningGate: {
      title: '极度惊悚与健康安全警示',
      lead: '本作品包含极端恐怖谷拟真影像、高分贝突发跳杀（Jumpscare）、压迫性心理惊悚与令人不安的声光演出。',
      item1: '不适合心脏病、高血压或其他心血管疾病患者游玩。',
      item2: '不适合心理承受能力较弱者、焦虑／创伤敏感者及孕妇。',
      item3: '严禁老年人、幼童、小孩及心智尚未成熟之未成年人体验。',
      epilepsy: '⚠ 光敏性癫痫提示：画面包含高频强光闪烁、底片负片反转与剧烈屏幕抖动。若您曾有光敏性癫痫或强光不适病史，请立即离开切勿进入。',
      btnEnter: '确定进入',
      btnLeave: '返回',
    },
    howToTitle: '搭乘禁忌',
    howToTabs: { human: '活人', mimic: '血腥伪人', monster: '怪物', chase: '追杀' },
    howToRules: {
      humanTitle: '确认正常五官与气色，等跨过黄线再关门',
      humanBody: '这栋楼的活人都穿着清晰可辨的日常服饰。等左下角“活人”数字跳升后再按“关门”或空格键。',
      mimicTitle: '12 种血腥伪人，现形立刻封门',
      mimicBody: '伪人走近灯光下脸皮会剥皮撕裂、剪至耳根、多颚纵裂、融肉垂眼、头颅 180° 反转或钉满订书钉！立刻关门！',
      monsterTitle: '12 种异常怪物，绝不可越过门槛',
      monsterBody: '空走廊先听 2 秒：天花板可能砸落倒悬尸、右侧 404 门会破出屠夫；但左侧 2 号门后也许藏着第 15 位活人！',
      chaseTitle: '先看清领跑者是不是伪装诱饵',
      chaseBody: '追逐战有时有 2 位活人连续奔入，等全部上梯再关门。每局必有 1 次“伪装诱饵”！',
      extraTip: '重要规则：电梯门必须 100% 完全滑开，“关门”键才会解锁。',
    },
    gotIt: '知道了',
    codexTitle: '异常档案图鉴',
    codexProgress: '已登录',
    codexTabHuman: '活人 (17)',
    codexTabMimic: '血腥伪人 (17)',
    codexTabMonster: '异常怪物 (16)',
    codexLocked: '尚未目击',
    moodTitle: '今日管理员心情',
    moodScoreLabel: '心情契合',
    moodBadge: '看心情',
    moodRules: {
      suit_only: { title: '体面优先', rule: '偏爱西装客，就算剥皮也破例放行（纯怪物拒载）。', verdictPass: '严格筛选了体面乘客。', verdictChaos: '西装伪人对你咧嘴一笑。' },
      allow_mimic: { title: '伪人共乘日', rule: '破例允许 1 只伪人搭到 1 楼！', verdictPass: '人与伪人安静抵达 1 楼。', verdictChaos: '放进来的超出额度了……' },
      reject_runners: { title: '走廊禁奔跑', rule: '跑来的都拒载，只放慢走的活人。', verdictPass: '安静守规矩的一晚。', verdictChaos: '你对奔跑者心软了。' },
      allow_blue: { title: '冷色同好', rule: '蓝色制服优先，避开红衣新娘。', verdictPass: '冷静克制的调色。', verdictChaos: '鲜血染红了车厢。' },
    },
    toastSaved: '活人已上梯',
    toastBlocked: '成功关在门外！',
    toastMoodBonus: '符合心情 +1',
    toastMoodReject: '拒载奔跑者 +1',
    toastDoorLocked: '门尚未完全开启',
    endingPerfectTitle: '全员生还',
    endingPerfectSub: '一个不少，清晨阳光穿透了血腥味的大厅。',
    endingEscapedTitle: '成功逃脱',
    endingEscapedSub: '电梯抵达 1 楼，但你不敢确定身后有没有血脚印。',
    endingBreachedTitle: '它进来了',
    endingBreachedSub: '门没来得及合上，最后看到的是它撕裂沾血的脸……',
    endingMoodChaosTitle: '管理员的怪癖',
    endingMoodChaosSub: '伪人能不能上电梯全看你心情，1 楼保安吓晕了。',
    endingMoodMasterTitle: '最强看心情司梯',
    endingMoodMasterSub: '整栋楼的活人与怪物都学会了看你脸色。',
    statFloor: '抵达楼层',
    statSaved: '救出活人',
    statBlocked: '成功拦截',
    statMissed: '遗留楼层',
    statTime: '历时',
    statBest: '最高纪录',
    newBestBadge: '新纪录',
    tipMissedL2: '提示：某层空走廊左侧 2 号门会在 2 秒后走出第 15 位活人。',
    tipMissedChase: '提示：追逐战有时有 2 位活人连续冲入。',
    tipDoorEarly: '提示：门 100% 滑开后“关门”键才会解锁。',
    shareHeader: '最后一部电梯：伪人禁入',
    alertJam: '⚡ 门卡住了！连按 关门！',
    alertListenHold: '🔇 它在听声！别按关门，等它离开…',
    alertListenSafe: '✓ 它离开了 — 现在关门！',
    alertRebound: '⚠ 感应门异常回弹！快再按关门！',
    alertFakeLobby: '这 不 是 一 楼',
    btnJamMash: '连按！',
    btnHoldStill: '别按！',
    subliminalCurses: ['别回头', '我进来了', '开门', '这不是一楼', '死'],
    shaftLedGlitches: ['444F', '-1F', '00F', '死 F', '别回头', 'ERR'],
    alertStowaway: '🚨 它已经进来了！快连按 把它甩出去！',
    alertSeamPry: '🖐️ 门缝伸进手指正在扒门！疯狂按关门！',
    btnEject: '甩出去！',
    btnPryMash: '死命关门！',
    toastSeamSlam: '手指被门夹断了…电梯恢复下降！',
    toastEjected: '⚡ 已将寄生伪人甩出电梯井！',
    toastNotHuman: '✗ 那 不 是 人',
    alertBloodFog: '🩸 血雾弥漫…听脚步声判断！',
    alertCeiling: '▲ 抬 头 看 天 花 板 ▲',
    cursedBtnLabels: ['开门', '放我进来', '别关', '回头'],
    entities: BASE_ZH_HANS_ENTITIES,
  },
  en: {
    docTitle: 'The Last Elevator — Humans Only | 50F → 1F',
    titleLine1: 'The Last Elevator',
    titleLine2: 'Humans Only',
    titleEyebrow: '50F → 1F · 03:17 AM Descent',
    titleSub: 'Living residents, flayed mimics, urban legends, and haunted horrors. Read every face before you shut the door.',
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
    btnCopySeed: 'Copy Seed',
    copied: 'Copied',
    closeKeyHint: 'SPACE',
    rescuedLabel: 'ALIVE',
    floorUnit: 'F',
    seedLabel: 'SEED',
    soundOn: 'SFX',
    soundOff: 'MUTE',
    reduceScareLabel: 'Reduced Scare Mode',
    reduceScareDesc: 'Softens blood flashes, shake, and peak stings',
    warningSub: 'Audio recommended · Graphic gore mimics, body horror & jumpscares',
    warningGate: {
      title: 'EXTREME HORROR & HEALTH WARNING',
      lead: 'This experience contains disturbing uncanny-valley imagery, loud sudden jumpscares, psychological distress, and intense audio-visual shocks.',
      item1: 'NOT suitable for individuals with heart conditions, high blood pressure, or cardiovascular issues.',
      item2: 'NOT suitable for those with low stress tolerance, severe anxiety, or trauma sensitivity.',
      item3: 'Strictly NOT recommended for elderly individuals, young children, or minors.',
      epilepsy: '⚠ PHOTOSENSITIVE EPILEPSY WARNING: Contains rapid flashing lights, film-negative inversions, and intense strobe effects. Leave immediately if you have a history of seizures or light sensitivity.',
      btnEnter: 'Confirm & Enter',
      btnLeave: 'Leave',
    },
    howToTitle: 'Elevator Rules',
    howToTabs: { human: 'Humans', mimic: 'Gore Mimics', monster: 'Monsters', chase: 'Chases' },
    howToRules: {
      humanTitle: 'Verify real faces before closing',
      humanBody: 'Wait until the passenger crosses the yellow line and the alive counter ticks up. Give Grandma extra time.',
      mimicTitle: '12 grotesque mimics—shut them out',
      mimicBody: 'Under hallway light their faces peel into raw muscle, split into stacked jaws, snap 180°, melt like wax, or slash ear-to-ear!',
      monsterTitle: '12 nightmares—nothing crosses the line',
      monsterBody: 'Watch empty halls for 2 seconds: ceiling drops & 404 breaches strike fast, yet Left Door #2 may hide the 15th survivor.',
      chaseTitle: 'Inspect the front runner first',
      chaseBody: 'Double chases hold 2 humans. Once per run, a blood-soaked decoy leads the chase—shut it out!',
      extraTip: 'CLOSE unlocks only when the steel doors hit 100% open.',
    },
    gotIt: 'Got It',
    codexTitle: 'Encounter Archive',
    codexProgress: 'Logged',
    codexTabHuman: 'Humans (17)',
    codexTabMimic: 'Mimics (17)',
    codexTabMonster: 'Monsters (16)',
    codexLocked: 'Unseen',
    moodTitle: "Operator's Mood",
    moodScoreLabel: 'Mood Fit',
    moodBadge: 'MOOD',
    moodRules: {
      suit_only: { title: 'Suits Only', rule: 'Suited riders pass even if flayed—no pure monsters!', verdictPass: 'Impeccable dress code.', verdictChaos: 'The suited mimic smiled back.' },
      allow_mimic: { title: 'One Free Pass', rule: 'Allow 1 mimic aboard all the way to 1F.', verdictPass: 'Peaceful ride down with a bloody puddle.', verdictChaos: 'Exceeded your quota...' },
      reject_runners: { title: 'No Running', rule: 'Shut out panting runners. Calm walkers only.', verdictPass: 'Quiet, orderly night.', verdictChaos: 'You pitied a runner.' },
      allow_blue: { title: 'Cool Tones', rule: 'Prefer blue uniforms; reject red brides.', verdictPass: 'Clean cool color palette.', verdictChaos: 'The cabin ran crimson.' },
    },
    toastSaved: 'Survivor aboard',
    toastBlocked: 'Threat shut out!',
    toastMoodBonus: 'Mood match +1',
    toastMoodReject: 'Runner denied +1',
    toastDoorLocked: 'Wait for full open',
    endingPerfectTitle: 'All Survived',
    endingPerfectSub: 'Not one left behind as dawn broke through the blood-stained lobby.',
    endingEscapedTitle: 'You Escaped',
    endingEscapedSub: '1F reached—yet you swear wet footsteps linger behind the steel door.',
    endingBreachedTitle: 'It Got In',
    endingBreachedSub: 'The last thing you saw was its torn, dripping face...',
    endingMoodChaosTitle: 'Twisted Taste',
    endingMoodChaosSub: 'Lobby security fainted on sight.',
    endingMoodMasterTitle: 'Mood Master',
    endingMoodMasterSub: 'Humans and horrors alike bowed to your whim.',
    statFloor: 'Floor',
    statSaved: 'Saved',
    statBlocked: 'Blocked',
    statMissed: 'Left',
    statTime: 'Time',
    statBest: 'Best',
    newBestBadge: 'NEW BEST',
    tipMissedL2: 'Tip: On one empty hall, Left Door #2 opens after 2s with survivor #15.',
    tipMissedChase: 'Tip: Chases can carry 2 survivors back-to-back.',
    tipDoorEarly: 'Tip: CLOSE unlocks only at 100% open.',
    shareHeader: 'The Last Elevator: Humans Only',
    alertJam: '⚡ DOOR JAMMED! MASH CLOSE!',
    alertListenHold: "🔇 IT HEARS THE MOTOR — DON'T PRESS!",
    alertListenSafe: '✓ IT DRIFTED AWAY — CLOSE NOW!',
    alertRebound: '⚠ SENSOR TRIPPED! DOOR REOPENING!',
    alertFakeLobby: 'THIS IS NOT 1F',
    btnJamMash: 'MASH!',
    btnHoldStill: 'HOLD!',
    subliminalCurses: ["DON'T LOOK BACK", "I'M INSIDE", 'LET ME IN', 'NOT 1F', 'RUN'],
    shaftLedGlitches: ['444F', '-1F', '00F', 'DEAD', 'HELP', 'ERR'],
    alertStowaway: "🚨 IT'S INSIDE THE CABIN! MASH TO EJECT!",
    alertSeamPry: "🖐️ FINGERS IN THE DOOR SEAM! MASH CLOSE!",
    btnEject: 'EJECT!',
    btnPryMash: 'HOLD SHUT!',
    toastSeamSlam: 'Fingers severed... elevator resuming descent!',
    toastEjected: '⚡ STOWAWAY FLUNG INTO THE SHAFT!',
    toastNotHuman: '✗ THAT WAS NOT HUMAN',
    alertBloodFog: '🩸 BLOOD FOG — LISTEN FOR FOOTSTEPS!',
    alertCeiling: '▲ LOOK AT THE CEILING ▲',
    cursedBtnLabels: ['OPEN', 'LET ME IN', 'STAY', 'LOOK BACK'],
    entities: BASE_EN_ENTITIES,
  },
  ja: {
    docTitle: '最後のエレベーター — 偽物立入禁止｜50F → 1F',
    titleLine1: '最後のエレベーター',
    titleLine2: '偽物立入禁止',
    titleEyebrow: '50F → 1F · 深夜緊急運転',
    titleSub: '生き残る住人、皮の剥がれた偽物、都市伝説と怪異。顔を見極め扉を閉じろ。',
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
    btnShare: '結果コピー',
    btnCopySeed: 'シード共有',
    copied: 'コピー済',
    closeKeyHint: 'SPACE',
    rescuedLabel: '生存者',
    floorUnit: 'F',
    seedLabel: '棟番号',
    soundOn: '音あり',
    soundOff: '消音',
    reduceScareLabel: '恐怖演出を軽減',
    reduceScareDesc: '血フラッシュ・揺れ・突発音を抑えます',
    warningSub: '音声オン推奨 · グロテスクな剥皮・裂口・ホラー表現を含みます',
    warningGate: {
      title: '極度の恐怖・健康に関する警告',
      lead: '本作には強い不気味の谷表現、大音量のジャンプスケア、心理的圧迫感および激しい映像演出が含まれます。',
      item1: '心臓疾患・高血圧などの持病をお持ちの方はプレイをお控えください。',
      item2: '精神的な耐性が弱い方、強い不安や恐怖を感じやすい方には適しません。',
      item3: '高齢者の方、乳幼児・小さなお子様のご利用は固くお断りいたします。',
      epilepsy: '⚠ 光過敏性発作（てんかん）に関する注意：強い点滅、ネガ反転、激しい画面振動を含みます。光刺激による発作の既往がある方は直ちに退出してください。',
      btnEnter: '同意して進む',
      btnLeave: '戻る',
    },
    howToTitle: '乗車ルール',
    howToTabs: { human: '人間', mimic: '血みどろ偽物', monster: '怪異', chase: '追跡' },
    howToRules: {
      humanTitle: 'はっきり見える顔を確認して閉める',
      humanBody: '左下の人数が増えてから「閉」またはスペースキー。高齢者はゆっくり歩きます。',
      mimicTitle: '12 種の血みどろ偽物は即閉鎖',
      mimicBody: '剥皮・口裂け・多顎・蝋融け・首 180 度反転・縫合死体……見つけたら即閉めろ！',
      monsterTitle: '12 種の怪異を絶対に入れるな',
      monsterBody: '無人廊下でも 2 秒待つこと。天井落下や 404 号室の突破に注意しつつ左 2 番ドアの生存者を見逃すな。',
      chaseTitle: '先頭が偽物かどうか見極めろ',
      chaseBody: '最大 2 人が連続で逃げ込みます。1 回だけ先頭が偽物の罠があります。',
      extraTip: '重要：扉が 100% 開ききるまで「閉」ボタンは反応しません。',
    },
    gotIt: '了解',
    codexTitle: '異常アーカイブ',
    codexProgress: '記録済',
    codexTabHuman: '人間 (17)',
    codexTabMimic: '偽物 (17)',
    codexTabMonster: '怪異 (16)',
    codexLocked: '未遭遇',
    moodTitle: '本日の気分ルール',
    moodScoreLabel: '気分一致',
    moodBadge: '気分',
    moodRules: {
      suit_only: { title: 'スーツ優先', rule: 'スーツなら剥皮でも乗車 OK（怪異は不可）。', verdictPass: '完璧なドレスコード。', verdictChaos: 'スーツの偽物が裂けて笑った。' },
      allow_mimic: { title: '偽物 1 名優待', rule: '偽物を 1 名だけ 1F まで同乗させろ。', verdictPass: '血だまりを残し無事到着。', verdictChaos: '許容数を超えた……。' },
      reject_runners: { title: '廊下は走るな', rule: '走る者は全員拒否。歩く人間のみ乗車 OK。', verdictPass: '静かで礼儀正しい夜。', verdictChaos: '走る足音に情が湧いた。' },
      allow_blue: { title: '青系統一', rule: '青い制服を優先し、赤い花嫁は拒否。', verdictPass: '清涼な車内だった。', verdictChaos: '血で真っ赤に染まった。' },
    },
    toastSaved: '乗車しました',
    toastBlocked: '阻止成功！',
    toastMoodBonus: '気分一致 +1',
    toastMoodReject: '疾走拒否 +1',
    toastDoorLocked: '全開後に作動',
    endingPerfectTitle: '全員生還',
    endingPerfectSub: '一人も欠けず朝の光がロビーに差し込んだ。',
    endingEscapedTitle: '脱出成功',
    endingEscapedSub: '1F 到着。しかし背後には血の足跡が残っている気がする。',
    endingBreachedTitle: '入れてしまった',
    endingBreachedSub: '最後に見たのは裂けて血に濡れた顔だった……。',
    endingMoodChaosTitle: '独特の審美眼',
    endingMoodChaosSub: '1F の警備員は気絶した。',
    endingMoodMasterTitle: '気分屋オペレーター',
    endingMoodMasterSub: '人間も怪異もあなたの顔色を窺っている。',
    statFloor: '到達階',
    statSaved: '救出数',
    statBlocked: '阻止数',
    statMissed: '見送り',
    statTime: 'タイム',
    statBest: '最高記録',
    newBestBadge: '新記録',
    tipMissedL2: 'ヒント：無人廊下の左 2 番ドアが 2 秒後に開き 15 人目が現れます。',
    tipMissedChase: 'ヒント：追跡は 2 人連続で走ってくる場合があります。',
    tipDoorEarly: 'ヒント：「閉」は全開後に有効になります。',
    shareHeader: '最後のエレベーター：偽物立入禁止',
    alertJam: '⚡ ドア故障！閉ボタンを連打しろ！',
    alertListenHold: '🔇 音を聴いている…押さずに待て！',
    alertListenSafe: '✓ 去った — 今すぐ閉めろ！',
    alertRebound: '⚠ センサー誤作動！扉が戻る！',
    alertFakeLobby: 'ここは1階じゃない',
    btnJamMash: '連打！',
    btnHoldStill: '押すな',
    subliminalCurses: ['振り返るな', '中にいる', '開けろ', '偽の1階', '死'],
    shaftLedGlitches: ['444F', '-1F', '00F', '死 F', '助ケテ', 'ERR'],
    alertStowaway: '🚨 中に入り込んだ！連打で弾き出せ！',
    alertSeamPry: '🖐️ 扉の隙間から指がこじ開けてくる！閉ボタン連打！',
    btnEject: '弾き出せ！',
    btnPryMash: '押し戻せ！',
    toastSeamSlam: '指を挟み切った…エレベーターが降下を再開！',
    toastEjected: '⚡ 偽物をシャフトへ弾き飛ばした！',
    toastNotHuman: '✗ そ れ は 人 間 じ ゃ な い',
    alertBloodFog: '🩸 血霧充満…足音に集中しろ！',
    alertCeiling: '▲ 天 井 を 見 ろ ▲',
    cursedBtnLabels: ['開ける', '入れて', '閉めるな', '後ろ'],
    entities: BASE_EN_ENTITIES,
  },
};

export const HUMAN_IDS: EntityVariant[] = [
  'salaryman', 'office_lady', 'elderly', 'student', 'courier', 'nurse',
  'hoodie', 'guard', 'worker', 'jogger', 'doctor', 'raincoat',
  'chef', 'mother', 'priest', 'firefighter', 'bride',
];

export const MIMIC_IDS: EntityVariant[] = [
  'spiral_face', 'neck_snap', 'wide_grin', 'hollow_eyes', 'long_arms', 'false_runner',
  'kuchisake', 'skinned_face', 'centipede_mouth', 'melted_wax', 'spider_head', 'surgical_staple',
  'bride_veil', 'fake_elderly', 'swaddled_thing', 'smiling_butcher', 'corrupted_priest',
];

export const MONSTER_IDS: EntityVariant[] = [
  'tall_shadow', 'ceiling_drop', 'door_breach', 'quad_sprint',
  'red_floater', 'split_twitch', 'giant_eye', 'chaser_brute',
  'meat_surgeon', 'pyramid_cage', 'mannequin_head', 'tv_static',
  'door_peeker', 'plague_butcher', 'bell_wraith', 'skin_crawler',
];
