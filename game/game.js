/* Спільна логіка гри «Задачі-мультфільми»: профіль, розділи, квести, ліги, досягнення. */
(function () {
  "use strict";

  var KEY = "mathgame_v1";
  var MAX_LIVES = 10;
  var HEAL_COST = 67;         // повне відновлення сердець на карті
  var LIFE_REGEN_MS = 30 * 60 * 1000;   /* +1 серце за 30 хв пасивно */
  var LIFE_DAY_MIN = 5;                 /* новий день піднімає щонайменше до 5 ❤️ (не до 10) */
  var PRACTICE_PAID_ROUNDS = 3;         /* лише перші 3 раунди тренування на добу платять 💎 */
  /* складність розділу: 1 — проста, 2 — кілька дій, 3 — складена / дужки */
  var DIFF = { review: 1, add: 1, mul: 1, share: 1, money: 1, units: 1,
               time: 2, logic: 2, multi: 2, mul2: 2, add2: 2,
               compound: 3, big3: 3, big4: 3, swamp: 3, brackets: 3 };
  var GEM_TIER = [0, 6, 9, 12];         /* 💎 за першу спробу без купівлі підказки */
  var SHOP = [
    { id: "leaf", icon: "art/icon_leaf.webp?v=20261120b", avatar: "art/avatar_leaf.webp?v=20261120b", name: "Листок", cost: 10 },
    { id: "mushroom", icon: "art/shop_mushroom.webp?v=20261120b", avatar: "art/avatar_mushroom.webp?v=20261120b", name: "Мухомор", cost: 15 },
    { id: "scarf", icon: "art/shop_scarf.webp?v=20261120b", avatar: "art/avatar_scarf.webp?v=20261120b", name: "Шарф", cost: 12 },
    { id: "hat", icon: "art/shop_hat.webp?v=20261120b", avatar: "art/avatar_hat.webp?v=20261120b", name: "Капелюх", cost: 18 },
    { id: "glasses", icon: "art/shop_glasses.webp?v=20261120b", avatar: "art/avatar_glasses.webp?v=20261120b", name: "Окуляри", cost: 14 },
    { id: "star", icon: "art/icon_star.webp?v=20261120b", avatar: "art/avatar_star.webp?v=20261120b", name: "Зірка", cost: 20 },
    { id: "lantern", icon: "art/shop_lantern.webp?v=20261120b", avatar: "art/avatar_lantern.webp?v=20261120b", name: "Ліхтарик", cost: 25 },
    { id: "crown", icon: "art/shop_crown.webp?v=20261120b", avatar: "art/avatar_crown.webp?v=20261120b", name: "Корона", cost: 35 }
  ];
  var SHOP_IDS = SHOP.map(function (x) { return x.id; });

  /* ---------- крамниця аватарів ---------- */
  var AVATAR_BASE = [
    "avatars/boy-tymko.webp", "avatars/boy-petryk.webp", "avatars/boy-yarema.webp", "avatars/boy-danylo.webp",
    "avatars/anne-boonchuy.webp", "avatars/sasha-waybright.webp", "avatars/marcy-wu.webp", "avatars/polly-plantar.webp"
  ];
  var AVATAR_PRICE = {
    "avatars/boy-matviy.webp": 200, "avatars/boy-ostap.webp": 200,
    "avatars/girl-halya.webp": 200, "avatars/girl-olesya.webp": 200,
    "avatars/girl-zoryana.webp": 200, "avatars/girl-ivanka.webp": 200,
    "avatars/chuck.webp": 300, "avatars/felicia-sundew.webp": 300,
    "avatars/hop-pop-plantar.webp": 300, "avatars/ivy-sundew.webp": 300,
    "avatars/leif.webp": 300, "avatars/loggle.webp": 300,
    "avatars/maddie-flour.webp": 300, "avatars/mrs-croaker.webp": 300,
    "avatars/sprig-plantar.webp": 300, "avatars/wally-ribbiton.webp": 300,
    "avatars/braddock.webp": 400, "avatars/captain-grime.webp": 400,
    "avatars/general-yunnan.webp": 400, "avatars/king-aldrich.webp": 400,
    "avatars/king-andrias.webp": 400, "avatars/lady-olivia.webp": 400,
    "avatars/mayor-toadstool.webp": 400, "avatars/mr-boonchuy.webp": 400,
    "avatars/percy.webp": 400, "avatars/soggy-joe.webp": 400,
    "avatars/stumpy.webp": 400, "avatars/toadie.webp": 400,
    "avatars/barrel.webp": 500, "avatars/darcy.webp": 500,
    "avatars/mother-olm.webp": 500, "avatars/the-core.webp": 500
  };
  function shopIconHTML(x, size) {
    if (!x) { return ""; }
    if (x.icon && x.icon.indexOf("/") > -1) {
      return '<img src="' + esc(x.icon) + '?v=20261117u" class="shopico" style="width:' + size + 'px;height:' + size + 'px" alt="">';
    }
    return x.icon || "";
  }

  function todayStr(d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }
  function mondayStr() {
    var d = new Date();
    var wd = (d.getDay() + 6) % 7; // 0 = понеділок
    d.setDate(d.getDate() - wd);
    return todayStr(d);
  }
  function addDays(iso, n) {
    var p = iso.split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    d.setDate(d.getDate() + n);
    return todayStr(d);
  }

  /* ---------- розділи: задачі, схожі за типом ---------- */
  var SECTIONS = [
    { id: "review", emoji: '<img src="art/sec_logic.webp?v=20261120b" class="secico" alt="">', title: "Повторення", color: "#7c6cf5",
      sub: "Задача, рівняння, периметр, діаграма",
      ids: ["rev_steps", "rev_equation", "rev_perimeter", "rev_chart"] },
    { id: "brackets", emoji: '<img src="art/sec_compound.webp?v=20261120b" class="secico" alt="">', title: "Дужки", color: "#1cb0f6",
      sub: "Порядок дій, кроки й відповідь",
      ids: ["br01", "br02", "br03", "br04", "br05", "br06", "br07", "br08", "br09", "br10", "br11", "br12", "br13", "br14", "br15", "br16", "br17", "br18", "br19", "br20", "br21", "br22", "br23", "br24", "br25", "br26", "br27", "br28", "br29", "br30", "br31", "br32", "br33", "br34", "br35", "br36", "br37", "br38", "br39", "br40", "br41", "br42", "br43", "br44", "br45", "br46", "br47", "br48", "br49", "br50", "br51", "br52", "br53"] },
    { id: "add", emoji: '<img src="art/sec_add.webp?v=20261120b" class="secico" alt="">', title: "Додавання й віднімання", color: "#58cc02",
      sub: "Скільки всього, на скільки більше",
      ids: ["am8_pinecones_pc", "am11_pebbles_pb", "am10_wool_wl", "am10_buses_bs2", "am10_school_party_sv", "am7_checkers_ck", "pies_amphibia_video", "am8_cats_kt", "am9_baskets_bk", "am12_classes_cl2", "am12_beach_pb2", "am14_house_hs2", "gis33_1", "ol1_p6_8", "gs1_p22_23", "gs1_p36_4"] },
    { id: "mul", emoji: '<img src="art/sec_mul.webp?v=20261120b" class="secico" alt="">', title: "Множення й ділення", color: "#ff7a6b",
      sub: "У скільки разів, по скільки в кожному",
      ids: ["am11_potatoes_pt", "am6_turkey_tg", "am2_birds_b2", "am9_starch_st", "am8_aquarium_aq", "am8_paper_pp", "am9_notebooks_nb", "am9_polygons_pg", "am3_beads_bd", "am3_circus_cc", "am3_juggling_jg", "am9_squirrel_sq", "ol1_p22_111", "gs1_p65_3", "gs1_p73_12"] },
    { id: "share", emoji: '<img src="art/sec_share.webp?v=20261120b" class="secico" alt="">', title: "Поділ порівну", color: "#ffc800",
      sub: "Розклали порівну, розділили на частини",
      ids: ["am12_toys_ty2", "am12_nuts_nt", "am12_bottles_bt", "am13_sweaters_sw2", "am13_trees_tr2", "am13_boats_bn", "am13_buttons_kn", "am14_onions_on", "am14_raspberry_rs", "am14_milk_ml", "am14_apples_ap2", "am15_currants_cr2", "gis207_1", "ol1_p32_174", "ol1_p32_175", "ol1_p32_178", "gs1_p213_5", "gs2_p25_6"] },
    { id: "money", emoji: '<img src="art/sec_money.webp?v=20261120b" class="secico" alt="">', title: "Гроші та покупки", color: "#ce82ff",
      sub: "Ціна, кількість, решта",
      ids: ["am8_candy_cn", "am8_marker_mk", "am8_balloons_bl", "am9_balls_bs", "am4_croissants_cr", "am5_sofia_sf", "am10_money_ol", "am2_bun_u2", "am13_sweets_cn2", "am13_stickers_st2", "am13_groceries_mm", "am7_tickets_tk", "gis79_5", "gis205_1", "gis213_6", "gis220_3", "ol1_p42_235", "ol1_p74_430", "gs2_p13_1", "gs2_p44_8"] },
    { id: "units", emoji: '<img src="art/sec_units.webp?v=20261120b" class="secico" alt="">', title: "Маса, об'єм, довжина", color: "#ff9600",
      sub: "Кілограми, літри, сантиметри",
      ids: ["am8_heron_hr", "am4_wolf_wf", "am3_kitten_kt", "am6_cistern_ct", "am6_engine_en", "am12_engine_en2", "am14_juice_jc", "am14_canteen_ct2", "am15_milking_mk2", "am15_jugs_jg2", "am15_potatoes_pt2", "am8_polyline_pl", "gis140_9", "ol1_p14_56", "ol1_p43_239", "am20_apples_ap", "am20_mandarins_mn", "am20_starch_st", "am20_pears_pe", "gs1_p188_4", "gs1_p198_35", "gs1_p200_7"] },
    { id: "time", emoji: '<img src="art/sec_time.webp?v=20261120b" class="secico" alt="">', title: "Час і відстань", color: "#ff4b4b",
      sub: "Години, хвилини, доби, швидше-повільніше",
      ids: ["am10_cat_sleep_cat2", "am10_vacation_kh", "am6_school_walk_sw", "am12_lviv_lv", "am13_lesson_ls", "am13_sandwiches_sd", "am15_dolls_dl", "am6_scooter_sc", "am13_medals_md", "am14_bus_bs3", "am15_carousel_cs", "am15_bikes_bk3", "gis96_1", "gis96_2", "gt2_p94_9", "gt2_p102_6", "gt2_p103_3", "gt2_p105_8", "gt2_p99_11", "ls2_p22_201", "ol1_p102_3", "bt1_p39_5", "bt1_p64_3", "bt1_p66_1", "bt1_p66_2", "bt1_p67_5", "bt1_p67_6", "bt1_p68_7", "bt2_p144_2a", "bt2_p144_2b", "bt2_p144_3", "bt2_p145_4", "bt2_p146_a", "bt2_p146_b", "za2_p87_1", "za2_p88_2", "bt1_p53_14", "bt1_p133_10", "bt1_p136_6"] },
    { id: "compound", emoji: '<img src="art/sec_compound.webp?v=20261120b" class="secico" alt="">', title: "Складені задачі", color: "#58cc02",
      sub: "Кілька дій поспіль — як у підручнику",
      ids: ["am11_weavers_wv", "am11_houses_hs", "am11_basket_bk2", "am11_sugar_sg", "am11_trains_tr", "am11_pears_pr", "am11_flamingo_fl2", "am11_nails_nl", "am8_cakes_ck2", "am10_herbarium_hb", "am10_flowerbed_fl", "am4_sewing_sw", "gis22_2", "gis46_2", "gis63_5", "gis67_6", "gis71_6", "gis113_8", "gis166_8", "gis168_6", "gis171_7", "gis172_10", "gis210_3", "gis210_4", "gis228_14", "ol1_p10_31", "ol1_p27_151", "ol1_p34_191", "gs1_p186_7", "gs1_p187_8", "gs2_p35_1"] },
    { id: "multi", emoji: '<img src="art/sec_multi.webp?v=20261120b" class="secico" alt="">', title: "Задачі на кілька дій", color: "#c39cff",
      sub: "Спочатку одне, потім друге",
      ids: ["am2_parts_w2", "am6_dumplings_dm", "am12_garden_gr", "am12_concert_cc2", "am12_chestnuts_ch", "am14_rabbits_rb", "am15_fishermen_fs", "am15_newspapers_np", "am15_garages_gr2", "am9_hedgehog_hg", "am9_shirts_dr", "am9_haystacks_br", "gis61_9", "gis215_4", "ol1_p36_202", "ol1_p46_256", "ol1_p63_364", "am20_notebooks_nb", "am20_jugs_ju", "gs2_p90_7"] },
    { id: "logic", emoji: '<img src="art/sec_logic.webp?v=20261120b" class="secico" alt="">', title: "Логіка й кмітливість", color: "#ffc800",
      sub: "Задачі-жарти й ті, де треба подумати",
      ids: ["am9_fruits_fr", "am9_numbers_nm", "am3_cheese_ch", "am_school_as", "am_school_as_b", "flowers_am_video", "am2_dress_d2", "am2_pencils_p2", "am6_recycle_rc", "am10_dogs_dog", "am10_kittens_kt2", "am14_classes2_cls", "gis215_5", "gis215_6", "gis215_8", "ol1_p67_389", "gs1_p64_10"] }

    ,
    { id: "mul2", emoji: '<img src="art/sec_mul2.webp?v=20261120b" class="secico" alt="">', title: "Множення й ділення · 2", color: "#ff9f68",
      sub: "Ділення на частини, кратне порівняння, кілька дій",
      ids: ["am16_garlands_gl", "am16_dresses_dr2", "am16_peas_ps", "am16_stools_st3", "am16_panda_pd",
            "am16_reserve_rv", "am16_entrances_en3", "am16_age_ag", "am16_money2_tm", "am16_sugar2_sg2", "gis226_1", "ol1_p65_1"] }

    ,
    { id: "add2", emoji: '<img src="art/sec_add.webp?v=20261120b" class="secico" alt="">', title: "Додавання й віднімання · 2", color: "#58cc02",
      sub: "Великі числа й кілька дій",
      ids: ["am17_pencils_pn", "am17_asters_as2", "am17_vegetables_vg", "am17_theatre_th", "am17_pumpkins_pk",
            "am17_pastries_pt3", "am17_lindens_ld", "am17_school_sc", "am17_bricks_br", "am17_village_vl", "ol1_p78_457", "gs1_p22_43", "gs1_p79_4"] }

    ,
    { id: "big3", emoji: '<img src="art/sec_add.webp?v=20261120b" class="secico" alt="">', title: "Великі числа й кілька дій", color: "#ff9f68",
      sub: "Сотні, кілька дій поспіль, непряма форма",
      ids: ["am18_juice2_js", "am18_raspberry_ml", "am18_milk_bd", "am18_dolls_mt", "am18_napkins_sv",
            "am18_bookshop_bk", "am18_drawings_nd", "am18_pines_ps", "am18_cows_kr", "am18_pies_pr", "gis152_8", "gis157_1", "ol1_p66_379", "ol1_p73_422", "am20_bears_br", "am20_windmill_wm", "am20_trees_tr", "am20_factory_fc", "gs2_p61_4", "gs2_p62_8"] }

    ,
    { id: "big4", emoji: '<img src="art/sec_logic.webp?v=20261120b" class="secico" alt="">', title: "Великі числа · 2", color: "#c39cff",
      sub: "Рух, порівняння, кілька дій з трицифровими",
      ids: ["am19_bus_bs", "am19_ships_sh", "am19_fish_fh", "am19_parcels_pc", "am19_rain_rn",
            "am19_birches_br", "am19_strawberry_sb", "am19_linen_ln", "am19_chestnuts_ch", "am19_snowplow_sp", "gis201_10", "gis205_6"] }
    ,
    { id: "swamp", emoji: '<img src="art/sec_multi.webp?v=20261120b" class="secico" alt="">', title: "Задачі в болоті", color: "#f4a259",
      sub: "Разів менше, частини й кілька дій",
      ids: ["am21_skate_st", "am21_bus_bs", "am21_flour_fl", "am21_tourists_tr", "am21_wire_wr", "am21_nursery_ns", "am21_fish_fs", "am21_tickets_tk", "am21_chairs_ch", "am21_post_ps"] }
  ];

  var SEQ = [];
  SECTIONS.forEach(function (s, si) {
    s.index = si;
    s.ids.forEach(function (id, li) {
      SEQ.push({ id: id, section: si, lesson: li });
    });
  });

  function positionOf(id) {
    for (var i = 0; i < SEQ.length; i++) { if (SEQ[i].id === id) { return SEQ[i]; } }
    return null;
  }
  function taskById(id) {
    var list = window.TASKS || [];
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
    return null;
  }
  function nextLessonId(id) {
    var pos = positionOf(id);
    if (!pos) { return null; }
    var idx = SEQ.indexOf(pos);
    return idx + 1 < SEQ.length ? SEQ[idx + 1].id : null;
  }

  /* ---------- прогрес ---------- */
  function load() {
    var p;
    try { p = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { p = {}; }
    p.levels = p.levels || {};
    p.xp = p.xp || 0;
    p.streak = p.streak || 0;
    p.last = p.last || null;
    p.gems = p.gems || 0;
    p.lives = typeof p.lives === "number" ? p.lives : MAX_LIVES;
    p.livesDate = p.livesDate || todayStr();
    p.weekXp = p.weekXp || 0;
    p.weekStart = p.weekStart || mondayStr();
    p.profile = p.profile || {};
    p.profile.name = p.profile.name || "Тімчик";
    p.profile.avatar = p.profile.avatar || "🐸";
    if (!p.profile.baseAvatar || String(p.profile.baseAvatar).indexOf("art/avatar_") === 0) {
      p.profile.baseAvatar = String(p.profile.avatar).indexOf("art/avatar_") === 0 ? "🐸" : p.profile.avatar;
    }
    p.profile.joined = p.profile.joined || todayStr();
    p.wardrobe = Array.isArray(p.wardrobe)
      ? p.wardrobe.filter(function (id) { return SHOP_IDS.indexOf(id) > -1; }) : [];
    if (p.profile.accessory && SHOP_IDS.indexOf(p.profile.accessory) < 0) { p.profile.accessory = null; }
    if (String(p.profile.avatar).indexOf("art/avatar_") === 0) {
      p.profile.avatar = AVATAR_BASE[0];
      p.profile.baseAvatar = AVATAR_BASE[0];
      p.profile.accessory = null;
    }
    p.ownedAvatars = Array.isArray(p.ownedAvatars) ? p.ownedAvatars.filter(function (f) {
      return typeof f === "string" && f.indexOf("avatars/") === 0;
    }) : [];
    AVATAR_BASE.forEach(function (f) { if (p.ownedAvatars.indexOf(f) < 0) { p.ownedAvatars.push(f); } });
    if (String(p.profile.avatar).indexOf("avatars/") === 0 && p.ownedAvatars.indexOf(p.profile.avatar) < 0) {
      p.ownedAvatars.push(p.profile.avatar);
    }
    p.stats = p.stats || {};
    p.stats.lessons = p.stats.lessons || 0;
    p.stats.perfect = p.stats.perfect || 0;
    p.stats.sec = p.stats.sec || 0;
    p.stats.days = p.stats.days || {};
    p.stats.sectionsDone = p.stats.sectionsDone || {};
    p.quests = p.quests || {};
    p.quests.done = p.quests.done || 0;
    p.practice = p.practice || {};
    p.practice.rounds = p.practice.rounds || 0;
    p.practice.correct = p.practice.correct || 0;
    p.practice.wrong = p.practice.wrong || 0;
    p.practice.byMode = p.practice.byMode || {};
    p.album = p.album || {};
    p.practicePaid = p.practicePaid || { date: todayStr(), n: 0 };
    if (p.practicePaid.date !== todayStr()) { p.practicePaid = { date: todayStr(), n: 0 }; }
    p.combo = p.combo || 0;
    p.demotedFor = p.demotedFor || null;
    p.trainAt = p.trainAt || {};
    p.boostUntil = p.boostUntil || 0;
    p.bestCombo = p.bestCombo || 0;
    /* повертаємо комбо x3, якщо воно зникло після оновлення */
    if (p.combo === 0 && p.bestCombo >= 3 && !p.comboRestored) {
      p.combo = Math.min(3, p.bestCombo);
      p.comboRestored = true;
    }
    /* серія: одноразово піднімаємо до 11, якщо обірвалась (Пан Роман, 25.11.2026) */
    if (!p.streak11Given && (p.streak || 0) < 11) {
      p.streak = 11;
      p.last = todayStr();
      p.streak11Given = true;
      save(p);
    }
    /* серія: одноразово піднімаємо до 12 (Пан Роман, 27.11.2026 — «має бути 12, а не 1») */
    if (!p.streak12Given && (p.streak || 0) < 12) {
      p.streak = 12;
      p.last = todayStr();
      p.streak12Given = true;
      save(p);
    }
    p.repeat = p.repeat || {};
    p.mistakes = Array.isArray(p.mistakes) ? p.mistakes : [];
    Object.keys(p.levels).forEach(function (k) {
      var l = p.levels[k];
      if (typeof l.gems !== "number") { l.gems = l.stars || 0; }
      delete l.stars;
    });
    /* серця: пасивне відновлення +1 за 30 хв; новий день піднімає щонайменше до 5,
       а не до 10 — інакше ❤️ нічого не вартують і тренування не має сенсу */
    if (typeof p.livesTs !== "number") { p.livesTs = Date.now(); }
    if (p.lives >= MAX_LIVES) { p.livesTs = Date.now(); }
    else {
      var lr = Math.floor((Date.now() - p.livesTs) / LIFE_REGEN_MS);
      if (lr > 0) { p.lives = Math.min(MAX_LIVES, p.lives + lr); p.livesTs += lr * LIFE_REGEN_MS; }
    }
    if (p.livesDate !== todayStr()) {
      p.livesDate = todayStr();
      if (p.lives < LIFE_DAY_MIN) { p.lives = LIFE_DAY_MIN; p.livesTs = Date.now(); }
    }
    if (p.weekStart !== mondayStr()) { p.weekXp = 0; p.weekStart = mondayStr(); }
    var t = todayStr();
    if (!p.stats.days[t]) { p.stats.days[t] = { lessons: 0, perfect: 0, sec: 0, xp: 0 }; }
    if (p.quests.date !== t) {
      p.quests.date = t;
      p.quests.points = 0;
      p.quests.lessons = 0;
      p.quests.perfect = 0;
      p.quests.sec = 0;
      p.quests.claimed = {};
    }
    p.quests.points = p.quests.points || 0;
    p.quests.lessons = p.quests.lessons || 0;
    p.quests.perfect = p.quests.perfect || 0;
    p.quests.sec = p.quests.sec || 0;
    p.quests.claimed = p.quests.claimed || {};

    /* місячний квест: лічильник окремий від щоденного */
    var monthKey = t.slice(0, 7);
    if (!p.quests.restoredLegacy && (p.quests.done || 0) > 0 &&
        (p.quests.monthDone || 0) < Math.min(30, p.quests.done)) {
      p.quests.monthDone = Math.min(30, p.quests.done);
      p.quests.month = monthKey;
      p.quests.restoredLegacy = true;
    }
    if (typeof p.quests.monthDone !== "number") { p.quests.monthDone = 0; }
    if (p.quests.month !== monthKey) { p.quests.month = monthKey; p.quests.monthDone = 0; }
    p.quests.monthDone = p.quests.monthDone || 0;

    /* пониження ліги: 7 днів без уроків — ліга на одну нижче, XP знімається */
    if (p.last && p.demotedFor !== p.last) {
      var lastD = new Date(p.last + "T00:00:00");
      var nowD = new Date(todayStr() + "T00:00:00");
      var idle = Math.round((nowD - lastD) / 86400000);
      if (idle >= 7) {
        var idx = 0;
        for (var li2 = 0; li2 < LEAGUES.length; li2++) { if ((p.xp || 0) >= LEAGUES[li2].need) { idx = li2; } }
        var oldXp = p.xp || 0;
        if (idx > 0) {
          p.xp = Math.max(0, LEAGUES[idx].need - 1);
        } else {
          p.xp = Math.max(0, oldXp - 50);
        }
        p.weekXp = Math.min(p.weekXp || 0, p.xp);
        p.demotedFor = p.last;
        p.leagueDropNotice = { lost: oldXp - p.xp, days: idle, from: LEAGUES[idx].name,
                               to: LEAGUES[Math.max(0, idx - (idx > 0 ? 1 : 0))].name };
        save(p);
      }
    }
    return p;
  }
  function save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} }

  function isDone(p, id) { return !!(p.levels[id] && p.levels[id].done); }
  function isPerfect(p, id) { return (p.levels[id] && p.levels[id].gems) > 0; }
  function gemsOf(p, id) { return (p.levels[id] && p.levels[id].gems) || 0; }

  function sectionProgress(p, s) {
    var done = 0;
    s.ids.forEach(function (id) { if (isDone(p, id)) { done++; } });
    return { done: done, total: s.ids.length, pct: s.ids.length ? done / s.ids.length : 0 };
  }

  /* ---------- нагорода за ОДНУ задачу (урок = одна задача) ----------
     платимо за якість першої спроби, а не за кількість кліків */
  function tierOf(id) {
    var pos = positionOf(id);
    if (!pos) { return 1; }
    return DIFF[SECTIONS[pos.section].id] || 1;
  }
  function taskReward(id, opts) {
    opts = opts || {};
    var tier = tierOf(id);
    var base = GEM_TIER[tier] || 6;
    var al = load().album || {};
    var gems, card;
    if (opts.repeat) {
      /* повторна задача зі «Слабких місць» платиться, але двічі ту саму не зіграти */
      gems = al[id] === "gold" ? 2 : 8;
      card = opts.first ? "gold" : "bronze";
    } else if (opts.assist) { gems = Math.round(base * 0.3); card = "bronze"; }
    else if (opts.first) { gems = base; card = "gold"; }
    else { gems = Math.round(base * 0.5); card = "silver"; }
    return { gems: gems, xp: opts.first ? 2 : 1, card: card, tier: tier };
  }
  /* картка-жабка в Альбом: найкраща зібрана ранність лишається */
  var CARD_RANK = { gold: 3, silver: 2, bronze: 1 };
  function addCard(id, card) {
    var p = load();
    var cur = p.album[id] || null;
    if (!cur || (CARD_RANK[cur] || 0) < (CARD_RANK[card] || 0)) { p.album[id] = card; }
    save(p);
    return { isNew: !cur, card: p.album[id] };
  }
  function albumStats(p) {
    var g = 0, s = 0, b = 0;
    var a = (p && p.album) || {};
    Object.keys(a).forEach(function (k) {
      if (a[k] === "gold") { g++; } else if (a[k] === "silver") { s++; } else { b++; }
    });
    return { total: g + s + b, gold: g, silver: s, bronze: b };
  }
  /* кубок розділу платиться за розміром розділу */
  function cupReward(size) { return 6 + Math.round(size / 3); }
  /* ---------- брама розділу: наступний розділ відкривається після 80% попереднього ---------- */
  var SECTION_GATE = 0.8;
  function gateNeed(total) { return Math.max(1, Math.ceil(total * SECTION_GATE)); }
  function sectionUnlocked(p, si) {
    for (var j = 0; j < si; j++) {
      var pr = sectionProgress(p, SECTIONS[j]);
      if (pr.done < gateNeed(pr.total)) { return false; }
    }
    return true;
  }
  /* чи відкритий вузол SEQ[seqIdx]: брама розділу + послідовність у межах розділу + серця */
  function lessonOpen(p, seqIdx) {
    if (seqIdx < 0 || seqIdx >= SEQ.length) { return false; }
    if (p.lives <= 0) { return false; }
    var pos = SEQ[seqIdx];
    if (!sectionUnlocked(p, pos.section)) { return false; }
    if (seqIdx === 0) { return true; }
    var prev = SEQ[seqIdx - 1];
    if (prev.section === pos.section) { return isDone(p, prev.id); }
    return true;                    /* перша задача розділу — браму вже пройдено */
  }
  function isUnlocked(id) {
    var pos = positionOf(id);
    if (!pos) { return false; }
    return sectionUnlocked(load(), pos.section);
  }
  /* який розділ тримає браму і скільки йому лишилось */
  function gateBlocker(p) {
    for (var j = 0; j < SECTIONS.length; j++) {
      var pr = sectionProgress(p, SECTIONS[j]);
      if (pr.done < gateNeed(pr.total)) {
        return { index: j, section: SECTIONS[j], done: pr.done, need: gateNeed(pr.total),
                 total: pr.total, left: gateNeed(pr.total) - pr.done };
      }
    }
    return null;
  }
  /* серія без помилок: виплата на порогах 3 / 5 / 8, далі кожні 12 */
  function comboBonusOf(combo) {
    if (combo === 3) { return 5; }
    if (combo === 5) { return 12; }
    if (combo === 8) { return 20; }
    if (combo >= 12 && combo % 12 === 0) { return 25; }
    return 0;
  }

  /* ---------- нагорода за урок ---------- */
  function awardLesson(id, perfect, seconds, opts) {
    opts = opts || {};
    var p = load();
    var prev = p.levels[id] || { done: false, gems: 0 };
    var first = !prev.done;
    var wasRepeat = !!p.repeat[id];
    var rw = opts.reward || taskReward(id, { first: perfect, assist: !!opts.assist, repeat: wasRepeat });
    var gems = 0;                    /* 💎 за саму задачу додає winMain у level.html */
    p.levels[id] = { done: true, gems: Math.max(prev.gems || 0, perfect ? 2 : 0) };
    delete p.repeat[id];                              // урок пройдено — знімаємо мітку «повторити»
    var curCard = p.album[id] || null;
    if (!curCard || (CARD_RANK[curCard] || 0) < (CARD_RANK[rw.card] || 0)) { p.album[id] = rw.card; }
    var card = { isNew: !curCard, card: p.album[id] };
    var combo = perfect ? ((p.combo || 0) + 1) : 0;
    p.combo = combo;
    p.bestCombo = Math.max(p.bestCombo || 0, combo);
    var comboBonus = comboBonusOf(combo);
    if (comboBonus) { gems += comboBonus; }
    var xp = rw.xp * boostMul(p);   // перша спроба = 2 XP; зілля подвоєння ×2
    p.xp += xp;
    p.weekXp += xp;
    var t = todayStr();
    var d = p.stats.days[t] || { lessons: 0, perfect: 0, sec: 0, xp: 0 };
    d.lessons += 1;
    d.xp += xp;
    d.sec += Math.max(0, Math.min(seconds || 0, 600));
    if (perfect) { d.perfect += 1; }
    p.stats.days[t] = d;
    p.stats.lessons += 1;
    p.stats.sec += Math.max(0, Math.min(seconds || 0, 600));
    if (perfect) { p.stats.perfect += 1; }
    p.quests.lessons += 1;
    p.quests.points += xp;
    p.quests.sec += Math.min(seconds || 0, 600);
    if (perfect) { p.quests.perfect += 1; }
    var pos = positionOf(id);
    var trophy = null;
    if (pos) {
      var s = SECTIONS[pos.section];
      var prog = sectionProgress(p, s);
      if (prog.done === prog.total && !p.stats.sectionsDone[s.id]) {
        p.stats.sectionsDone[s.id] = true;
        var cup = cupReward(s.ids.length);
        gems += cup;
        trophy = { title: s.title, emoji: s.emoji, reward: cup };
      }
    }
    p.gems += gems;
    if (p.last !== t) {
      p.streak = p.last === addDays(t, -1) ? p.streak + 1 : 1;
      p.last = t;
    }
    save(p);
    return { gems: gems, xp: xp, first: first, trophy: trophy, combo: combo,
             comboBonus: comboBonus, card: card, reward: rw };
  }

  /* ---------- щоденні бонуси ---------- */
  function dayHash(t) {
    var h = 0;
    for (var i = 0; i < t.length; i++) { h = (h * 31 + t.charCodeAt(i)) % 100000; }
    return h;
  }
  function taskOfDay(p) {
    var t = todayStr();
    var rec = p.taskOfDay;
    if (!rec || rec.date !== t) {
      var h = dayHash(t);
      var start = h % SEQ.length;
      var pick = start;
      /* задача дня має бути відкритою — інакше дитина потрапляє на закритий розділ */
      for (var i = 0; i < SEQ.length; i++) {
        var k = (start + i) % SEQ.length;
        if (lessonOpen(p, k)) { pick = k; break; }
      }
      rec = { date: t, id: SEQ[pick].id, done: false };
      p.taskOfDay = rec;
      save(p);
    }
    return rec;
  }
  var TASK_OF_DAY_GEMS = 20;   /* щоденний якір: відкрити додат заради ОДНІЕЇ задачі */
  function claimTaskOfDay(id) {
    var p = load();
    var rec = taskOfDay(p);
    var gain = 0;
    if (rec.id === id && !rec.done) { rec.done = true; p.gems += TASK_OF_DAY_GEMS; gain = TASK_OF_DAY_GEMS; }
    save(p);
    return gain;
  }
  function dailyChestState(p) {
    var t = todayStr();
    return { available: p.dailyChest !== t };
  }
  function openDailyChest() {
    var p = load();
    var t = todayStr();
    if (p.dailyChest === t) { return null; }
    p.dailyChest = t;
    var r = Math.random(), res;
    if (r < 0.55) { p.gems += 2; res = { type: "gems", n: 2 }; }
    else if (r < 0.85) { p.gems += 3; res = { type: "gems", n: 3 }; }
    else { p.lives = Math.min(MAX_LIVES, p.lives + 2); res = { type: "life", n: 2 }; }
    save(p);
    return res;
  }

  /* ---------- зілля подвоєння: XP ×2 упродовж BOOST_MS ---------- */
  var BOOST_MS = 20 * 60 * 1000;
  function boostLeft() { var p = load(); return Math.max(0, (p.boostUntil || 0) - Date.now()); }
  function boostMul(p) { return (p.boostUntil || 0) > Date.now() ? 2 : 1; }
  function addBoost(ms) {
    var p = load();
    p.boostUntil = Math.max(Date.now(), p.boostUntil || 0) + (ms || BOOST_MS);
    save(p);
    return p.boostUntil - Date.now();
  }

  /* тренування: XP за правильні відповіді, життя не знімаються */
  function awardPractice(correct, mode) {
    var p = load();
    var xp = correct ? 1 : 0;   // 1 XP за правильну відповідь; зілля подвоєння НЕ діє на тренування
    if (xp) {
      p.xp += xp;
      p.weekXp += xp;
      var t = todayStr();
      var d = p.stats.days[t] || { lessons: 0, perfect: 0, sec: 0, xp: 0 };
      d.xp += xp;
      p.stats.days[t] = d;
      p.quests.points = (p.quests.points || 0) + xp;
    }
    p.practice.correct += correct ? 1 : 0;
    p.practice.wrong += correct ? 0 : 1;
    if (mode) { p.practice.byMode[mode] = (p.practice.byMode[mode] || 0) + (correct ? 1 : 0); }
    save(p);
    return xp;
  }
  function addGems(n) {
    var p = load();
    p.gems += n;
    save(p);
    return p.gems;
  }

  /* ---------- крамниця аватара ---------- */
  function shopItems() {
    var p = load();
    return SHOP.map(function (x) {
      return { id: x.id, icon: x.icon, name: x.name, cost: x.cost,
               owned: p.wardrobe.indexOf(x.id) > -1, equipped: p.profile.accessory === x.id };
    });
  }
  function buyItem(id) {
    var item = SHOP.filter(function (x) { return x.id === id; })[0];
    if (!item) { return null; }
    var p = load();
    if (p.wardrobe.indexOf(id) > -1) { return { error: "already", item: item }; }
    if (p.gems < item.cost) { return { error: "gems", item: item }; }
    p.gems -= item.cost;
    p.wardrobe.push(id);
    save(p);
    return { item: item };
  }
  function equipItem(id) {
    if (SHOP_IDS.indexOf(id) < 0) { return null; }
    var p = load();
    if (p.wardrobe.indexOf(id) < 0) { return { error: "locked" }; }
    var item = SHOP.filter(function (x) { return x.id === id; })[0];
    if (p.profile.accessory === id) {
      p.profile.accessory = null;
      p.profile.avatar = p.profile.baseAvatar || "🐸";
    } else {
      if (!p.profile.baseAvatar) { p.profile.baseAvatar = p.profile.avatar; }
      p.profile.accessory = id;
      if (item && item.avatar) { p.profile.avatar = item.avatar; }
    }
    save(p);
    return { accessory: p.profile.accessory, avatar: p.profile.avatar };
  }

  /* ---------- купівля аватарів ---------- */
  function avatarShop() {
    var p = load();
    return (window.AVATARS || []).map(function (a) {
      var base = AVATAR_BASE.indexOf(a.file) > -1;
      var price = base ? 0 : (AVATAR_PRICE[a.file] || 200);
      return { id: a.id, name: a.name || "", file: a.file, price: price, base: base,
               owned: base || p.ownedAvatars.indexOf(a.file) > -1,
               selected: p.profile.avatar === a.file };
    });
  }
  function buyAvatar(file) {
    var p = load();
    if (AVATAR_BASE.indexOf(file) > -1 || p.ownedAvatars.indexOf(file) > -1) { return { error: "owned" }; }
    var price = AVATAR_PRICE[file] || 200;
    if (p.gems < price) { return { error: "gems", price: price }; }
    p.gems -= price;
    p.ownedAvatars.push(file);
    save(p);
    return { price: price };
  }
  function selectAvatar(file) {
    var p = load();
    if (AVATAR_BASE.indexOf(file) < 0 && p.ownedAvatars.indexOf(file) < 0) { return { error: "locked" }; }
    p.profile.avatar = file;
    p.profile.baseAvatar = file;
    p.profile.accessory = null;
    save(p);
    return { file: file };
  }

  /* ---------- повторення уроків і помилок ---------- */
  function markRepeat(id) {
    var p = load(); p.repeat = p.repeat || {}; p.repeat[id] = todayStr(); save(p); return true;
  }
  function isRepeat(p, id) { return !!(p && p.repeat && p.repeat[id]); }
  function markMistake(mode, item) {
    var p = load();
    if (!item || !item.q) { return; }
    p.mistakes = (p.mistakes || []).filter(function (m) { return m.q !== item.q; });
    p.mistakes.unshift({ mode: mode || "", q: String(item.q).slice(0, 240), a: String(item.a).slice(0, 120) });
    if (p.mistakes.length > 40) { p.mistakes.length = 40; }
    save(p);
  }
  function mistakes(p) { return (p && p.mistakes) || []; }
  function takeMistake(mode) {
    var list = mistakes(load());
    for (var i = 0; i < list.length; i++) { if (list[i].mode === mode) { return list[i]; } }
    return list.length ? list[0] : null;
  }
  function clearMistake(q) {
    var p = load();
    p.mistakes = (p.mistakes || []).filter(function (m) { return m.q !== q; });
    save(p);
  }

  var LESSON_MODE = { add: "add", mul: "mul", share: "div", money: "add", units: "add",
                      time: "add", compound: "chain", multi: "chain", logic: "add", mul2: "div" };
  /* 5 кроків уроку: головна задача → 3 приклади → повторення помилки → підсумок */
  function lessonSteps(task) {
    var pos = positionOf(task.id);
    var mode = pos ? (LESSON_MODE[SECTIONS[pos.section].id] || "add") : "add";
    var all = window.TRAIN_BANK || {};
    var pool = (all[mode] || all.add || []).slice();
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    var steps = [{ type: "main" }];
    for (var k = 0; k < 3 && k < pool.length; k++) {
      steps.push({ type: "num", q: String(pool[k].q), a: String(pool[k].a), mode: mode });
    }
    var m = takeMistake(mode);
    if (m) { steps.push({ type: "num", q: m.q, a: m.a, mode: m.mode, again: true }); }
    else if (pool.length > 3) { steps.push({ type: "num", q: String(pool[3].q), a: String(pool[3].a), mode: mode }); }
    steps.push({ type: "finish" });
    return steps;
  }

  /* ---------- безпечний імпорт прогресу ---------- */
  function sanitize(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) { return null; }
    var t = todayStr();
    function num(v, d, lo, hi) { v = Number(v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }
    function date(v, d) { return (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) ? v : d; }
    var out = {};
    out.levels = {};
    var src = (raw.levels && typeof raw.levels === "object") ? raw.levels : {};
    Object.keys(src).forEach(function (k) {
      if (!/^[a-z0-9_]{1,60}$/i.test(k) || !src[k] || typeof src[k] !== "object") { return; }
      out.levels[k] = { done: !!src[k].done, gems: Math.round(num(src[k].gems, 0, 0, 2)) };
    });
    out.xp = Math.round(num(raw.xp, 0, 0, 100000));
    out.weekXp = Math.round(num(raw.weekXp, 0, 0, 100000));
    out.streak = Math.round(num(raw.streak, 0, 0, 3650));
    out.last = date(raw.last, null);
    out.gems = Math.round(num(raw.gems, 0, 0, 100000));
    out.lives = Math.round(num(raw.lives, MAX_LIVES, 0, MAX_LIVES));
    out.livesDate = date(raw.livesDate, t);
    out.livesTs = Math.max(0, Math.min(Number(raw.livesTs) || Date.now(), Date.now()));
    out.weekStart = date(raw.weekStart, mondayStr());
    out.combo = Math.round(num(raw.combo, 0, 0, 3650));
    out.bestCombo = Math.round(num(raw.bestCombo, 0, 0, 3650));
    out.comboRestored = !!raw.comboRestored;
    out.streak11Given = !!raw.streak11Given;
    out.streak12Given = !!raw.streak12Given;
    out.boostUntil = Math.max(0, Math.min(Number(raw.boostUntil) || 0, Date.now() + 24 * 3600 * 1000));
    out.profile = {};
    out.profile.name = String((raw.profile && raw.profile.name) || "Тімчик").replace(/<[^>]*>/g, "").slice(0, 20).trim() || "Тімчик";
    var av = String((raw.profile && raw.profile.avatar) || "🐸");
    out.profile.avatar = (av.indexOf("/") > -1 && /^[a-zA-Z0-9_./\-]{1,80}$/.test(av)) ? av
                          : (/^[^<>"'\\]{1,8}$/.test(av) ? av : "🐸");
    var bav = String((raw.profile && raw.profile.baseAvatar) || "🐸");
    out.profile.baseAvatar = (bav.indexOf("/") > -1 && bav.indexOf("art/avatar_") !== 0 &&
                              /^[a-zA-Z0-9_./\-]{1,80}$/.test(bav)) ? bav
                             : (/^[^<>"'\\]{1,8}$/.test(bav) ? bav : "🐸");
    out.profile.joined = date(raw.profile && raw.profile.joined, t);
    out.wardrobe = [];
    (Array.isArray(raw.wardrobe) ? raw.wardrobe : []).forEach(function (id) {
      if (SHOP_IDS.indexOf(id) > -1 && out.wardrobe.indexOf(id) < 0) { out.wardrobe.push(id); }
    });
    out.profile.accessory = (raw.profile && SHOP_IDS.indexOf(raw.profile.accessory) > -1 &&
                             out.wardrobe.indexOf(raw.profile.accessory) > -1) ? raw.profile.accessory : null;
    out.ownedAvatars = [];
    (Array.isArray(raw.ownedAvatars) ? raw.ownedAvatars : []).forEach(function (f) {
      if (typeof f === "string" && f.indexOf("avatars/") === 0 && out.ownedAvatars.indexOf(f) < 0) {
        out.ownedAvatars.push(f);
      }
    });
    AVATAR_BASE.forEach(function (f) { if (out.ownedAvatars.indexOf(f) < 0) { out.ownedAvatars.push(f); } });
    var st = (raw.stats && typeof raw.stats === "object") ? raw.stats : {};
    out.stats = { lessons: Math.round(num(st.lessons, 0, 0, 100000)), perfect: Math.round(num(st.perfect, 0, 0, 100000)),
                  sec: Math.round(num(st.sec, 0, 0, 1e9)), days: {}, sectionsDone: {} };
    var days = (st.days && typeof st.days === "object") ? st.days : {};
    Object.keys(days).forEach(function (k) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !days[k]) { return; }
      out.stats.days[k] = { lessons: Math.round(num(days[k].lessons, 0, 0, 10000)),
                            perfect: Math.round(num(days[k].perfect, 0, 0, 10000)),
                            sec: Math.round(num(days[k].sec, 0, 0, 100000)),
                            xp: Math.round(num(days[k].xp, 0, 0, 100000)) };
    });
    var sd = (st.sectionsDone && typeof st.sectionsDone === "object") ? st.sectionsDone : {};
    SECTIONS.forEach(function (s) { if (sd[s.id]) { out.stats.sectionsDone[s.id] = true; } });
    var q = (raw.quests && typeof raw.quests === "object") ? raw.quests : {};
    out.quests = { date: date(q.date, t), points: Math.round(num(q.points, 0, 0, 100000)),
                   lessons: Math.round(num(q.lessons, 0, 0, 10000)), perfect: Math.round(num(q.perfect, 0, 0, 10000)),
                   sec: Math.round(num(q.sec, 0, 0, 100000)), done: Math.round(num(q.done, 0, 0, 100000)),
                   monthDone: Math.round(num(q.monthDone, Math.min(30, num(q.done, 0, 0, 100000)), 0, 100000)),
                   restoredLegacy: !!q.restoredLegacy, claimed: {} };
    if (!out.quests.restoredLegacy && out.quests.done > 0 && out.quests.monthDone < Math.min(30, out.quests.done)) {
      out.quests.monthDone = Math.min(30, out.quests.done);
      out.quests.restoredLegacy = true;
    }
    var cl = (q.claimed && typeof q.claimed === "object") ? q.claimed : {};
    ["points", "time", "perfect"].forEach(function (k) { if (cl[k]) { out.quests.claimed[k] = true; } });
    var pr = (raw.practice && typeof raw.practice === "object") ? raw.practice : {};
    out.practice = { rounds: Math.round(num(pr.rounds, 0, 0, 100000)), correct: Math.round(num(pr.correct, 0, 0, 1e6)),
                     wrong: Math.round(num(pr.wrong, 0, 0, 1e6)), byMode: {} };
    var bm = (pr.byMode && typeof pr.byMode === "object") ? pr.byMode : {};
    MODES_OK.forEach(function (k) { if (bm[k]) { out.practice.byMode[k] = Math.round(num(bm[k], 0, 0, 1e6)); } });
    /* Альбом карток і лічильник платних раундів — без них бекап губить збірку */
    out.album = {};
    var ab = (raw.album && typeof raw.album === "object") ? raw.album : {};
    Object.keys(ab).forEach(function (k) {
      if (/^[a-z0-9_]{1,60}$/i.test(k) && ["gold", "silver", "bronze"].indexOf(ab[k]) > -1) { out.album[k] = ab[k]; }
    });
    var pp = (raw.practicePaid && typeof raw.practicePaid === "object") ? raw.practicePaid : {};
    out.practicePaid = { date: date(pp.date, t), n: Math.round(num(pp.n, 0, 0, 99)) };
    out.repeat = {};
    var rp = (raw.repeat && typeof raw.repeat === "object") ? raw.repeat : {};
    Object.keys(rp).forEach(function (k) { if (/^[a-z0-9_]{1,60}$/i.test(k)) { out.repeat[k] = date(rp[k], t); } });
    out.mistakes = [];
    var ms = Array.isArray(raw.mistakes) ? raw.mistakes : [];
    for (var mi = 0; mi < Math.min(ms.length, 40); mi++) {
      if (ms[mi] && ms[mi].q) { out.mistakes.push({ mode: String(ms[mi].mode || "").slice(0, 20),
                                                    q: String(ms[mi].q).slice(0, 240), a: String(ms[mi].a).slice(0, 120) }); }
    }
    out.trainAt = {};
    var ta = (raw.trainAt && typeof raw.trainAt === "object") ? raw.trainAt : {};
    MODES_OK.forEach(function (k) { if (ta[k]) { out.trainAt[k] = num(ta[k], 0, 0, Date.now()); } });
    return out;
  }
  var MODES_OK = ["add", "sub", "mul", "div", "big", "chain", "paren", "times", "mix", "cmp"];
  var SECTION_SHADE = { add: "#46a302", mul: "#cc5549", share: "#e6ac00", money: "#a568cc",
                        units: "#cc7800", time: "#cc3c3c", compound: "#46a302", multi: "#9463c9",
                        logic: "#e6ac00", mul2: "#cc7024" };

  /* тренування: один раунд на режим раз на TRAIN_COOLDOWN (10 хв) */
  var TRAIN_COOLDOWN = 10 * 60 * 1000;
  function trainReady(mode) {
    var p = load();
    var t = p.trainAt[mode] || 0;
    return Date.now() - t >= TRAIN_COOLDOWN;
  }
  function trainLeft(mode) {
    var p = load();
    var t = p.trainAt[mode] || 0;
    return Math.max(0, TRAIN_COOLDOWN - (Date.now() - t));
  }
  function trainMark(mode) {
    var p = load();
    p.trainAt[mode] = Date.now();
    save(p);
  }

  /* чи цей раунд тренування ще платить 💎 (ліміт на добу) */
  function roundPays() {
    var p = load();
    if (p.practicePaid.date !== todayStr()) { p.practicePaid = { date: todayStr(), n: 0 }; }
    return (p.practicePaid.n || 0) < PRACTICE_PAID_ROUNDS;
  }
  function practicePaidLeft() {
    var p = load();
    if (p.practicePaid.date !== todayStr()) { return PRACTICE_PAID_ROUNDS; }
    return Math.max(0, PRACTICE_PAID_ROUNDS - (p.practicePaid.n || 0));
  }
  /* тренування повертає серця: воно обслуга уроків, а не конкуренція з ними */
  function finishPracticeRound(paying) {
    var p = load();
    p.practice.rounds += 1;
    if (p.lives < MAX_LIVES) { p.lives = Math.min(MAX_LIVES, p.lives + 1); }
    if (paying && (p.practicePaid.n || 0) < PRACTICE_PAID_ROUNDS) {
      p.practicePaid.n = (p.practicePaid.n || 0) + 1;
    }
    save(p);
    return { paid: !!paying, lives: p.lives, left: practicePaidLeft() };
  }

  function loseLife() {
    var p = load();
    p.lives = Math.max(0, p.lives - 1);
    save(p);
    return p.lives;
  }

  /* ---------- квести дня ---------- */
  function quests(p) {
    var q = p.quests;
    return [
      { id: "points", icon: '<img src="art/icon_coin.webp?v=20261120b" class="ico" alt="">', title: "Отримайте 10 балів", now: q.points, goal: 10,
        reward: "💎 +2", gem: 2, life: 0 },
      { id: "time", icon: '<img src="art/icon_clock.webp?v=20261120b" class="ico" alt="">', title: "Практикуйтеся 5 хвилин", now: Math.floor(q.sec / 60), goal: 5,
        reward: "❤️ +2", gem: 0, life: 2 },
      { id: "perfect", icon: '<img src="art/icon_star.webp?v=20261120b" class="ico" alt="">', title: "Пройдіть 2 уроки без помилок", now: q.perfect, goal: 2,
        reward: "💎 +3", gem: 3, life: 0 }
    ];
  }
  function claimQuest(id) {
    var p = load();
    var q = quests(p).filter(function (x) { return x.id === id; })[0];
    if (!q || q.now < q.goal || p.quests.claimed[id]) { return null; }
    p.quests.claimed[id] = true;
    p.quests.done += 1;
    p.quests.monthDone = (p.quests.monthDone || 0) + 1;
    if (q.gem) { p.gems += q.gem; }
    if (q.life) { p.lives = Math.min(MAX_LIVES, p.lives + q.life); }
    save(p);
    return q;
  }

  /* ---------- ліги ---------- */
  var LEAGUES = [
    { name: "Бронзова", emoji: "🥉", crest: "art/league_bronze.webp?v=20261120b", city: "art/city_bronze.webp?v=20261120b", color: "#cd7f32", need: 0 },
    { name: "Срібна", emoji: "🥈", crest: "art/league_silver.webp?v=20261120b", city: "art/city_silver.webp?v=20261120b", color: "#9aa7b8", need: 100 },
    { name: "Золота", emoji: "🥇", crest: "art/league_gold.webp?v=20261120b", city: "art/city_gold.webp?v=20261120b", color: "#ffc800", need: 300 },
    { name: "Сапфірова", emoji: "🔷", crest: "art/league_sapphire.webp?v=20261120b", city: "art/city_sapphire.webp?v=20261120b", color: "#2ec4b6", need: 600 },
    { name: "Смарагдова", emoji: "🟢", crest: "art/league_emerald.webp?v=20261120b", city: "art/city_emerald.webp?v=20261120b", color: "#2ecc71", need: 1000 },
    { name: "Рубінова", emoji: "🔺", crest: "art/league_ruby.webp?v=20261120b", city: "art/city_ruby.webp?v=20261120b", color: "#ff4b4b", need: 1500 },
    { name: "Аметистова", emoji: "🟣", crest: "art/league_amethyst.webp?v=20261120b", city: "art/city_amethyst.webp?v=20261120b", color: "#a55eea", need: 2100 },
    { name: "Перлинна", emoji: "🦪", crest: "art/league_pearl.webp?v=20261120b", city: "art/city_pearl.webp?v=20261120b", color: "#ff86c8", need: 2800 },
    { name: "Обсидіанова", emoji: "⚫", crest: "art/league_obsidian.webp?v=20261120b", city: "art/city_obsidian_newyear.webp?v=20261125a", color: "#4b4b4b", need: 3600, winter: true },
    { name: "Діамантова", emoji: "💎", crest: "art/league_diamond.webp?v=20261120b", city: "art/city_diamond_newyear.webp?v=20261125a", color: "#00c2c7", need: 4500, winter: true },
    { name: "Вогняна", emoji: "🔥", crest: "art/league_flame.webp?v=20261125c", city: "art/city_flame.webp?v=20261125c", color: "#ff5a2b", need: 5000 },
    { name: "Платинова", emoji: "⚪", crest: "art/league_platinum.webp?v=20261125b", city: "art/city_platinum.webp?v=20261125b", color: "#e5e4e2", need: 5500 },
    { name: "Титанова", emoji: "⚙️", crest: "art/league_titanium.webp?v=20261125b", city: "art/city_titanium.webp?v=20261125b", color: "#8f9aa8", need: 7000 },
    { name: "Міфрилова", emoji: "🔹", crest: "art/league_mithril.webp?v=20261125b", city: "art/city_mithril.webp?v=20261125b", color: "#7fe7d4", need: 9000 },
    { name: "Адамантитова", emoji: "🛡️", crest: "art/league_adamantine.webp?v=20261125b", city: "art/city_adamantine.webp?v=20261125b", color: "#2f8f9d", need: 12000 },
    { name: "Місячна", emoji: "🌙", crest: "art/league_lunar.webp?v=20261125c", city: "art/city_lunar.webp?v=20261125c", color: "#b9c4ff", need: 12500 },
    { name: "Сонячна", emoji: "☀️", crest: "art/league_solar.webp?v=20261125c", city: "art/city_solar.webp?v=20261125c", color: "#ffb300", need: 19000 },
    { name: "Космічна", emoji: "🪐", crest: "art/league_cosmic.webp?v=20261125c", city: "art/city_cosmic.webp?v=20261125c", color: "#6f7dff", need: 26000 },
    { name: "Зоряна", emoji: "🌟", crest: "art/league_starlight.webp?v=20261125b", city: "art/city_starlight.webp?v=20261125b", color: "#ffd166", need: 35000 },
    { name: "Легендарна", emoji: "👑", crest: "art/league_legendary.webp?v=20261125c", city: "art/city_legendary.webp?v=20261125c", color: "#ffd700", need: 45000 },
    { name: "Небесна", emoji: "✨", crest: "art/league_celestial.webp?v=20261125c", city: "art/city_celestial.webp?v=20261125c", color: "#7fd3ff", need: 55000 }
  ];
  function leagueOf(p) {
    var li = 0;
    var total = p.xp || 0;
    for (var i = 0; i < LEAGUES.length; i++) { if (total >= LEAGUES[i].need) { li = i; } }
    var cur = LEAGUES[li];
    var next = LEAGUES[li + 1] || null;
    var pct = next ? Math.min(1, (total - cur.need) / (next.need - cur.need)) : 1;
    return { index: li, cur: cur, next: next, pct: pct, total: total };
  }
  /* Святкова зима: грудень–лютий. */
  function isWinterSeason() {
    var m = new Date().getMonth(); /* 0=січень, 11=грудень */
    return m === 0 || m === 11;
  }
  function cityFile(lg, suffix) {
    var base = lg.city.replace(/[?#].*$/, "").replace(/\.(png|webp)$/, "");
    var id = base.replace(/^art\/city_/, "").replace(/_newyear$/, "");
    if (isWinterSeason() || lg.winter) { base = "art/city_" + id + "_winter"; }
    if (suffix) { base += "_" + suffix; }
    return base + ".webp?v=20261129d";
  }
  function weekLeaderboard(p) {
    /* суперники стабільні в межах тижня: сіяні від дати понеділка */
    var seed = 0;
    var ws = p.weekStart || mondayStr();
    for (var i = 0; i < ws.length; i++) { seed = (seed * 31 + ws.charCodeAt(i)) % 100000; }
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    var names = ["Мурчик", "Жабка Оля", "Персик", "Сонечко", "Квак", "Лапка", "Бурулька",
                 "Ропуха", "Грибчик", "Світлячок", "Комарик", "Тоня", "Бобер", "Черепашка",
                 "Павучок", "Мишка", "Жабеня Тім", "Дощик", "Каченя", "Лисичка",
                 "Їжачок", "Слимак", "Пташка", "Короп", "Кіт Барсик", "Уля", "Джміль", "Равлик", "Пінгвін"];
    /* суперники не залежать від гравця: єдина ціль тижня — p.weekXp */
    var base = 40 + leagueOf(p).index * 45 + Math.floor(rnd() * 40);
    var arr = names.map(function (n, i) {
      return { name: n, xp: Math.round(base * (0.55 + rnd() * 0.95)), me: false };
    });
    arr.push({ name: p.profile.name + " (ви)", xp: p.weekXp || 0, me: true });
    arr.sort(function (a, b) { return b.xp - a.xp || (a.me ? -1 : 1); });
    var rank = 1;
    arr.forEach(function (x, i) { if (x.me) { rank = i + 1; } });
    return { list: arr.slice(0, 30), rank: rank, promote: rank <= 10, demote: rank >= 26 };
  }

  /* ---------- досягнення ---------- */
  function achievements(p) {
    var a = [];
    function add(o) { a.push(o); }
    add({ id: "first", icon: '<img src="art/icon_star.webp?v=20261120b" class="ico" alt="">', title: "Перший крок", now: Math.min(p.stats.lessons, 1), goal: 1,
          level: p.stats.lessons >= 1 ? 1 : 0, max: 1, desc: "Пройди перший урок" });
    add({ id: "ten", icon: '<img src="art/ach_books.webp?v=20261120b" class="ico" alt="">', title: "Старанний", now: Math.min(p.stats.lessons, 10), goal: 10,
          level: p.stats.lessons >= 10 ? 1 : 0, max: 1, desc: "Пройди 10 уроків" });
    add({ id: "twentyfive", icon: '<img src="art/ach_boots.webp?v=20261120b" class="ico" alt="">', title: "Марафонець", now: Math.min(p.stats.lessons, 25), goal: 25,
          level: p.stats.lessons >= 25 ? 1 : 0, max: 1, desc: "Пройди 25 уроків" });
    add({ id: "perfect5", icon: '<img src="art/ach_target.webp?v=20261120b" class="ico" alt="">', title: "Без помилок", now: Math.min(p.stats.perfect, 5), goal: 5,
          level: p.stats.perfect >= 5 ? 1 : 0, max: 1, desc: "5 ідеальних уроків" });
    add({ id: "streak3", icon: '<img src="art/ach_fire.webp?v=20261120b" class="ico" alt="">', title: "Серія", now: Math.min(p.streak, 3), goal: 3,
          level: p.streak >= 7 ? 3 : p.streak >= 3 ? 1 : 0, max: 3, desc: "Займайся кілька днів підряд" });
    add({ id: "xp500", icon: '<img src="art/ach_bolt.webp?v=20261120b" class="ico" alt="">', title: "Мудрий", now: Math.min(p.xp, 500), goal: 500,
          level: p.xp >= 1000 ? 2 : p.xp >= 500 ? 1 : 0, max: 2, desc: "Зароби 500 балів" });
    add({ id: "gems25", icon: '<img src="art/icon_gem.webp?v=20261120b" class="ico" alt="">', title: "Кристальний", now: Math.min(p.gems, 25), goal: 25,
          level: p.gems >= 50 ? 2 : p.gems >= 25 ? 1 : 0, max: 2, desc: "Збери 25 кристалів" });
    add({ id: "league", icon: '<img src="art/icon_trophy.webp?v=20261120b" class="ico" alt="">', title: "Чемпіон", now: leagueOf(p).index, goal: LEAGUES.length - 1,
          level: leagueOf(p).index >= LEAGUES.length - 1 ? 3 : leagueOf(p).index >= 9 ? 2 : leagueOf(p).index >= 5 ? 1 : 0, max: 3,
          desc: "Дійди до Зоряної ліги" });
    return a;
  }

  /* ---------- сайдбар ---------- */
  var NAV = [
    { key: "learn", href: "index.html", icon: '<img src="art/nav_home.webp?v=20261120b" class="navico" alt="">', label: "Навчання" },
    { key: "train", href: "train.html", icon: '<img src="art/nav_train.webp?v=20261120b" class="navico" alt="">', label: "Тренування" },
    { key: "quests", href: "quests.html", icon: '<img src="art/nav_quests.webp?v=20261120b" class="navico" alt="">', label: "Квести" },
    { key: "board", href: "leaderboard.html", icon: '<img src="art/nav_board.webp?v=20261120b" class="navico" alt="">', label: "Дошки пошани" },
    { key: "profile", href: "profile.html", icon: '<img src="art/nav_profile.webp?v=20261120b" class="navico" alt="">', label: "Профіль" }
  ];
  function avatarMarkup(a, size) {
    var p = load();
    var acc = p.profile.accessory ? SHOP.filter(function (x) { return x.id === p.profile.accessory; })[0] : null;
    var base;
    if (a && String(a).indexOf("/") > -1) {
      base = '<img src="' + esc(a) + '?v=20261117u" alt="" style="width:' + size + 'px;height:' + size +
             'px;border-radius:50%;object-fit:cover;display:inline-block;vertical-align:middle">';
    } else {
      base = a || "🐸";
    }
    var showAcc = acc && String(a).indexOf("art/avatar_") !== 0;
    return '<span class="avwrap">' + base + (showAcc ? '<i class="acc">' + shopIconHTML(acc, 18) + '</i>' : '') + '</span>';
  }

  function renderSidebar(active) {
    var host = document.getElementById("side");
    if (!host) { return; }
    var p = load();
    var lg = leagueOf(p);
    document.body.classList.toggle("winter-league", !!lg.cur.winter || isWinterSeason());
    var html = '<a class="logo" href="index.html">Тімолінго</a>';
    html += '<nav class="nav">';
    NAV.forEach(function (n) {
      var ic = n.key === "profile" ? avatarMarkup(p.profile.avatar, 26) : n.icon;
      html += '<a class="nav-item' + (n.key === active ? " on" : "") + '" href="' + n.href + '">' +
              '<span class="ni">' + ic + '</span>' + n.label + "</a>";
    });
    html += "</nav>";
    html += '<div class="side-foot">' +
            '<a class="nav-item" href="../index.html"><span class="ni"><img src="art/nav_library.webp?v=20261120b" class="navico" alt=""></span>Бібліотека</a>' +
            '<div class="mini-league" style="--lc:' + lg.cur.color + '">' +
            '<div class="ml-emoji"><img class="league-crest sm" src="' + lg.cur.crest + '?v=20261118e" alt=""></div><div><b>' + lg.cur.name + ' ліга</b>' +
            '<div class="ml-xp">' + p.xp + ' XP усього</div></div></div>' +
            "</div>";
    host.innerHTML = html;
  }

  function boostText(left) {
    var s = Math.ceil(left / 1000), mm = Math.floor(s / 60), ss = s % 60;
    return "🧪 x2 · " + mm + ":" + (ss < 10 ? "0" : "") + ss;
  }
  function boostChip() {
    var left = boostLeft();
    if (left <= 0) { return ""; }
    return '<span class="chip boost" style="color:#c792ff"><b id="hud-boost">' + boostText(left) + '</b></span>';
  }

  function hudHTML() {
    var p = load();
    return '<span class="chip lives"><img src="art/icon_heart.webp?v=20261120b" class="ico sm" alt=""> <b id="hud-lives">' + p.lives + '</b></span>' +
           '<span class="chip gems"><img src="art/icon_gem.webp?v=20261120b" class="ico sm" alt=""> <b id="hud-gems">' + p.gems + '</b></span>' +
           '<span class="chip xp"><img src="art/ach_bolt.webp?v=20261120b" class="ico sm" alt=""> <b id="hud-xp">' + p.xp + '</b></span>' +
           '<span class="chip streak"><img src="art/ach_fire.webp?v=20261120b" class="ico sm" alt=""> <b id="hud-streak">' + p.streak + '</b></span>' +
           '<span class="chip combo"><img src="art/icon_star.webp?v=20261120b" class="ico sm" alt=""> <b id="hud-combo">x' + (p.combo || 0) + '</b></span>' +
           boostChip();
  }
  function syncHud() {
    var p = load();
    var m = { "hud-lives": p.lives, "hud-gems": p.gems, "hud-xp": p.xp, "hud-streak": p.streak,
              "hud-combo": "x" + (p.combo || 0) };
    Object.keys(m).forEach(function (id) {
      var el = document.getElementById(id); if (el) { el.textContent = m[id]; }
    });
  }

  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) { alert(msg); return; }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 2300);
  }

  /* тік лічильника зілля подвоєння в HUD */
  setInterval(function () {
    var el = document.getElementById("hud-boost");
    if (!el) { return; }
    var left = boostLeft();
    if (left <= 0) { el.parentNode.style.display = "none"; return; }
    el.textContent = boostText(left);
  }, 1000);

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
                    .replace(/"/g, "&quot;");
  }

  window.Game = {
    KEY: KEY, MAX_LIVES: MAX_LIVES, HEAL_COST: HEAL_COST, SECTIONS: SECTIONS, SEQ: SEQ, LEAGUES: LEAGUES,
    todayStr: todayStr, mondayStr: mondayStr, load: load, save: save,
    isDone: isDone, isPerfect: isPerfect, gemsOf: gemsOf, sectionProgress: sectionProgress,
    awardLesson: awardLesson, awardPractice: awardPractice, addGems: addGems,
    taskReward: taskReward, tierOf: tierOf, addCard: addCard, albumStats: albumStats,
    cupReward: cupReward, GEM_TIER: GEM_TIER, DIFF: DIFF,
    SECTION_GATE: SECTION_GATE, gateNeed: gateNeed, sectionUnlocked: sectionUnlocked,
    lessonOpen: lessonOpen, isUnlocked: isUnlocked, gateBlocker: gateBlocker,
    finishPracticeRound: finishPracticeRound, loseLife: loseLife,
    roundPays: roundPays, practicePaidLeft: practicePaidLeft, PRACTICE_PAID_ROUNDS: PRACTICE_PAID_ROUNDS,
    TASK_OF_DAY_GEMS: TASK_OF_DAY_GEMS,
    trainReady: trainReady, trainLeft: trainLeft, trainMark: trainMark,
    BOOST_MS: BOOST_MS, boostLeft: boostLeft, boostMul: boostMul, addBoost: addBoost,
    quests: quests, claimQuest: claimQuest, leagueOf: leagueOf, weekLeaderboard: weekLeaderboard,
    isWinterSeason: isWinterSeason, cityFile: cityFile,
    achievements: achievements, renderSidebar: renderSidebar,
    taskOfDay: taskOfDay, claimTaskOfDay: claimTaskOfDay,
    dailyChestState: dailyChestState, openDailyChest: openDailyChest, hudHTML: hudHTML, syncHud: syncHud,
    toast: toast, esc: esc, positionOf: positionOf, taskById: taskById, nextLessonId: nextLessonId,
    avatarMarkup: avatarMarkup,
    markRepeat: markRepeat, isRepeat: isRepeat, markMistake: markMistake, mistakes: mistakes,
    takeMistake: takeMistake, clearMistake: clearMistake, lessonSteps: lessonSteps,
    sanitize: sanitize, SECTION_SHADE: SECTION_SHADE, LESSON_MODE: LESSON_MODE,
    shopItems: shopItems, buyItem: buyItem, equipItem: equipItem, SHOP: SHOP, shopIconHTML: shopIconHTML,
    avatarShop: avatarShop, buyAvatar: buyAvatar, selectAvatar: selectAvatar
  };
})();
