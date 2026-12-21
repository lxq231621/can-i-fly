// Region-by-region reference data. Status order is used only to surface the
// stricter endpoint; every explanation links back to the relevant authority.
const REGIONS = {
  tw: { label: '台湾 · 桃园', ad: '桃园出发：检查液体分装袋与充电宝随身收纳', source: '台湾航空警察局', url: 'https://www.apb.npa.gov.tw/menuDoc/19180#page=3' },
  jp: { label: '日本 · 成田 / 羽田', ad: '日本出行：确认充电宝数量与机上使用限制', source: '日本国土交通省', url: 'https://www.mlit.go.jp/koku/koku_fr2_000007.html', powerUrl: 'https://www.mlit.go.jp/koku/content/001998101.pdf' },
  us: { label: '美国 · TSA', ad: '美国出行：出发前查看 TSA 行李清单', source: 'TSA', url: 'https://www.tsa.gov/travel/security-screening/whatcanibring/all-list', extraUrl: 'https://www.faa.gov/hazmat/packsafe' },
  eu: { label: '欧盟 · EC', ad: '欧洲出行：按机场确认随身液体安检要求', source: '欧盟委员会', url: 'https://transport.ec.europa.eu/transport-modes/air/aviation-security/information-air-travellers_en' },
  uk: { label: '英国 · GOV.UK', ad: '英国出行：核对出发机场当前液体规定', source: 'GOV.UK', url: 'https://www.gov.uk/hand-luggage-restrictions' }
};
// Destination entry rules are kept separate from airport security rules:
// customs and quarantine apply on arrival, while security applies at departure.
const ENTRY_RULES = {
  tw: [
    { id:'tw-meat', title:'肉类及含肉制品', brief:'肉干、香肠、含肉月饼和飞机餐剩肉都不要带入。', tag:'严禁', detail:'肉干、香肠、含肉月饼及飞机餐剩肉均可能禁止入境。来自非洲猪瘟疫区初犯罚 NT$200,000；三年内再犯可罚 NT$1,000,000。', sources:[['台湾动植物防疫检疫署', 'https://www.aphia.gov.tw/ws.php?id=18067'],['台湾海关：肉类制品规定','https://web.customs.gov.tw/en/singlehtml/3457?cntId=cus16_178818_3457']] },
    { id:'tw-vape', title:'电子烟与加热烟', brief:'一次性烟、烟弹、无尼古丁烟油和加热烟均属限制范围。', tag:'严禁', detail:'电子烟器具、烟油（含无尼古丁产品）及加热烟草制品受输入禁令限制；相关违法处罚依产品类别及情节，可能为 NT$50,000–5,000,000。', sources:[['台湾海关：电子烟输入规定','https://web.customs.gov.tw/en/singlehtml/3457?cntId=cus16_175758_3457'],['台湾海关：加热烟草及处罚','https://web.customs.gov.tw/taichung/singlehtml/368?cntId=e9e7d9cfb1e345de84fad7f58921583e']] },
    { id:'tw-thc', title:'大麻 / THC 制品', brief:'软糖、巧克力、烟油等含 THC 制品切勿携带。', tag:'严禁', detail:'含大麻或 THC 的软糖、巧克力、烟油等制品可能属于管制毒品；含 THC 超过 10 ppm 的产品亦可能违法，切勿携带。', sources:[['台湾海关：大麻及 THC 规定','https://web.customs.gov.tw/taipei/singlehtml/3392?cntId=cus2_3392_3392_1342'],['台湾财政部：THC 管制说明','https://www.mof.gov.tw/singlehtml/384fb3077bb349ea973e7fc6f13b6974?cntId=a0cd9cf42ca24ec2867dc01e9b50704a']] },
    { id:'tw-medicine', title:'处方药与管制药', brief:'常规自用无证明限 2 个月；持处方最多 6 个月。', tag:'限量', detail:'一般自用药无证明最多 2 个月；持医生处方最多 6 个月。管制药需原包装、处方及医生证明（中文或英文），并遵守药品类别的额外许可规定。', sources:[['台湾海关：旅客携带药品','https://web.customs.gov.tw/keelung/singlehtml/f69b489039b44491b349c631480407d4?cntId=004648862adf43f3bb9f16660b4b05f7']] }
  ],
  jp: [
    { id:'jp-meat', title:'肉类及肉制品', brief:'火腿、肉干即使真空包装，也须满足检疫要求。', tag:'严禁 / 需证', detail:'火腿、肉干等生鲜、熟制或真空包装肉制品通常须有政府检疫证明并接受检查；没有所需证明不得携入，违法最高可处 300 万日元罚款或 3 年监禁。飞机餐剩肉也不要带下机。', sources:[['日本农林水产省：肉类检疫','https://www.maff.go.jp/aqs/english/product/import.html'],['日本农林水产省：旅客常见问题','https://www.maff.go.jp/e/policies/ap_health/animal/240904.html']] },
    { id:'jp-plants', title:'新鲜蔬果、植物与泥土', brief:'泥土禁止；多种蔬果和植物需要检疫证明。', tag:'需检疫 / 禁止', detail:'多种植物和新鲜农产品须有出口国植物检疫证明并接受检查；泥土禁止携入。没有符合要求的证明，物品可能被销毁或依法处理。', sources:[['日本植物防疫所：入境植物检疫','https://www.maff.go.jp/pps/j/pqaqinfo_en.html']] },
    { id:'jp-medicine', title:'处方药与违禁药', brief:'普通处方药限 1 个月；Adderall 禁止入境。', tag:'严格限量', detail:'普通处方药通常限 1 个月用量；超量须提前申请进口确认（Yunyu Kakunin-sho）。Adderall 等含安非他命成分药物禁止入境；Vyvanse / lisdexamfetamine 不应按 Adderall 一概处理，须依药品成分和许可要求事先向日本主管部门确认。', sources:[['日本厚生劳动省：个人进口药品','https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/iyakuhin/kojinyunyu/topics/tp010401-1_00001.html'],['日本麻醉药品管制部门：旅客申请','https://www.ncd.mhlw.go.jp/en/application2.html']] },
    { id:'jp-nicotine', title:'含尼古丁电子烟液', brief:'1 个月自用量：约 120 ml 烟液或 60 个烟弹。', tag:'限量', detail:'含尼古丁烟液按药品规则管理。自用免许可通常为 1 个月用量，上限约 120 ml 烟液或 60 个烟弹；不同规格和剂型请按日本厚生劳动省当前口径确认。', sources:[['日本厚生劳动省：个人携带药品问答','https://www.mhlw.go.jp/content/001601148.pdf']] }
  ],
  uk: [
    { id:'uk-meat-dairy', title:'肉类与奶制品', brief:'肉奶禁限随来源地和疫病公告变化；北爱尔兰另有规则。', tag:'按来源地限制', detail:'进入大不列颠（英格兰、苏格兰、威尔士）时，GOV.UK 按来源地和动物疫病公告动态限制：来自欧盟等地区的多数肉类及全部乳制品当前受限；来自欧盟以外多数国家的肉类、肉制品和奶制品禁止入境。婴儿奶粉或特殊医疗食品在未开封、无需冷藏等条件下每人限 2 kg。北爱尔兰规则不同，出发前请重新核对当前清单。', sources:[['GOV.UK：肉类、乳制品及鱼类','https://www.gov.uk/bringing-food-into-great-britain/meat-dairy-fish-animal-products']] },
    { id:'uk-fish', title:'鱼类与海鲜', brief:'鱼类及海鲜每人合计最多 20 kg；鲜鱼需去内脏。', tag:'限量', detail:'大不列颠入境个人携带的鱼类通常每人合计最多 20 kg；品种、加工方式、来源地和保护物种另有规定。', sources:[['GOV.UK：肉类、乳制品及鱼类','https://www.gov.uk/bringing-food-into-great-britain/meat-dairy-fish-animal-products']] }
  ],
  us: [
    { id:'us-agriculture', title:'农产品、肉类与植物', brief:'肉类、果蔬、植物、种子等均须申报，能否入境看来源地。', tag:'必须申报', detail:'入境美国须申报携带的农产品，包括肉类、新鲜果蔬、植物、种子、泥土及动植物制品。能否入境依来源国、品种和检疫状态判断；申报后交由 CBP 农业人员检查。', sources:[['美国海关 CBP：食品与农产品','https://www.help.cbp.gov/s/article/Article-1470?language=en_US'],['美国海关 CBP：旅客申报要求','https://www.help.cbp.gov/s/article/Article-1277']] }
  ],
  eu: [
    { id:'eu-animal', title:'肉类与奶制品', brief:'从欧盟以外地区入境，肉类及乳制品通常不可带。', tag:'按来源地限制', detail:'从欧盟以外国家进入欧盟，个人行李通常不得携带肉类或乳制品；欧盟内部旅行及特殊地区有不同规定，疫病期间也可能临时收紧。', sources:[['欧盟委员会：个人携带动物源性食品','https://food.ec.europa.eu/animals/animal-products-movements/personal-imports_en']] },
    { id:'eu-plants', title:'动植物与植物制品', brief:'多种植物、种子、果蔬须有植物检疫证明。', tag:'需核对检疫', detail:'从欧盟以外地区入境时，植物、种子、水果、蔬菜等通常须附植物检疫证书；菠萝、椰子、榴莲、香蕉、椰枣等有例外。动物源性食品则按欧盟及抵达国的检疫规定执行。', sources:[['欧盟委员会：旅客行李植物检疫','https://food.ec.europa.eu/plants/plant-health-and-biosecurity/plant-health-rules_en'],['欧盟委员会：个人携带动物源性食品','https://food.ec.europa.eu/animals/animal-products-movements/personal-imports_en']] }
  ]
};
// Airport security differences are listed for both endpoints. The destination
// column is explicitly labelled as a reference for a return flight.
const SECURITY_RULES = {
  tw: {
    sources:[['台湾航空警察局：剪刀安检标准','https://www.apb.npa.gov.tw/menuDoc/19180#page=18'],['台湾民航局：充电宝新规','https://www.caa.gov.tw/NewsPublish-Content.aspx?a=381&lang=1&ngid=1&nid=2547&sed=2026%2F04%2F10&ssd=2025%2F04%2F10'],['台湾交通部：危险物品携带规则','https://www.motc.gov.tw/ch/app/data/view?id=14&module=news&serno=7bd04630-67ff-41f0-b6f7-e6de0e32b0d3']],
    lines:['小剪刀刃长（自支点量起）≤6 cm 可随身；超过 6 cm 须托运。','充电宝不可托运；2026-04-08 起每人最多 2 个，飞行中不得使用或充电。','普通打火机限 1 个，须随身携带；不可托运。']
  },
  jp: {
    sources:[['日本国土交通省：充电宝规则','https://www.mlit.go.jp/koku/content/001998101.pdf'],['成田机场：安检物品说明','https://www.narita-airport.jp/en/airportguide/security/master-sheet/'],['全日空：剪刀等物品例外','https://ana-support.my.site.com/jajp/s/article/answers577ja'],['日本国土交通省：危险品规则','https://www.mlit.go.jp/koku/koku_fr2_000007.html']],
    lines:['剪刀等可能被判为凶器的刀剪原则上不要放随身包，托运更稳妥；日本航司对部分短刃、钝头小剪刀有例外，须按实际机场与航司确认。','充电宝不可托运；2026-04-24 起每人最多 2 个（每个不超过 160 Wh），须放在身边、不可置于头顶行李架；机上不可充电，也不要用它给设备充电。','普通打火机通常限 1 个随身携带；具体按航司和机场规定。']
  },
  us: {
    sources:[['TSA：剪刀','https://www.tsa.gov/travel/security-screening/whatcanibring/items/scissors'],['TSA：粉末','https://www.tsa.gov/travel/security-screening/whatcanibring/items/powders'],['TSA：液体规则','https://www.tsa.gov/travel/security-screening/whatcanibring/all-list']],
    lines:['剪刀从支点量起刃长短于 4 英寸（约 10 cm）可随身；更长应托运。','干粉超过 12 oz（约 350 ml）应单独放入安检筐，可能需要开罐检查。','随身液体单瓶不超过 3.4 oz（100 ml），并按 TSA 要求装袋。']
  },
  uk: {
    sources:[['GOV.UK：机场液体限制','https://www.gov.uk/hand-luggage-restrictions/liquids'],['GOV.UK：个人物品与剪刀','https://www.gov.uk/hand-luggage-restrictions/personal-items']],
    lines:['多数机场随身液体单瓶仍不超过 100 ml；部分机场可允许不超过 2 L。出发、转机及返程机场规则可能不同，逐个核对。','刃长不超过 6 cm 的小剪刀可随身；更长的剪刀不可随身。','普通打火机按英国规定贴身携带，不能放进手提或托运行李。']
  },
  eu: {
    sources:[['欧盟委员会：旅客安检与液体','https://transport.ec.europa.eu/transport-modes/air/aviation-security/information-air-travellers_en'],['欧盟 Your Europe：行李限制','https://europa.eu/youreurope/citizens/travel/carry/luggage-restrictions/index_en.htm']],
    lines:['可能被用作武器的尖锐或带刃物品（例如较大的刀、剪刀）不得带入客舱；符合条件的小型剪刀依出发机场规定。','随身液体单瓶不超过 100 ml，装入容量不超过 1 L 的透明可封袋；免税液体须保持安检密封袋及收据完整。','具体安检以出发机场和承运航司要求为准。']
  }
};
const STATUS = { yes: 0, limit: 1, no: 2 };
const ITEMS = [
  { id:'pepper', name:'防狼喷雾', tw:['no','no','刺激性防身喷雾属于禁止携带物品。'], jp:['no','no','日本将防身喷雾列为不可运输物品。'], us:['no','limit','不可随身；FAA 对符合条件的小型防身喷雾有托运限制，且须确认航司接受。'], eu:['no','limit','禁止放入客舱；托运是否接受需按危险品规定及承运航司确认。'], uk:['no','no','可能涉及武器管制，建议不要携带。'] },
  { id:'torch', name:'防风 / 蓝焰打火机', tw:['no','no','喷射式或蓝焰打火机及燃料禁止携带。'], jp:['no','no','喷射式打火机不允许作为旅客行李运输。'], us:['no','no','喷射式打火机和燃料禁止随身与托运。'], eu:['no','no','喷射式打火机及燃料不应装入行李。'], uk:['no','no','喷射式打火机与燃料禁止携带。'] },
  { id:'knife', name:'折叠刀', tw:['no','yes','刀具禁止随身；妥善包裹后按航司要求托运。'], jp:['no','yes','刀具不可随身，须妥善包装托运。'], us:['no','yes','刀具禁止随身；刀刃应妥善包裹后托运。'], eu:['no','yes','尖锐刀具不可带入客舱，放入托运行李。'], uk:['no','yes','刀具禁止随身，可按规定托运。'] },
  { id:'scissors', name:'小剪刀', tw:['limit','yes','短刃剪刀可能获准随身，现场检查仍可能要求托运。'], jp:['limit','yes','是否放行会按剪刀尺寸与现场判断处理，托运更稳妥。'], us:['limit','yes','刃长不足 4 英寸（约 10 cm）的剪刀可随身；刀尖须有保护。'], eu:['limit','yes','剪刀刃长不超过 6 cm 通常可随身；更长应托运。'], uk:['limit','yes','刀刃不超过 6 cm 的小剪刀可随身；更长应托运。'] },
  { id:'powerbank', name:'充电宝', tw:['limit','no','必须随身、不可托运；容量和数量请按航司规定核对。'], jp:['limit','no','不可托运；2026-04-24 起每人最多携带 2 个充电宝，机上不得使用或充电，勿放头顶行李架。'], us:['limit','no','备用锂电池和充电宝须随身；容量超过 100 Wh 通常需航司批准。'], eu:['limit','no','备用锂电池须随身；通常 100 Wh 以下可带，100–160 Wh 需航司批准。'], uk:['limit','no','必须随身且不可托运；核对 Wh、数量及航司最新限制。'] },
  { id:'lighter', name:'普通打火机', tw:['limit','no','通常限随身携带 1 个；禁止放入托运行李。'], jp:['limit','no','通常限随身携带 1 个；不得托运，按航司要求携带。'], us:['limit','no','普通打火机通常可随身携带 1 个；托运通常禁止。'], eu:['limit','no','普通打火机的数量及携带方式受航司限制；不可托运。'], uk:['limit','no','最多 1 个，须按英国规定贴身携带并放入液体袋；禁止托运。'] },
  { id:'fan', name:'充电小风扇', tw:['limit','limit','含锂电池时建议随身；拆卸电池不可托运，核对电池容量。'], jp:['limit','limit','内置电池设备可按容量及设备条件运输；为避免电池风险建议随身。'], us:['limit','limit','含锂电池设备优先随身；托运时须防止意外启动并遵守电池限制。'], eu:['limit','limit','锂电设备通常建议随身；托运条件取决于电池是否可拆及容量。'], uk:['limit','limit','含锂电池设备建议随身；托运按电池规则和航司要求确认。'] },
  { id:'liquid', name:'液体 / 香水', tw:['limit','yes','随身单件容器通常不超过 100 ml；托运仍须遵守危险品规则。'], jp:['limit','yes','国际航班随身容器不超过 100 ml 并按要求装袋；托运按航空危险品限量。'], us:['limit','yes','随身遵循 3-1-1：单件不超过 3.4 oz（100 ml），放入一夸脱透明袋。'], eu:['limit','yes','随身单件容器不超过 100 ml，放入不超过 1 L 的透明可封袋。'], uk:['limit','yes','英国各机场规则可能不同；出发前确认机场当前液体容量要求。'] },
  { id:'spray', name:'防晒 / 发胶喷雾', tw:['limit','limit','随身按液体规则；托运须符合单瓶、总量及防误喷限制。'], jp:['limit','limit','化妆品喷雾每瓶不超过 0.5 L，个人总量不超过 2 L；喷阀须保护。'], us:['limit','limit','随身单件不超过 100 ml；托运受 FAA 单瓶及总量限制，喷阀须保护。'], eu:['limit','limit','随身按 100 ml 液体规则；托运气雾剂须符合危险品限量。'], uk:['limit','limit','随身按出发机场规则；托运喷雾须符合危险品限量并防止误喷。'] },
  { id:'spread', name:'花生酱 / 蜂蜜', tw:['limit','yes','膏状、酱状食品按液体类处理，随身遵守 100 ml 规则。'], jp:['limit','yes','膏状食品按液体规则检查，较大容器请托运。'], us:['limit','yes','TSA 将花生酱等可涂抹食品按液体/凝胶处理，随身容器限 3.4 oz。'], eu:['limit','yes','蜂蜜等液态或半流质食品受随身液体限制。'], uk:['limit','yes','酱、膏及蜂蜜通常按液体规则处理；以出发机场要求为准。'] },
  { id:'powder', name:'粉末：抹茶 / 咖啡粉', tw:['yes','yes','一般可携带；包装完整并预留安检检查时间。'], jp:['yes','yes','通常可携带；数量或包装异常时可能接受额外检查。'], us:['limit','yes','随身超过 12 oz（约 350 ml）可能需额外筛查；建议放入托运行李。'], eu:['yes','yes','一般可携带；可能接受安检人员进一步检查。'], uk:['yes','yes','一般可携带；可能接受额外检查。'] },
  { id:'medicine', name:'处方液体药', tw:['limit','yes','医疗必需液体可能有例外；带处方/证明并主动向安检说明。'], jp:['limit','yes','必要药品可能适用例外；携带处方或证明并提前确认。'], us:['limit','yes','医疗必需液体可申请超过 3.4 oz 的例外，需向 TSA 声明并单独筛查。'], eu:['limit','yes','旅途中需要的药品可有液体限制例外，需向安检人员说明。'], uk:['limit','yes','必要药品可有例外，建议带证明并向出发机场确认。'] },
  { id:'nailclipper', name:'指甲刀', tw:['yes','yes','通常可携带；带锉刀或尖锐附件的款式可能被额外检查。'], jp:['yes','yes','通常可携带；有尖锐附件或组合刀具时规则不同。'], us:['yes','yes','TSA 通常允许随身和托运；安检人员可作最终判断。'], eu:['yes','yes','普通指甲刀通常可携带；尖锐工具款请谨慎处理。'], uk:['yes','yes','普通指甲刀通常可携带；带刀片的组合工具另有规定。'] },
  { id:'razor', name:'一次性剃须刀', tw:['yes','yes','带固定保护刀片的一次性剃须刀通常可随身。'], jp:['yes','yes','一次性剃须刀通常可携带；裸露刀片禁止随身。'], us:['yes','yes','一次性剃须刀可随身或托运；替换式裸刀片不可随身。'], eu:['limit','yes','刀片是否可拆卸会影响随身判定；托运更稳妥。'], uk:['yes','yes','一次性剃须刀通常可随身；裸露刀片禁止随身。'] }
];

// When an item has a precise official page, prefer it over the region overview.
const ITEM_SOURCES = {
  scissors: {
    tw:[['台湾航空警察局：剪刀安检标准','https://www.apb.npa.gov.tw/menuDoc/19180#page=18']],
    jp:[['全日空：剪刀等物品例外','https://ana-support.my.site.com/jajp/s/article/answers577ja'],['成田机场：安检物品说明','https://www.narita-airport.jp/en/airportguide/security/master-sheet/']],
    us:[['TSA：剪刀','https://www.tsa.gov/travel/security-screening/whatcanibring/items/scissors']],
    eu:[['欧盟 Your Europe：行李限制','https://europa.eu/youreurope/citizens/travel/carry/luggage-restrictions/index_en.htm']],
    uk:[['GOV.UK：剪刀与个人物品','https://www.gov.uk/hand-luggage-restrictions/personal-items']]
  },
  powerbank: {
    tw:[['台湾民航局：充电宝新规','https://www.caa.gov.tw/NewsPublish-Content.aspx?a=381&lang=1&ngid=1&nid=2547&sed=2026%2F04%2F10&ssd=2025%2F04%2F10']],
    jp:[['日本国土交通省：充电宝规则','https://www.mlit.go.jp/koku/content/001998101.pdf']],
    us:[['美国 FAA：锂电池与充电宝','https://www.faa.gov/hazmat/packsafe/lithium-batteries']],
    eu:[['欧洲航空安全局：危险品','https://www.easa.europa.eu/en/domains/air-operations/dangerous-goods']],
    uk:[['英国民航局：行李危险物品','https://www.caa.co.uk/passengers-and-public/before-you-fly/baggage/items-that-are-allowed-in-baggage/']]
  },
  liquid: {
    tw:[['台湾航空警察局：安检规定','https://www.apb.npa.gov.tw/menuDoc/19180#page=3']],
    jp:[['日本国土交通省：危险品与液体','https://www.mlit.go.jp/koku/koku_fr2_000007.html']],
    us:[['TSA：随身行李清单','https://www.tsa.gov/travel/security-screening/whatcanibring/all-list']],
    eu:[['欧盟委员会：旅客液体安检','https://transport.ec.europa.eu/transport-modes/air/aviation-security/information-air-travellers_en']],
    uk:[['GOV.UK：机场液体限制','https://www.gov.uk/hand-luggage-restrictions/liquids']]
  },
  powder: { us:[['TSA：粉末','https://www.tsa.gov/travel/security-screening/whatcanibring/items/powders']] },
  lighter: {
    tw:[['台湾交通部：危险物品携带规则','https://www.motc.gov.tw/ch/app/data/view?id=14&module=news&serno=7bd04630-67ff-41f0-b6f7-e6de0e32b0d3']],
    jp:[['日本国土交通省：危险品规则','https://www.mlit.go.jp/koku/koku_fr2_000007.html']],
    us:[['美国 FAA：打火机','https://www.faa.gov/hazmat/packsafe/lighters']],
    uk:[['GOV.UK：个人物品与打火机','https://www.gov.uk/hand-luggage-restrictions/personal-items']],
    eu:[['欧盟委员会：旅客安检规定','https://transport.ec.europa.eu/transport-modes/air/aviation-security/information-air-travellers_en']]
  }
};

const state = { origin:'tw', dest:'jp', selectedId:null, selectedEntryId:null, rotation:0 };
const originEl = document.getElementById('originSelect');
const destEl = document.getElementById('destSelect');

function makeOptions(select, initial) {
  select.innerHTML = Object.entries(REGIONS).map(([id, r]) => `<option value="${id}">${r.label}</option>`).join('');
  select.value = initial;
}
function compareItem(item) {
  const a = item[state.origin]; const b = item[state.dest];
  return {
    carry: STATUS[a[0]] >= STATUS[b[0]] ? a[0] : b[0],
    checked: STATUS[a[1]] >= STATUS[b[1]] ? a[1] : b[1],
    reasons: [...new Set([a[2], b[2]])]
  };
}
function safeText(text) {
  return String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function sourceMarkup(sources) {
  const seen = new Set();
  return sources.filter(([,url]) => { if (seen.has(url)) return false; seen.add(url); return true; })
    .map(([label,url]) => `<a href="${safeText(url)}" target="_blank" rel="noopener noreferrer">${safeText(label)}</a>`).join(' · ');
}
function sourcesForItem(item) {
  return [state.origin,state.dest].flatMap(regionId => ITEM_SOURCES[item.id]?.[regionId] || [[REGIONS[regionId].source,REGIONS[regionId].url]]);
}
function groupFor(result) {
  if (result.carry === 'no' && result.checked === 'no') return 'banned';
  if (result.carry === 'no') return 'checked';
  if (result.checked === 'no') return 'carry';
  if (result.carry === 'limit' || result.checked === 'limit') return 'limited';
  return 'normal';
}
function render(animate=true) {
  document.getElementById('adLine').textContent = REGIONS[state.dest].ad;
  const entryRules = ENTRY_RULES[state.dest];
  document.getElementById('entryRegion').textContent = REGIONS[state.dest].label;
  document.getElementById('entryRules').innerHTML = entryRules.map(rule => {
    const isOpen = state.selectedEntryId === rule.id;
    const detail = isOpen ? `<div class="rule-disclosure open"><div class="rule-disclosure-inner"><p>${safeText(rule.detail)}</p><span class="checked">官方来源：${sourceMarkup(rule.sources)} · 核对日期：2026-12-17</span></div></div>` : '<div class="rule-disclosure"><div class="rule-disclosure-inner"></div></div>';
    return `<article class="redline-item"><button class="redline-chip" type="button" data-entry="${safeText(rule.id)}" aria-expanded="${isOpen}"><span class="redline-main"><span class="redline-title">${safeText(rule.title)}</span><span class="redline-brief">${safeText(rule.brief)}</span></span><span class="rule-tag">${safeText(rule.tag)}</span></button>${detail}</article>`;
  }).join('');

  const securitySide = (regionId, sideLabel) => {
    const region = REGIONS[regionId]; const security = SECURITY_RULES[regionId];
    return `<article class="security-side"><div class="security-side-head"><h3>${safeText(sideLabel)}</h3><span class="region-pill">${safeText(region.label)}</span></div><ul>${security.lines.map(line => `<li>${safeText(line)}</li>`).join('')}</ul><p class="checked">官方来源：${sourceMarkup(security.sources)} · 核对日期：2026-12-17</p></article>`;
  };
  document.getElementById('securityRules').innerHTML = state.origin === state.dest
    ? securitySide(state.origin, '所选机场出发')
    : securitySide(state.origin, '出发安检') + securitySide(state.dest, '目的地机场 · 返程参考');

  const groupDefs = [
    {key:'banned', title:'严禁带', sub:'随身、托运都不行', dot:'red'},
    {key:'checked', title:'只能托运', sub:'别放随身包', dot:'amber'},
    {key:'carry', title:'只能随身', sub:'别放托运箱', dot:'blue'},
    {key:'limited', title:'随身限 100 ml', sub:'托运通常不限 · 喷雾≤500 ml', dot:'gray'},
    {key:'normal', title:'通常可带', sub:'仍需核对航司与物品规格', dot:'gray'}
  ];
  const grouped = Object.fromEntries(groupDefs.map(g => [g.key,[]]));
  for (const item of ITEMS) { const result = compareItem(item); grouped[groupFor(result)].push({item,result}); }
  const card = document.getElementById('resultCard');
  if (animate) { card.classList.remove('fade-swap'); void card.offsetWidth; card.classList.add('fade-swap'); }
  document.getElementById('globalItems').innerHTML = groupDefs.map((g, i) => {
    const list = grouped[g.key];
    const contents = list.length ? `<div class="chips">${list.map(({item}) => `<button class="chip" type="button" data-chip="${item.id}" aria-expanded="${state.selectedId===item.id}">${safeText(item.name)}</button>`).join('')}</div>` : `<p class="empty">当前航线没有归入此类的示例物品</p>`;
    const selected = list.find(x => x.item.id === state.selectedId);
    const note = selected ? `<div class="tip-collapse open"><div class="tip-inner"><p class="tip"><strong>${safeText(selected.item.name)}：</strong>${selected.result.reasons.map(safeText).join(' ')}<span class="checked">官方来源：${sourceMarkup(sourcesForItem(selected.item))} · 核对日期：2026-12-17</span></p></div></div>` : '<div class="tip-collapse"><div class="tip-inner"></div></div>';
    return `<section class="group ${i?'':'first-group'}"><div class="group-head"><div class="group-title"><span class="dot ${g.dot}"></span>${g.title}</div><span class="group-sub">${g.sub}</span></div>${contents}${note}</section>`;
  }).join('');
}
function updateWh() {
  const mah = Number(document.getElementById('mahInput').value);
  const volt = Number(document.getElementById('voltInput').value);
  const wh = mah * volt / 1000;
  document.getElementById('mahOutput').value = mah.toLocaleString('zh-CN');
  document.getElementById('mahOutput').textContent = mah.toLocaleString('zh-CN');
  document.getElementById('voltOutput').value = volt.toFixed(1);
  document.getElementById('voltOutput').textContent = volt.toFixed(1);
  document.getElementById('whValue').textContent = `${wh.toFixed(1)} Wh`;
  document.getElementById('whJudgement').textContent = wh <= 100 ? '通常可随身携带；禁止托运，具体以航司规则为准。' : wh <= 160 ? '通常需航空公司批准；请先确认航司和数量限制。' : '通常不可作为旅客行李携带。请勿托运。';
}

makeOptions(originEl, state.origin); makeOptions(destEl, state.dest);
originEl.addEventListener('change', () => { state.origin=originEl.value; state.selectedId=null; state.selectedEntryId=null; render(); });
destEl.addEventListener('change', () => { state.dest=destEl.value; state.selectedId=null; state.selectedEntryId=null; render(); });
document.getElementById('swapBtn').addEventListener('click', e => {
  state.rotation += 180; e.currentTarget.style.transform=`rotate(${state.rotation}deg)`;
  [state.origin,state.dest]=[state.dest,state.origin]; originEl.value=state.origin; destEl.value=state.dest; state.selectedId=null; state.selectedEntryId=null; render();
});
document.getElementById('resultCard').addEventListener('click', e => {
  const entry = e.target.closest('[data-entry]');
  const chip = e.target.closest('[data-chip]');
  if (entry) {
    state.selectedEntryId = state.selectedEntryId === entry.dataset.entry ? null : entry.dataset.entry;
    render(false);
  } else if (chip) {
    state.selectedId = state.selectedId === chip.dataset.chip ? null : chip.dataset.chip;
    render(false);
  }
});
document.getElementById('mahInput').addEventListener('input',updateWh);
document.getElementById('voltInput').addEventListener('input',updateWh);
for (const summary of document.querySelectorAll('.faq summary')) summary.addEventListener('click', () => setTimeout(updateFaqSchema, 0));
function updateFaqSchema() {
	const entities=[...document.querySelectorAll('.faq details')].map(d => ({'@type':'Question',name:d.querySelector('summary').textContent.trim(),acceptedAnswer:{'@type':'Answer',text:d.querySelector('p').textContent.trim()}}));
  document.getElementById('faqSchema').textContent=JSON.stringify({'@context':'https://schema.org','@type':'FAQPage',mainEntity:entities});
}
document.getElementById('sourceList').textContent = '官方来源链接附在对应规则条目中。';
updateWh(); render(false); updateFaqSchema();
