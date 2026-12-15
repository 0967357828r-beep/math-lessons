/* Спільна логіка гри «Задачі-мультфільми»: профіль, розділи, квести, ліги, досягнення. */
(function () {
  "use strict";

  var KEY = "mathgame_v1";
  var MAX_LIVES = 10;
  var HEAL_COST = 67;         // повне відновлення сердець на карті
  var LIFE_REGEN_MS = 30 * 60 * 1000;   /* +1 серце за 30 хв пасивно */
  var LIFE_DAY_MIN = 5;                 /* новий день піднімає щонайменше до 5 ❤️ (не до 10) */
  var MIN_STREAK = 17;                  /* підлога серії: ніколи не менше 17 днів (Пан Роман, 04.12.2026) */
  var PRACTICE_PAID_ROUNDS = 3;         /* лише перші 3 раунди тренування на добу платять 💎 */
  /* складність розділу: 1 — проста, 2 — кілька дій, 3 — складена / дужки */
  var DIFF = { "bud-add1": 2, "bud-mul1": 2, "bud-mul2": 2, "ls-rev2": 1, "ls-rev1": 1, "ls-rem": 2, "ls-parts": 2, "ls-mul6": 2, "ls-mul5": 2, "ls-mul4": 2, "ls-mul3": 2, "ls-mul2": 2, "ls-mul1": 2, "ls-add2": 2, "ls-add1": 2, tables: 1, tbd: 1, xeq: 2, xeq2: 2, xeq3: 2, xeq: 2, review: 1, add: 1, mul: 1, share: 1, money: 1, units: 1,
               time: 2, logic: 2, multi: 2, mul2: 2, add2: 2, brk1: 2, brk2: 2,
               compound: 3, big3: 3, big4: 3, swamp: 3, brk3: 3, brk4: 3, brk5: 3 };
  var GEM_TIER = [0, 6, 9, 12];         /* 💎 за першу спробу без купівлі підказки — легасі, ставку задає LESSON_GEMS */
  var LESSON_GEMS = 3;                  /* 💎 за кожну правильну відповідь у задачі (30.11.2026) */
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
{ id: "tables", emoji: "<img src=\"art/sec_logic.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Таблиці та дані · 1", color: "#12b5c4",
      sub: "Читай таблицю, знаходь пропущене",
      ids: ["tb_vel4", "tb_bud535", "tb_bud535c", "tb_bud535d", "tb_bud535e", "tb_bud535b", "tb_bud535f", "tb_bud535g", "tb_gis_p30", "tb_gis_p31", "tb_gis_p31b", "tb_bog_p90"] },
{ id: "tables-2", emoji: "<img src=\"art/sec_logic.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Таблиці та дані · 2", color: "#12b5c4",
      sub: "Читай таблицю, знаходь пропущене",
      ids: ["tb_bog2_p18", "tb_bog2_p18b", "tb_zai_p63", "tb_ls_p49", "tb_kozak_p42", "tb_gis2_p76", "tb_gis2_p76b"] },
{ id: "add", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Додавання й віднімання · 1", color: "#58cc02",
      sub: "Скільки всього, на скільки більше",
      ids: ["am8_pinecones_pc", "am11_pebbles_pb", "am10_wool_wl", "am10_buses_bs2", "am10_school_party_sv", "am7_checkers_ck", "pies_amphibia_video", "am8_cats_kt"] },
{ id: "add-2", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Додавання й віднімання · 2", color: "#58cc02",
      sub: "Скільки всього, на скільки більше",
      ids: ["am9_baskets_bk", "am12_classes_cl2", "am12_beach_pb2", "am14_house_hs2", "gis33_1", "ol1_p6_8", "gs1_p22_23", "gs1_p36_4"] },
{ id: "mul", emoji: "<img src=\"art/sec_mul.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Множення й ділення", color: "#ff7a6b",
      sub: "У скільки разів, по скільки в кожному",
      ids: ["am11_potatoes_pt", "am6_turkey_tg", "am2_birds_b2", "am9_starch_st", "am8_aquarium_aq", "am8_paper_pp", "am9_notebooks_nb", "am9_polygons_pg", "am3_beads_bd", "am3_circus_cc", "am3_juggling_jg", "am9_squirrel_sq", "ol1_p22_111", "gs1_p65_3", "gs1_p73_12"] },
{ id: "share", emoji: "<img src=\"art/sec_share.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Поділ порівну · 1", color: "#ffc800",
      sub: "Розклали порівну, розділили на частини",
      ids: ["am12_toys_ty2", "am12_nuts_nt", "am12_bottles_bt", "am13_sweaters_sw2", "am13_trees_tr2", "am13_boats_bn", "am13_buttons_kn", "am14_onions_on", "am14_raspberry_rs"] },
{ id: "share-2", emoji: "<img src=\"art/sec_share.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Поділ порівну · 2", color: "#ffc800",
      sub: "Розклали порівну, розділили на частини",
      ids: ["am14_milk_ml", "am14_apples_ap2", "am15_currants_cr2", "gis207_1", "ol1_p32_174", "ol1_p32_175", "ol1_p32_178", "gs1_p213_5", "gs2_p25_6"] },
{ id: "money", emoji: "<img src=\"art/sec_money.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Гроші та покупки · 1", color: "#ce82ff",
      sub: "Ціна, кількість, решта",
      ids: ["am8_candy_cn", "am8_marker_mk", "am8_balloons_bl", "am9_balls_bs", "am4_croissants_cr", "am5_sofia_sf", "am10_money_ol", "am2_bun_u2", "am13_sweets_cn2", "am13_stickers_st2"] },
{ id: "money-2", emoji: "<img src=\"art/sec_money.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Гроші та покупки · 2", color: "#ce82ff",
      sub: "Ціна, кількість, решта",
      ids: ["am13_groceries_mm", "am7_tickets_tk", "gis79_5", "gis205_1", "gis213_6", "gis220_3", "ol1_p42_235", "ol1_p74_430", "gs2_p13_1", "gs2_p44_8"] },
{ id: "units", emoji: "<img src=\"art/sec_units.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Маса, об'єм, довжина · 1", color: "#ff9600",
      sub: "Кілограми, літри, сантиметри",
      ids: ["am8_heron_hr", "am4_wolf_wf", "am3_kitten_kt", "am6_cistern_ct", "am6_engine_en", "am12_engine_en2", "am14_juice_jc", "am14_canteen_ct2", "am15_milking_mk2", "am15_jugs_jg2", "am15_potatoes_pt2"] },
{ id: "units-2", emoji: "<img src=\"art/sec_units.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Маса, об'єм, довжина · 2", color: "#ff9600",
      sub: "Кілограми, літри, сантиметри",
      ids: ["am8_polyline_pl", "gis140_9", "ol1_p14_56", "ol1_p43_239", "am20_apples_ap", "am20_mandarins_mn", "am20_starch_st", "am20_pears_pe", "gs1_p188_4", "gs1_p198_35", "gs1_p200_7"] },
{ id: "time", emoji: "<img src=\"art/sec_time.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Час і відстань · 1", color: "#ff4b4b",
      sub: "Години, хвилини, доби, швидше-повільніше",
      ids: ["am10_cat_sleep_cat2", "am10_vacation_kh", "am6_school_walk_sw", "am12_lviv_lv", "am13_lesson_ls", "am13_sandwiches_sd", "am15_dolls_dl", "am6_scooter_sc", "am13_medals_md", "am14_bus_bs3", "am15_carousel_cs", "am15_bikes_bk3", "gis96_1"] },
{ id: "time-2", emoji: "<img src=\"art/sec_time.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Час і відстань · 2", color: "#ff4b4b",
      sub: "Години, хвилини, доби, швидше-повільніше",
      ids: ["gis96_2", "gt2_p94_9", "gt2_p102_6", "gt2_p103_3", "gt2_p105_8", "gt2_p99_11", "ls2_p22_201", "ol1_p102_3", "bt1_p39_5", "bt1_p64_3", "bt1_p66_1", "bt1_p66_2", "bt1_p67_5"] },
{ id: "time-3", emoji: "<img src=\"art/sec_time.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Час і відстань · 3", color: "#ff4b4b",
      sub: "Години, хвилини, доби, швидше-повільніше",
      ids: ["bt1_p67_6", "bt1_p68_7", "bt2_p144_2a", "bt2_p144_2b", "bt2_p144_3", "bt2_p145_4", "bt2_p146_a", "bt2_p146_b", "za2_p87_1", "za2_p88_2", "bt1_p53_14", "bt1_p133_10", "bt1_p136_6"] },
{ id: "compound", emoji: "<img src=\"art/sec_compound.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Складені задачі · 1", color: "#58cc02",
      sub: "Кілька дій поспіль — як у підручнику",
      ids: ["am11_weavers_wv", "am11_houses_hs", "am11_basket_bk2", "am11_sugar_sg", "am11_trains_tr", "am11_pears_pr", "am11_flamingo_fl2", "am11_nails_nl", "am8_cakes_ck2", "am10_herbarium_hb", "am10_flowerbed_fl"] },
{ id: "compound-2", emoji: "<img src=\"art/sec_compound.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Складені задачі · 2", color: "#58cc02",
      sub: "Кілька дій поспіль — як у підручнику",
      ids: ["am4_sewing_sw", "gis22_2", "gis46_2", "gis63_5", "gis67_6", "gis71_6", "gis113_8", "gis166_8", "gis168_6", "gis171_7", "gis172_10"] },
{ id: "compound-3", emoji: "<img src=\"art/sec_compound.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Складені задачі · 3", color: "#58cc02",
      sub: "Кілька дій поспіль — як у підручнику",
      ids: ["gis210_3", "gis210_4", "gis228_14", "ol1_p10_31", "ol1_p27_151", "ol1_p34_191", "gs1_p186_7", "gs1_p187_8", "gs2_p35_1"] },
{ id: "multi", emoji: "<img src=\"art/sec_multi.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Задачі на кілька дій · 1", color: "#c39cff",
      sub: "Спочатку одне, потім друге",
      ids: ["am2_parts_w2", "am6_dumplings_dm", "am12_garden_gr", "am12_concert_cc2", "am12_chestnuts_ch", "am14_rabbits_rb", "am15_fishermen_fs", "am15_newspapers_np", "am15_garages_gr2", "am9_hedgehog_hg"] },
{ id: "multi-2", emoji: "<img src=\"art/sec_multi.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Задачі на кілька дій · 2", color: "#c39cff",
      sub: "Спочатку одне, потім друге",
      ids: ["am9_shirts_dr", "am9_haystacks_br", "gis61_9", "gis215_4", "ol1_p36_202", "ol1_p46_256", "ol1_p63_364", "am20_notebooks_nb", "am20_jugs_ju", "gs2_p90_7"] },
{ id: "logic", emoji: "<img src=\"art/sec_logic.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Логіка й кмітливість · 1", color: "#ffc800",
      sub: "Задачі-жарти й ті, де треба подумати",
      ids: ["am9_fruits_fr", "am9_numbers_nm", "am3_cheese_ch", "am_school_as", "am_school_as_b", "flowers_am_video", "am2_dress_d2", "am2_pencils_p2", "am6_recycle_rc"] },
{ id: "logic-2", emoji: "<img src=\"art/sec_logic.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Логіка й кмітливість · 2", color: "#ffc800",
      sub: "Задачі-жарти й ті, де треба подумати",
      ids: ["am10_dogs_dog", "am10_kittens_kt2", "am14_classes2_cls", "gis215_5", "gis215_6", "gis215_8", "ol1_p67_389", "gs1_p64_10"] },
{ id: "mul2", emoji: "<img src=\"art/sec_mul2.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Множення й ділення · поглиблене", color: "#ff9f68",
      sub: "Ділення на частини, кратне порівняння, кілька дій",
      ids: ["am16_garlands_gl", "am16_dresses_dr2", "am16_peas_ps", "am16_stools_st3", "am16_panda_pd", "am16_reserve_rv", "am16_entrances_en3", "am16_age_ag", "am16_money2_tm", "am16_sugar2_sg2", "gis226_1", "ol1_p65_1"] },
{ id: "add2", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Додавання й віднімання · поглиблене", color: "#58cc02",
      sub: "Великі числа й кілька дій",
      ids: ["am17_pencils_pn", "am17_asters_as2", "am17_vegetables_vg", "am17_theatre_th", "am17_pumpkins_pk", "am17_pastries_pt3", "am17_lindens_ld", "am17_school_sc", "am17_bricks_br", "am17_village_vl", "ol1_p78_457", "gs1_p22_43", "gs1_p79_4"] },
{ id: "big3", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Великі числа й кілька дій · 1", color: "#ff9f68",
      sub: "Сотні, кілька дій поспіль, непряма форма",
      ids: ["am18_juice2_js", "am18_raspberry_ml", "am18_milk_bd", "am18_dolls_mt", "am18_napkins_sv", "am18_bookshop_bk", "am18_drawings_nd", "am18_pines_ps", "am18_cows_kr", "am18_pies_pr"] },
{ id: "big3-2", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Великі числа й кілька дій · 2", color: "#ff9f68",
      sub: "Сотні, кілька дій поспіль, непряма форма",
      ids: ["gis152_8", "gis157_1", "ol1_p66_379", "ol1_p73_422", "am20_bears_br", "am20_windmill_wm", "am20_trees_tr", "am20_factory_fc", "gs2_p61_4", "gs2_p62_8"] },
{ id: "big4", emoji: "<img src=\"art/sec_logic.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Великі числа · 2", color: "#c39cff",
      sub: "Рух, порівняння, кілька дій з трицифровими",
      ids: ["am19_bus_bs", "am19_ships_sh", "am19_fish_fh", "am19_parcels_pc", "am19_rain_rn", "am19_birches_br", "am19_strawberry_sb", "am19_linen_ln", "am19_chestnuts_ch", "am19_snowplow_sp", "gis201_10", "gis205_6"] },
{ id: "swamp", emoji: "<img src=\"art/sec_multi.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Задачі в болоті", color: "#f4a259",
      sub: "Разів менше, частини й кілька дій",
      ids: ["am21_skate_st", "am21_bus_bs", "am21_flour_fl", "am21_tourists_tr", "am21_wire_wr", "am21_nursery_ns", "am21_fish_fs", "am21_tickets_tk", "am21_chairs_ch", "am21_post_ps"] },
{ id: "brk4", emoji: "<img src=\"art/sec_compound.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Дужки у задачах", color: "#ce82ff",
      sub: "Запиши виразом із дужками",
      ids: ["br19", "br20", "br21", "br22", "br23", "br24", "br11", "br12", "br14", "br15", "br17"] },
{ id: "brk1", emoji: "<img src=\"art/sec_compound.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Дужки · ділення на 2, 3, 4", color: "#1cb0f6",
      sub: "Спершу різниця в дужках, потім ділення",
      ids: ["br25", "br26", "br27", "br28", "br29", "br30", "br31", "br32", "br33", "br34", "br35", "br36"] },
{ id: "brk2", emoji: "<img src=\"art/sec_compound.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Дужки · ділення на 5, 6, 7", color: "#3f8cff",
      sub: "Ті самі дужки, тільки дільник більший",
      ids: ["br37", "br38", "br39", "br40", "br41", "br42", "br43", "br44", "br45", "br46", "br47", "br48"] },
{ id: "brk3", emoji: "<img src=\"art/sec_compound.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Дужки · ділення на 8, 9 і добуток", color: "#7c5cff",
      sub: "Дужки з добутком і часткою",
      ids: ["br49", "br50", "br51", "br52", "br53", "br10", "br13", "br16", "br18"] },
{ id: "brk5", emoji: "<img src=\"art/sec_compound.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Дужки й порядок дій", color: "#ff4b4b",
      sub: "Дві дії в дужках — найскладніше",
      ids: ["br01", "br02", "br03", "br04", "br05", "br06", "br07", "br08", "br09"] },
{ id: "xeq", emoji: "<img src=\"art/sec_mul.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Ікси з підручників", color: "#ff9f40",
      sub: "Рівняння з книжок: знайди невідоме x",
      ids: ["xeq01", "xeq02", "xeq03", "xeq04", "xeq05", "xeq06", "xeq07", "xeq08", "xeq09", "xeq10", "xeq11", "xeq12", "xeq13"] },
{ id: "xeq2", emoji: "<img src=\"art/sec_mul.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Ікси · 2: мінус і ділення на x", color: "#ffb84d",
      sub: "Відʼємник і дільник невідомі — знайди x",
      ids: ["xeq201", "xeq202", "xeq203", "xeq204", "xeq205", "xeq206", "xeq207", "xeq208", "xeq209", "xeq210", "xeq211", "xeq212", "xeq213"] },
{ id: "tbd", emoji: "<img src=\"art/sec_logic.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Таблиці у житті", color: "#2fbf8f",
      sub: "Зміни, відстані, груші та квитки",
      ids: ["tbd01", "tbd02", "tbd03", "tbd04", "tbd05", "tbd06", "tbd07", "tbd08", "tbd09", "tbd10", "tbd11", "tbd12", "tbd13", "tbd14", "tbd15"] },
{ id: "xeq3", emoji: "<img src=\"art/sec_mul.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Задача з іксами", color: "#ffcf4d",
      sub: "Сюжетна задача: невідоме число — це x",
      ids: ["xeq301", "xeq302", "xeq303", "xeq304", "xeq305", "xeq306", "xeq307", "xeq308", "xeq309", "xeq310", "xeq311", "xeq312", "xeq313"] },
{ id: "ls-add1", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Додавання й віднімання стовпчиком · Лишенко 1", color: "#2ea36b",
      sub: "Більші числа — спокійно, крок за кроком",
      ids: ["ls2_4", "ls2_10", "ls2_13", "ls2_26", "ls2_36", "ls2_37", "ls2_38", "ls2_39", "ls2_52", "ls2_63", "ls2_76", "ls2_80", "ls2_83", "ls2_92", "ls2_98"] },
{ id: "ls-add2", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Додавання й віднімання стовпчиком · Лишенко 2", color: "#2ea36b",
      sub: "Більші числа — спокійно, крок за кроком",
      ids: ["ls2_106", "ls2_108", "ls2_125", "ls2_130", "ls2_137", "ls2_151", "ls2_155", "ls2_163", "ls2_165", "ls2_171", "ls2_173", "ls2_174", "ls2_182", "ls2_189", "ls2_194"] },
{ id: "ls-mul1", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Множення й ділення · Лишенко 1", color: "#ff7a6b",
      sub: "Множення міцне — ділення легше",
      ids: ["ls2_203", "ls2_208", "ls2_230", "ls2_231", "ls2_235", "ls2_237", "ls2_240", "ls2_243", "ls2_255", "ls2_256", "ls2_267", "ls2_269", "ls2_272", "ls2_277", "ls2_279"] },
{ id: "ls-mul2", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Множення й ділення · Лишенко 2", color: "#ff7a6b",
      sub: "Множення міцне — ділення легше",
      ids: ["ls2_285", "ls2_286", "ls2_288", "ls2_289", "ls2_296", "ls2_302", "ls2_304", "ls2_307", "ls2_313", "ls2_319", "ls2_320", "ls2_325", "ls2_330", "ls2_332", "ls2_333"] },
{ id: "ls-mul3", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Множення й ділення · Лишенко 3", color: "#ff7a6b",
      sub: "Множення міцне — ділення легше",
      ids: ["ls2_335", "ls2_338", "ls2_339", "ls2_343", "ls2_346", "ls2_349", "ls2_351", "ls2_356", "ls2_359", "ls2_360", "ls2_373", "ls2_376", "ls2_378", "ls2_379", "ls2_381"] },
{ id: "ls-mul4", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Множення й ділення · Лишенко 4", color: "#ff7a6b",
      sub: "Множення міцне — ділення легше",
      ids: ["ls2_382", "ls2_387", "ls2_393", "ls2_400", "ls2_401", "ls2_404", "ls2_407", "ls2_415", "ls2_419", "ls2_420", "ls2_433", "ls2_441", "ls2_442", "ls2_446", "ls2_457"] },
{ id: "ls-mul5", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Множення й ділення · Лишенко 5", color: "#ff7a6b",
      sub: "Множення міцне — ділення легше",
      ids: ["ls2_466", "ls2_468", "ls2_473", "ls2_474", "ls2_475", "ls2_477", "ls2_479", "ls2_482", "ls2_487", "ls2_501", "ls2_504", "ls2_506", "ls2_507", "ls2_512", "ls2_518"] },
{ id: "ls-mul6", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Множення й ділення · Лишенко 6", color: "#ff7a6b",
      sub: "Множення міцне — ділення легше",
      ids: ["ls2_523", "ls2_525", "ls2_526", "ls2_528", "ls2_529", "ls2_530", "ls2_535", "ls2_539", "ls2_540", "ls2_543", "ls2_544", "ls2_545"] },
{ id: "ls-parts", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Частини цілого", color: "#0aa3b8",
      sub: "Половинки, третини й четвертинки",
      ids: ["ls2_551", "ls2_553", "ls2_564", "ls2_566", "ls2_567", "ls2_570", "ls2_576", "ls2_582", "ls2_583", "ls2_584", "ls2_585", "ls2_587", "ls2_593"] },
{ id: "ls-rem", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Ділення з остачею", color: "#e67e22",
      sub: "Не поділилося рівно — рахуємо остачу",
      ids: ["ls2_599", "ls2_605", "ls2_612", "ls2_616", "ls2_621", "ls2_622", "ls2_623", "ls2_634", "ls2_640", "ls2_642", "ls2_647", "ls2_648"] },
{ id: "ls-rev1", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Повторення · Лишенко 1", color: "#7c6cf5",
      sub: "Усе вивчене — ще раз для міцності",
      ids: ["ls2_654", "ls2_655", "ls2_656", "ls2_657", "ls2_658", "ls2_659", "ls2_663", "ls2_665", "ls2_666", "ls2_669", "ls2_673", "ls2_674", "ls2_675", "ls2_679", "ls2_688"] },
{ id: "ls-rev2", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Повторення · Лишенко 2", color: "#7c6cf5",
      sub: "Усе вивчене — ще раз для міцності",
      ids: ["ls2_692", "ls2_694", "ls2_702", "ls2_711", "ls2_717", "ls2_728"] },
{ id: "bud-add1", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Додавання й віднімання · Будна 1", color: "#2ea36b",
      sub: "Більші числа — спокійно, крок за кроком",
      ids: ["bud2_120", "bud2_121", "bud2_32", "bud2_9", "bud2_44", "bud2_85", "bud2_94", "bud2_17", "bud2_151", "bud2_162", "bud2_175"] },
{ id: "bud-mul1", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Множення й ділення · Будна 1", color: "#ff7a6b",
      sub: "Множення міцне — ділення легше",
      ids: ["bud2_243", "bud2_257", "bud2_274", "bud2_289", "bud2_317", "bud2_381"] },
{ id: "bud-mul2", emoji: "<img src=\"art/sec_add.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Множення й ділення · Будна 2", color: "#ff7a6b",
      sub: "Множення міцне — ділення легше",
      ids: ["bud2_64", "bud2_67", "bud2_68", "bud2_507", "bud2_517", "bud2_628"] },
{ id: "review", emoji: "<img src=\"art/sec_logic.webp?v=20261120b\" class=\"secico\" alt=\"\">", title: "Повторення", color: "#7c6cf5",
      sub: "Задача, рівняння, периметр, діаграма",
      ids: ["rev_steps", "rev_equation", "rev_perimeter", "rev_chart"] }
  ];;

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
    /* підлога серії 17: ніколи не знімається, тільки росте */
    if (p.streak < MIN_STREAK) { p.streak = MIN_STREAK; p.last = p.last || todayStr(); }
    p.gems = p.gems || 0;
    p.lives = typeof p.lives === "number" ? p.lives : MAX_LIVES;
    p.livesDate = p.livesDate || todayStr();
    p.weekXp = p.weekXp || 0;
    p.weekStart = p.weekStart || mondayStr();
    p.profile = p.profile || {};
    p.profile.name = p.profile.name || "Тімчик";
    p.profile.avatar = p.profile.avatar || AVATAR_BASE[0];   /* герой за замовчуванням — Тімко */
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
    if (p.stats.part1Done === undefined) { p.stats.part1Done = false; }
    if (p.stats.part2Done === undefined) { p.stats.part2Done = false; }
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
    powersOf(p);                    /* суперсили: дефолти стану в профілі */
    p.hUse = p.hUse || {};
    squadOf(p);                     /* загін: 3 слоти, тільки куплені персонажі */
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
      var regenMs = LIFE_REGEN_MS;
      var rg = helperBest(p, "regen");
      if (rg) { regenMs = rg.f.min * 60000; }
      var lr = Math.floor((Date.now() - p.livesTs) / regenMs);
      if (lr > 0) { p.lives = Math.min(MAX_LIVES, p.lives + lr); p.livesTs += lr * regenMs; }
    }
    if (p.livesDate !== todayStr()) {
      p.livesDate = todayStr();
      if (p.lives < LIFE_DAY_MIN) { p.lives = LIFE_DAY_MIN; p.livesTs = Date.now(); }
    }
    /* 💚 помічник із серцем: +1 ❤️ раз на день, коли є втрати */
    if (p.lives < MAX_LIVES) {
      var hb = helperBest(p, "heart");
      if (hb && quotaLeftP(p, hb.h.f, "heart", hb.f.per || "day", hb.f.n || 1) > 0) {
        p.lives += 1;
        useQuotaP(p, hb.h.f, "heart", hb.f.per || "day", hb.f.n || 1);
        p.heartBy = hb.h.n;
        save(p);
      }
    }
    if (p.weekStart !== mondayStr()) { p.weekXp = 0; p.weekStart = mondayStr(); }
    var t = todayStr();
    /* ❄️ заморозка серії: рівно один пропущений день не рве серію */
    if (p.last && p.last === addDays(t, -2) && p.freezeFor !== t) {
      var freezeOk = false;
      if (p.powers.freezes > 0) { p.powers.freezes -= 1; freezeOk = true; }
      else {
        var fb = helperBest(p, "freeze");
        if (fb && quotaLeftP(p, fb.h.f, "freeze", fb.f.per || "week", fb.f.n || 1) > 0) {
          useQuotaP(p, fb.h.f, "freeze", fb.f.per || "week", fb.f.n || 1);
          p.freezeBy = fb.h.n;
          freezeOk = true;
        }
      }
      if (freezeOk) {
        p.last = addDays(t, -1);
        p.freezeFor = t;
        save(p);
      }
    }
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

    /* пониження ліги: скасовано (Пан Роман, 04.12.2026 — «лігу теж» не знімати);
       XP лишається назавжди, idle-демоції більше немає */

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
     пласка ставка 3 💎 за правильну відповідь; спроба впливає лише на картку */
  function tierOf(id) {
    var pos = positionOf(id);
    if (!pos) { return 1; }
    return DIFF[SECTIONS[pos.section].id] || 1;
  }
  function taskReward(id, opts) {
    opts = opts || {};
    var tier = tierOf(id);
    var al = load().album || {};
    /* 3 💎 за кожну правильну відповідь у задачі (30.11.2026 — Пан Роман);
       спроба й куплена підказка на суму не впливають, змінюється лише картка */
    var gems = LESSON_GEMS, card;
    if (opts.repeat) {
      /* повторна задача зі «Слабких місць» — та сама ставка, але двічі 🥇 не зіграти */
      gems = al[id] === "gold" ? 2 : LESSON_GEMS;
      card = opts.first ? "gold" : "bronze";
    } else if (opts.assist) { card = "bronze"; }
    else if (opts.first) { card = "gold"; }
    else { card = "silver"; }
    return { gems: gems, xp: 5, card: card, tier: tier };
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
  /* кубок розділу — фіксована нагорода 15 💎 за кожен пройдений розділ */
  var CUP_GEMS = 15;
  var PART_GEMS = 100;          /* скарбниця першої частини (на карті): +100 💎 */
  var PART_HP = 100;            /* +100 HP; 1 ❤️ = 10 HP, тож повне здоров'я */
  function cupReward(size) { return CUP_GEMS; }
  function partReward() { return { gems: PART_GEMS, hp: PART_HP, lives: Math.ceil(PART_HP / 10) }; }
  /* скарбниця частини на карті: відкривається вручну, коли ОПШЛЮВАННЯ (розділ) повністю пройдено */
  /* межа частин: частина 2 починається з першого розділу «Лишенка» (ls-*); усе до нього — частина 1,
     усі пізніші партії (ls-, bud-, review) — частина 2 */
  function part2StartIndex() {
    for (var i = 0; i < SECTIONS.length; i++) {
      if (SECTIONS[i].id.indexOf("ls-") === 0) { return i; }
    }
    return SECTIONS.length;
  }
  function partOfSection(si) { return si >= part2StartIndex() ? 2 : 1; }
  /* останній розділ частини: для 1 — розділ перед початком 2-ї, для 2 — останній перед «Повторенням» */
  function partLastSectionIndex(which) {
    var s2 = part2StartIndex();
    if (which === 1) { return s2 > 0 ? s2 - 1 : -1; }
    for (var i = SECTIONS.length - 1; i >= s2; i--) {
      if (SECTIONS[i].id !== "review") { return i; }
    }
    return -1;
  }
  function claimPartChest(which) {
    var p = load();
    var secIdx = partLastSectionIndex(which);
    var key = which === 2 ? "part2Done" : "part1Done";
    var sec = secIdx >= 0 ? SECTIONS[secIdx] : null;
    if (!sec || p.stats[key]) { return null; }
    var prog = sectionProgress(p, sec);
    if (prog.done < prog.total) { return null; }
    var r = partReward();
    p.gems += r.gems;
    p.lives = Math.min(MAX_LIVES, p.lives + r.lives);
    p.livesTs = Date.now();
    p.stats[key] = true;
    save(p);
    return { gems: r.gems, hp: r.hp, lives: r.lives, title: sec.title };
  }
  /* ---------- брама розділу: наступний розділ відкривається після 80% попереднього ---------- */
  var SECTION_GATE = 0.8;
  function gateNeed(total) { return Math.max(1, Math.ceil(total * SECTION_GATE)); }
  function sectionUnlocked(p, si) {
    var w = p.powers || {};
    if (w.adv && w.adv[si]) { return true; }          /* 🔑 куплений ключ-аванс */
    if (bridgeSi(p) === si) { return true; }           /* 🌉 мостик: 5 хвилин проби */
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
    if (bridgeSi(p) === pos.section) { return true; }  /* проба: будь-який вузол розділу */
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
    var repeatFree = false;
    if (wasRepeat) {
      var lb = helperBest(p, "learn", "repeat");
      if (lb && quotaLeftP(p, lb.h.f, "learn:repeat", lb.f.per || "day", lb.f.n || 1) > 0) {
        useQuotaP(p, lb.h.f, "learn:repeat", lb.f.per || "day", lb.f.n || 1);
        repeatFree = true;
      }
    }
    var rw = opts.reward || taskReward(id, { first: perfect, assist: !!opts.assist,
                                             repeat: wasRepeat && !repeatFree });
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
    var xp = rw.xp * boostMul(p);   // пласко 5 XP за правильну відповідь (2.12.2026); зілля подвоєння ×2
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
        gems += gemBonusP(p, "cup").amt;      /* Лейф / Олівія: +💎 до кубка */
        trophy = { title: s.title, emoji: s.emoji, reward: cup };
        /* скарбниця першої частини: рахунок не тут — її відкривають окремо на карті */
      }
    }
    gems += gemBonusP(p, "lesson").amt;      /* Олеся / Стампі: +💎 за урок */
    p.gems += gems;
    if (p.last !== t) {
      /* серія НЕ згорає: пропуск дня не скидає — або +1, або тримаємо як є (Пан Роман, 04.12.2026) */
      p.streak = Math.max(p.streak || 0, (p.last === addDays(t, -1) ? (p.streak || 0) + 1 : p.streak || 1));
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
        if (lessonOpen(p, k) && bridgeSi(p) !== SEQ[k].section) { pick = k; break; }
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
    if (rec.id === id && !rec.done) {
      rec.done = true;
      p.gems += TASK_OF_DAY_GEMS;
      gain = TASK_OF_DAY_GEMS;
      var dg = gemBonusP(p, "daily");   /* Мер Тодстул: +2 💎 за задачу дня */
      gain += dg.amt;
      p.gems += dg.amt;
    }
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
    var xp = correct ? 5 : 0;   // 5 XP за правильну відповідь (30.11.2026 — Пан Роман); зілля подвоєння НЕ діє на тренування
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
    if (correct) {
      var gp = gemBonusP(p, "practice");   /* Матвій / Бреддок: 💎 за тренування */
      if (gp.amt) { p.gems = (p.gems || 0) + gp.amt; }
    }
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
    /* Медді / Соггі Джо: помилка не потрапляє у «слабкі місця» */
    var lm = helperBest(p, "learn", "mistake") || helperBest(p, "learn", "practice");
    if (lm && quotaLeftP(p, lm.h.f, "learn", lm.f.per || "day", lm.f.n || 1) > 0) {
      useQuotaP(p, lm.h.f, "learn", lm.f.per || "day", lm.f.n || 1);
      save(p);
      return;
    }
    p.mistakes = (p.mistakes || []).filter(function (m) { return m.q !== item.q; });
    p.mistakes.unshift({ mode: mode || "", q: String(item.q).slice(0, 240), a: String(item.a).slice(0, 120) });
    if (p.mistakes.length > 40) { p.mistakes.length = 40; }
    save(p);
  }
  function mistakes(p) { return (p && p.mistakes) || []; }
  /* x-помилка уроку: зберігається окремо, повертається як крок у тому самому уроці */
  function markX(taskId, q, a) {
    var p = load();
    if (!taskId || !q) { return; }
    p.mistakes = (p.mistakes || []).filter(function (m) { return !(m.x && m.taskId === taskId); });
    p.mistakes.unshift({ mode: "x", x: true, taskId: String(taskId), q: String(q).slice(0, 240), a: String(a).slice(0, 120) });
    if (p.mistakes.length > 40) { p.mistakes.length = 40; }
    save(p);
  }
  /* x-повтор пройдено — позначка done лишається в памʼяті (без нескінченного повторення),
     але помилка більше не повертається як крок уроку */
  function markXDone(taskId, q) {
    var p = load();
    p.mistakes = (p.mistakes || []).map(function (m) {
      if (m.x && m.taskId === taskId && m.q === q) { return Object.assign({}, m, { done: true }); }
      return m;
    });
    save(p);
  }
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
    out.streak = Math.max(MIN_STREAK, Math.round(num(raw.streak, 0, 0, 3650)));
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
    var av = String((raw.profile && raw.profile.avatar) || AVATAR_BASE[0]);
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
                  sec: Math.round(num(st.sec, 0, 0, 1e9)), days: {}, sectionsDone: {}, part1Done: !!st.part1Done, part2Done: !!st.part2Done };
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
    /* відкриті скрині: без цього бекап «воскрешає» скрині й губить «Скарбничника» */
    var chs = Array.isArray(raw.chests) ? raw.chests : [];
    out.chests = [];
    chs.forEach(function (c) {
      if (c && isFinite(c.i) && c.i >= 0 && c.i < SEQ.length) { out.chests.push({ i: Math.round(c.i), opened: !!c.opened }); }
    });
    if (isFinite(raw.chestsV)) { out.chestsV = Math.round(raw.chestsV); }
    if (typeof raw.chestsSig === "string" && raw.chestsSig.length < 60) { out.chestsSig = raw.chestsSig; }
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
    /* суперсили: без цього бекап губить щити, заморозки й альбом ліг */
    out.powers = {};
    var pw = (raw.powers && typeof raw.powers === "object") ? raw.powers : {};
    out.powers.shields = Math.round(num(pw.shields, 0, 0, 3));
    out.powers.thoughts = Math.round(num(pw.thoughts, 0, 0, 3));
    out.powers.freezes = Math.round(num(pw.freezes, 0, 0, 1));
    out.powers.bridgeSi = Math.round(num(pw.bridgeSi, -1, -1, Math.max(0, SECTIONS.length - 1)));
    out.powers.bridgeUntil = Math.max(0, Math.min(Number(pw.bridgeUntil) || 0, Date.now() + 10 * 60 * 1000));
    out.powers.adv = {};
    var ad = (pw.adv && typeof pw.adv === "object") ? pw.adv : {};
    Object.keys(ad).forEach(function (k) {
      var i = Number(k);
      if (ad[k] && i >= 0 && i < SECTIONS.length) { out.powers.adv[i] = true; }
    });
    out.powers.leagues = {};
    var lc = (pw.leagues && typeof pw.leagues === "object") ? pw.leagues : {};
    Object.keys(lc).forEach(function (k) {
      var i = Number(k);
      if (lc[k] && i >= 0 && i < LEAGUES.length) { out.powers.leagues[i] = true; }
    });
    out.powers.albumAll = !!pw.albumAll;
    out.powers.themes = {};
    var tm = (pw.themes && typeof pw.themes === "object") ? pw.themes : {};
    THEMES.forEach(function (x) { if (tm[x.id]) { out.powers.themes[x.id] = true; } });
    out.powers.theme = out.powers.themes[pw.theme] ? pw.theme : "";
    out.powers.emblems = {};
    var em = (pw.emblems && typeof pw.emblems === "object") ? pw.emblems : {};
    EMBLEMS.forEach(function (x) { if (em[x.id]) { out.powers.emblems[x.id] = true; } });
    out.powers.emblem = out.powers.emblems[pw.emblem] ? pw.emblem : "";
    out.powers.hourglassAt = Math.max(0, Math.min(Number(pw.hourglassAt) || 0, Date.now()));
    out.freezeFor = date(pw.freezeFor, null);
    /* загін друзів і квоти їхніх сил */
    out.squad = [];
    var sq = Array.isArray(raw.squad) ? raw.squad : [];
    for (var qi = 0; qi < 3; qi++) {
      var sqf = sq[qi];
      out.squad.push((typeof sqf === "string" && sqf.indexOf("avatars/") === 0 &&
                      out.ownedAvatars.indexOf(sqf) > -1) ? sqf : null);
    }
    out.hUse = {};
    var hu = (raw.hUse && typeof raw.hUse === "object") ? raw.hUse : {};
    Object.keys(hu).forEach(function (k) {
      if (!/^[a-z0-9_\-]+:[a-z0-9:]+$/i.test(k) || k.length > 60) { return; }
      var u = hu[k];
      if (!u || typeof u !== "object") { return; }
      var cu = { n: Math.round(num(u.n, 0, 0, 999)) };
      ["d", "w", "m"].forEach(function (fld) {
        if (typeof u[fld] === "string") { cu[fld] = u[fld].slice(0, 10); }
      });
      out.hUse[k] = cu;
    });

    out.repeat = {};
    var rp = (raw.repeat && typeof raw.repeat === "object") ? raw.repeat : {};
    Object.keys(rp).forEach(function (k) { if (/^[a-z0-9_]{1,60}$/i.test(k)) { out.repeat[k] = date(rp[k], t); } });
    out.mistakes = [];
    var ms = Array.isArray(raw.mistakes) ? raw.mistakes : [];
    for (var mi = 0; mi < Math.min(ms.length, 40); mi++) {
      if (ms[mi] && ms[mi].q) {
        var mm = { mode: String(ms[mi].mode || "").slice(0, 20),
                   q: String(ms[mi].q).slice(0, 240), a: String(ms[mi].a).slice(0, 120) };
        if (ms[mi].x) { mm.x = true; mm.taskId = String(ms[mi].taskId || "").slice(0, 40); if (ms[mi].done) { mm.done = true; } }
        out.mistakes.push(mm);
      }
    }
    /* згортання розділів на карті */
    for (var fld in { expandedSec:1, collapsedSec:1 }) {
      var src = raw[fld];
      if (src && typeof src === "object") {
        out[fld] = {};
        Object.keys(src).forEach(function (k) {
          var n = parseInt(k, 10);
          if (!isNaN(n)) { out[fld][n] = !!src[k]; }
        });
      } else { out[fld] = {}; }
    }
    out.trainAt = {};
    var ta = (raw.trainAt && typeof raw.trainAt === "object") ? raw.trainAt : {};
    MODES_OK.forEach(function (k) { if (ta[k]) { out.trainAt[k] = num(ta[k], 0, 0, Date.now()); } });
    return out;
  }
  var MODES_OK = ["add", "sub", "mul", "div", "big", "chain", "paren", "times", "mix", "cmp"];
  var SECTION_SHADE = { "bud-add1": "#2ea36b", "bud-mul1": "#ff7a6b", "bud-mul2": "#ff7a6b", "ls-rev2": "#7c6cf5", "ls-rev1": "#7c6cf5", "ls-rem": "#e67e22", "ls-parts": "#0aa3b8", "ls-mul6": "#ff7a6b", "ls-mul5": "#ff7a6b", "ls-mul4": "#ff7a6b", "ls-mul3": "#ff7a6b", "ls-mul2": "#ff7a6b", "ls-mul1": "#ff7a6b", "ls-add2": "#2ea36b", "ls-add1": "#2ea36b", tables: "#0a8f9c", tbd: "#0e7f5f", xeq: "#d97a1f", xeq2: "#b3560f", xeq3: "#c99700", xeq: "#d97a1f", add: "#46a302", mul: "#cc5549", share: "#e6ac00", money: "#a568cc",
                        units: "#cc7800", time: "#cc3c3c", compound: "#46a302", multi: "#9463c9",
                        logic: "#e6ac00", mul2: "#cc7024", review: "#5a4bd0",
                        brk1: "#1587bd", brk2: "#2b6bc7", brk3: "#5838cc", brk4: "#a55cd6", brk5: "#cc3c3c" };
  /* похідні розділи ("add-2", "time-3") успадковують складність, тінь і режим від батька */
  SECTIONS.forEach(function (s) {
    var base = s.id.replace(/-\d+$/, "");
    if (DIFF[s.id] === undefined && DIFF[base] !== undefined) { DIFF[s.id] = DIFF[base]; }
    if (SECTION_SHADE[s.id] === undefined) { SECTION_SHADE[s.id] = SECTION_SHADE[base] || "#46a302"; }
    if (LESSON_MODE[s.id] === undefined && LESSON_MODE[base] !== undefined) { LESSON_MODE[s.id] = LESSON_MODE[base]; }
  });

  /* тренування: один раунд на режим раз на TRAIN_COOLDOWN (30 хв) */
  var TRAIN_COOLDOWN = 30 * 60 * 1000;
  function trainReady(mode) {
    var p = load();
    var t = p.trainAt[mode] || 0;
    return Date.now() - t >= trainCooldownMs();
  }
  function trainLeft(mode) {
    var p = load();
    var t = p.trainAt[mode] || 0;
    return Math.max(0, trainCooldownMs() - (Date.now() - t));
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

  /* ================= СУПЕРСИЛИ ПРОФІЛЯ =================
     Економіка 4.0: продаємо ЧАС, ПРАВО НА ПОМИЛКУ й ЦІКАВІСТЬ — ніколи XP.
     Курс зашитий у HEAL_COST: 10 ❤️ = 67 💎, тобто 1 ❤️ ≈ 6.7 💎. */
  var POWERS = [
    { id: "shield", cat: "guard", ico: "🛡️", name: "Щит серця", gems: 14, hearts: 2, cap: 3,
      eff: "Наступна помилка не знімає серце", lim: "Запас — до 3" },
    { id: "thought", cat: "guard", ico: "🔄", name: "Друга думка", gems: 14, cap: 3,
      eff: "Помилка не забирає бонус «без помилок» — картка 🥇 не втрачена", lim: "Запас — до 3" },
    { id: "heart", cat: "guard", ico: "❤️", name: "Одне серце", gems: 7,
      eff: "+1 ❤️ одразу, без чекання 30 хвилин", lim: "Діє лише коли є втрати" },
    { id: "freeze", cat: "guard", ico: "❄️", name: "Заморозка серії", gems: 30, cap: 1,
      eff: "Один пропущений день не рве серію 🔥", lim: "Запас — 1" },

    { id: "bridge", cat: "probe", ico: "🌉", name: "Мостик на 5 хвилин", gems: 10, hearts: 2,
      eff: "Відчиняє наступний розділ на 5 хв: подивитись і спробувати", lim: "Проба: без 💎 і без ❤️" },
    { id: "advance", cat: "probe", ico: "🔑", name: "Ключ-аванс розділу", gems: 80,
      eff: "Відкриває наступний розділ назавжди, навіть без 80%", lim: "Треба ≥50% попереднього" },
    { id: "league", cat: "probe", ico: "🏙️", name: "Листівка з ліги", gems: 6,
      eff: "Герб і місто наступної ліги + скільки XP лишилось", lim: "Досягнута ліга — безкоштовно" },
    { id: "album", cat: "probe", ico: "📚", name: "Альбом усіх 21 ліги", gems: 40,
      eff: "Уся драбина ліг із містами й порогами", lim: "Разом дешевше, ніж по одній" },

    { id: "hourglass", cat: "time", ico: "⏳", name: "Пісочний годинник", gems: 15,
      eff: "Скидає 30-хвилинну перерву тренування", lim: "Раз на годину" },
    { id: "brew", cat: "time", ico: "🧪", name: "Подовжити зілля", gems: 12,
      eff: "+20 хв подвоєння XP до того, що вже діє", lim: "До 2 годин поспіль" },

    { id: "theme", cat: "look", ico: "🌙", name: "Тема стежки", gems: 50,
      eff: "Осіння, нічна або зимова палітра гри", lim: "Купується раз, міняється вільно" },
    { id: "emblem", cat: "look", ico: "🏅", name: "Емблема на картку", gems: 25,
      eff: "Значок на золотих картках Альбому", lim: "4 емблеми на вибір" },

    { id: "duel", cat: "duel", ico: "⚔️", name: "Дуель з Тімком", gems: 10,
      eff: "15 прикладів за 3 хв на швидкість: 9/15 → +25 💎, 15/15 → +40 💎", lim: "Результат — за вміння" },
    { id: "trial3", cat: "duel", ico: "🎯", name: "Трійка на розбір", gems: 6,
      eff: "Три схожі задачі на слабке місце + підказка", lim: "Бере найчастішу помилку" }
  ];
  var POWER_CATS = [{ id: "probe", name: "Підглянути" }, { id: "guard", name: "Захист" },
                    { id: "time", name: "Час" }, { id: "look", name: "Колекція" },
                    { id: "duel", name: "Дуелі" }];
  var THEMES = [{ id: "osinnia", name: "Осіння", ico: "🍂" },
                { id: "nichna", name: "Нічна", ico: "🌌" },
                { id: "zymova", name: "Зимова", ico: "❄️" }];
  var EMBLEMS = [{ id: "bolt", ico: "⚡" }, { id: "fire", ico: "🔥" },
                 { id: "star", ico: "⭐" }, { id: "trophy", ico: "🏆" }];
  var BRIDGE_MS = 5 * 60 * 1000;
  var HOURGLASS_MS = 60 * 60 * 1000;
  var BOOST_CAP_MS = 2 * 60 * 60 * 1000;
  var LEAGUE_CARD_COST = 6;
  var ALBUM_COST = 40;
  var ADVANCE_MIN = 0.5;        /* ключ-аванс: скільки треба пройти в розділі, що тримає браму */

  function powerDef(id) {
    for (var i = 0; i < POWERS.length; i++) { if (POWERS[i].id === id) { return POWERS[i]; } }
    return null;
  }
  /* нормалізація стану суперсил (мутує p.powers) */
  function powersOf(p) {
    var w = (p.powers && typeof p.powers === "object") ? p.powers : (p.powers = {});
    w.shields = Math.max(0, Math.min(3, Math.round(w.shields || 0)));
    w.thoughts = Math.max(0, Math.min(3, Math.round(w.thoughts || 0)));
    w.freezes = Math.max(0, Math.min(1, Math.round(w.freezes || 0)));
    w.bridgeSi = typeof w.bridgeSi === "number" ? w.bridgeSi : -1;
    w.bridgeUntil = w.bridgeUntil || 0;
    w.adv = (w.adv && typeof w.adv === "object") ? w.adv : {};
    w.leagues = (w.leagues && typeof w.leagues === "object") ? w.leagues : {};
    w.themes = (w.themes && typeof w.themes === "object") ? w.themes : {};
    w.emblems = (w.emblems && typeof w.emblems === "object") ? w.emblems : {};
    w.albumAll = !!w.albumAll;
    w.theme = w.theme || "";
    w.emblem = w.emblem || "";
    w.hourglassAt = w.hourglassAt || 0;
    return w;
  }
  function bridgeSi(p) {
    var w = p.powers || {};
    return (w.bridgeUntil || 0) > Date.now() ? w.bridgeSi : -1;
  }
  function bridgeLeftMs() {
    var w = load().powers;
    return Math.max(0, (w.bridgeUntil || 0) - Date.now());
  }
  /* пробний урок: розділ відкритий мостиком і звичайно закритий */
  function trialMode(id) {
    var pos = positionOf(id);
    if (!pos) { return null; }
    var p = load();
    if (bridgeSi(p) !== pos.section) { return null; }
    if (sectionGateOk(p, pos.section)) { return null; }   /* уже відкритий — це звичайний урок */
    return { si: pos.section, left: Math.max(0, (p.powers.bridgeUntil || 0) - Date.now()) };
  }
  function sectionGateOk(p, si) {
    for (var j = 0; j < si; j++) {
      var pr = sectionProgress(p, SECTIONS[j]);
      if (pr.done < gateNeed(pr.total)) { return false; }
    }
    return true;
  }

  /* Купівля. payWith: "hearts" — платити серцями (якщо предмет це дозволяє). */
  function buyPower(id, payWith) {
    var def = powerDef(id);
    if (!def) { return { error: "nope" }; }
    var p = load();
    var w = powersOf(p);
    var useHearts = payWith === "hearts" && !!def.hearts;
    var price = useHearts ? def.hearts : def.gems;
    var discBy = null;
    if (!useHearts) {
      var db = helperBest(p, "discount");
      if (db && quotaLeftP(p, db.h.f, "discount", db.f.per || "week", db.f.n || 1) > 0) {
        discBy = db.h;
        price = Math.max(1, Math.round(price * (100 - (db.f.amt || 0)) / 100));
      }
    }
    var blk = gateBlocker(p);
    var target = blk ? blk.index + 1 : -1;

    if (id === "shield" && w.shields >= 3) { return { error: "cap", def: def }; }
    if (id === "thought" && w.thoughts >= 3) { return { error: "cap", def: def }; }
    if (id === "freeze" && w.freezes >= 1) { return { error: "cap", def: def }; }
    if (id === "heart" && p.lives >= MAX_LIVES) { return { error: "full", def: def }; }
    if (id === "bridge") {
      if (bridgeLeftMs() > 0) { return { error: "active", def: def, left: bridgeLeftMs() }; }
      if (target < 0 || target >= SECTIONS.length) { return { error: "nogate", def: def }; }
      if (useHearts && p.lives < price) { return { error: "hearts", def: def, need: price }; }
    }
    if (id === "advance") {
      if (target < 0 || target >= SECTIONS.length) { return { error: "nogate", def: def }; }
      if (w.adv[target]) { return { error: "already", def: def }; }
      var prevPr = sectionProgress(p, SECTIONS[blk.index]);
      if (prevPr.pct < ADVANCE_MIN) {
        return { error: "early", def: def, pct: Math.round(prevPr.pct * 100),
                 need: Math.round(ADVANCE_MIN * 100), title: SECTIONS[blk.index].title };
      }
    }
    if (id === "hourglass") {
      var wait = HOURGLASS_MS - (Date.now() - (w.hourglassAt || 0));
      if (wait > 0) { return { error: "wait", def: def, left: wait }; }
    }
    if (id === "brew" && (p.boostUntil || 0) - Date.now() > BOOST_CAP_MS - BOOST_MS) {
      return { error: "boostcap", def: def };
    }
    if (useHearts) {
      if (p.lives < price) { return { error: "hearts", def: def, need: price }; }
      p.lives -= price;
    } else {
      if (p.gems < price) { return { error: "gems", def: def, need: price }; }
      p.gems -= price;
    }

    var msg = "";
    if (id === "shield") { w.shields += 1; msg = "🛡️ Щит у запасі: " + w.shields; }
    else if (id === "thought") { w.thoughts += 1; msg = "🔄 Друга думка в запасі: " + w.thoughts; }
    else if (id === "freeze") { w.freezes = 1; msg = "❄️ Серію заморожено на один пропуск"; }
    else if (id === "heart") { p.lives = Math.min(MAX_LIVES, p.lives + 1); p.livesTs = Date.now(); msg = "❤️ +1 серце"; }
    else if (id === "bridge") {
      w.bridgeSi = target; w.bridgeUntil = Date.now() + BRIDGE_MS + bridgeBonusMs();
      msg = "🌉 Розділ «" + SECTIONS[target].title + "» відчинено на 5 хвилин";
    }
    else if (id === "advance") { w.adv[target] = true; msg = "🔑 Розділ «" + SECTIONS[target].title + "» відкрито авансом"; }
    else if (id === "hourglass") { p.trainAt = {}; w.hourglassAt = Date.now(); msg = "⏳ Тренування знову готове"; }
    else if (id === "brew") {
      p.boostUntil = Math.min(Date.now() + BOOST_CAP_MS, Math.max(Date.now(), p.boostUntil || 0) + BOOST_MS);
      msg = "🧪 Зілля подовжено";
    }
    save(p);
    if (discBy) {
      useQuotaP(p, discBy.f, "discount", discBy.fx.per || "week", discBy.fx.n || 1);
      save(p);
      msg += " · 🎟️ " + discBy.n + " −" + (discBy.fx.amt || 0) + "%";
    }
    return { ok: true, def: def, msg: msg, gems: p.gems, lives: p.lives, price: price };
  }

  /* Альбом ліг: досягнуті — безкоштовні, решта по 6 💎 */
  function leagueAlbum() {
    var p = load(), w = powersOf(p);
    var cur = leagueOf(p).index;
    return LEAGUES.map(function (lg, i) {
      return { index: i, name: lg.name, crest: lg.crest, city: lg.city, need: lg.need,
               color: lg.color, reached: i <= cur, owned: !!w.leagues[i] || w.albumAll,
               price: LEAGUE_CARD_COST, next: i === cur + 1 };
    });
  }
  function buyLeagueCard(i) {
    i = Math.round(Number(i));
    if (!(i >= 0 && i < LEAGUES.length)) { return { error: "nope" }; }
    var p = load(), w = powersOf(p);
    var cur = leagueOf(p).index;
    if (i <= cur || w.leagues[i] || w.albumAll) { return { error: "free" }; }
    if (p.gems < LEAGUE_CARD_COST) { return { error: "gems", need: LEAGUE_CARD_COST }; }
    p.gems -= LEAGUE_CARD_COST;
    w.leagues[i] = true;
    save(p);
    return { ok: true, gems: p.gems, name: LEAGUES[i].name };
  }
  function buyAlbum() {
    var p = load(), w = powersOf(p);
    if (w.albumAll) { return { error: "already" }; }
    if (p.gems < ALBUM_COST) { return { error: "gems", need: ALBUM_COST }; }
    p.gems -= ALBUM_COST;
    w.albumAll = true;
    save(p);
    return { ok: true, gems: p.gems };
  }
  function themeList() {
    var w = load().powers;
    return THEMES.map(function (t) {
      return { id: t.id, name: t.name, ico: t.ico, owned: !!w.themes[t.id], on: w.theme === t.id,
               price: 50 };
    });
  }
  function buyTheme(id) {
    var p = load(), w = powersOf(p);
    if (THEMES.filter(function (t) { return t.id === id; }).length === 0) { return { error: "nope" }; }
    if (w.themes[id]) { return { error: "already" }; }
    if (p.gems < 50) { return { error: "gems", need: 50 }; }
    p.gems -= 50; w.themes[id] = true; w.theme = id;
    save(p);
    return { ok: true, gems: p.gems, name: id };
  }
  function useTheme(id) {
    var p = load(), w = powersOf(p);
    if (id === "") { w.theme = ""; save(p); return { ok: true }; }
    if (!w.themes[id]) { return { error: "locked" }; }
    w.theme = id; save(p);
    return { ok: true };
  }
  function emblemList() {
    var w = load().powers;
    return EMBLEMS.map(function (e) {
      return { id: e.id, ico: e.ico, owned: !!w.emblems[e.id], on: w.emblem === e.id, price: 25 };
    });
  }
  function buyEmblem(id) {
    var p = load(), w = powersOf(p);
    if (EMBLEMS.filter(function (e) { return e.id === id; }).length === 0) { return { error: "nope" }; }
    if (w.emblems[id]) { return { error: "already" }; }
    if (p.gems < 25) { return { error: "gems", need: 25 }; }
    p.gems -= 25; w.emblems[id] = true; w.emblem = id;
    save(p);
    return { ok: true, gems: p.gems };
  }
  function useEmblem(id) {
    var p = load(), w = powersOf(p);
    if (id !== "" && !w.emblems[id]) { return { error: "locked" }; }
    w.emblem = id; save(p);
    return { ok: true };
  }
  function applyTheme() {
    try {
      var th = load().powers.theme || "";
      document.body.setAttribute("data-theme", th);
    } catch (e) {}
  }

  /* Помилка в головній задачі: спершу щит (рятує серце), потім друга думка (рятує картку) */
  function absorbMistake() {
    var p = load(), w = powersOf(p);
    var hs = helperBest(p, "shield");
    if (hs && quotaLeftP(p, hs.h.f, "shield", hs.f.per || "day", hs.f.n || 1) > 0) {
      useQuotaP(p, hs.h.f, "shield", hs.f.per || "day", hs.f.n || 1);
      save(p);
      return { shield: true, thought: false, helper: hs.h.n, lives: p.lives, shields: w.shields };
    }
    if (w.shields > 0) {
      w.shields -= 1; save(p);
      return { shield: true, thought: false, lives: p.lives, shields: w.shields };
    }
    p.lives = Math.max(0, p.lives - 1);
    if (w.thoughts > 0) {
      w.thoughts -= 1; save(p);
      return { shield: false, thought: true, lives: p.lives, thoughts: w.thoughts };
    }
    if (p.lives <= 0) {
      var hr = helperBest(p, "rescue");
      if (hr && quotaLeftP(p, hr.h.f, "rescue", hr.f.per || "day", hr.f.n || 1) > 0) {
        useQuotaP(p, hr.h.f, "rescue", hr.f.per || "day", hr.f.n || 1);
        p.lives = 1;
        save(p);
        return { shield: false, thought: false, rescue: hr.h.n, lives: 1 };
      }
    }
    save(p);
    return { shield: false, thought: false, lives: p.lives };
  }

  /* ---------- дуель: 15 прикладів за 3 хв, виплата за результат ---------- */
  var DUEL_N = 15, DUEL_MS = 180000;
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function duelStart() {
    var p = load();
    if (p.gems < 10) { return { error: "gems", need: 10 }; }
    p.gems -= 10; save(p);
    var qs = [], guard = 0;
    while (qs.length < DUEL_N && guard++ < 400) {
      var kind = ri(0, 3), q, a;
      if (kind === 0) { var x = ri(11, 58), y = ri(12, 39); q = x + " + " + y; a = x + y; }
      else if (kind === 1) { var x2 = ri(32, 96), y2 = ri(11, 29); q = x2 + " − " + y2; a = x2 - y2; }
      else if (kind === 2) { var x3 = ri(3, 9), y3 = ri(4, 9); q = x3 + " · " + y3; a = x3 * y3; }
      else { var b4 = ri(3, 9), a4 = ri(4, 9); q = (b4 * a4) + " : " + b4; a = a4; }
      if (qs.filter(function (z) { return z.q === q; }).length === 0) { qs.push({ q: q, a: a }); }
    }
    return { questions: qs, gems: p.gems, ms: DUEL_MS };
  }
  function duelFinish(correct) {
    correct = Math.max(0, Math.min(DUEL_N, Math.round(correct)));
    var p = load();
    var win = correct >= DUEL_N ? 40 : correct >= Math.ceil(DUEL_N * 3 / 5) ? 25 : 0;
    if (win) {
      win += gemBonusP(p, "duel").amt;                 /* Воллі: +3 за перемогу */
      if (correct >= DUEL_N) { win += gemBonusP(p, "duel5").amt; }  /* Грайм: +10 за всі правильні */
      p.gems += win;
    }
    save(p);
    return { correct: correct, win: win, gems: load().gems };
  }

  /* ---------- трійка на розбір: 3 схожі задачі на слабке місце ---------- */
  var TRIAL_HINT = {
    add: "Складай порозрядно: десятки до десятків, одиниці до одиниць.",
    sub: "Віднімай порозрядно; якщо одиниць не вистачає — позич десять.",
    mul: "Розклади один множник: 7 · 8 = 7 · 5 + 7 · 3.",
    div: "Питай себе: на що помножити дільник, щоб вийшло ділене?",
    big: "Спочатку додай сотні, потім десятки, потім одиниці.",
    chain: "Спершу множення й ділення, додавання — після.",
    paren: "Спершу дужки, потім · і :, останніми + і −.",
    times: "Помнож на одиниці, потім на десятки, результати додай.",
    mix: "Визнач порядок дій і йди по одному кроку."
  };
  function trialMode2() {
    var p = load();
    var cnt = {};
    (p.mistakes || []).forEach(function (m) { if (m.mode) { cnt[m.mode] = (cnt[m.mode] || 0) + 1; } });
    var best = "", n = 0;
    Object.keys(cnt).forEach(function (k) { if (cnt[k] > n) { n = cnt[k]; best = k; } });
    return best || "mul";
  }
  function trialQuestions(mode) {
    var out = [], guard = 0;
    while (out.length < 3 && guard++ < 60) {
      var q, a;
      if (mode === "sub") { var x = ri(41, 96), y = ri(12, 39); q = x + " − " + y; a = x - y; }
      else if (mode === "add") { var x2 = ri(23, 78), y2 = ri(14, 59); q = x2 + " + " + y2; a = x2 + y2; }
      else if (mode === "div") { var b = ri(3, 9), r = ri(3, 9); q = (b * r) + " : " + b; a = r; }
      else if (mode === "big") { var x3 = ri(120, 580), y3 = ri(35, 190); q = x3 + " + " + y3; a = x3 + y3; }
      else if (mode === "chain") { var c1 = ri(2, 9), c2 = ri(2, 9), c3 = ri(2, 30); q = c1 + " · " + c2 + " + " + c3; a = c1 * c2 + c3; }
      else if (mode === "paren") { var p1 = ri(20, 60), p2 = ri(5, 18), p3 = ri(2, 6), p4 = ri(3, 30);
        q = "(" + p1 + " − " + p2 + ") : " + p3 + " + " + p4; a = Math.round((p1 - p2) / p3) + p4;
        if ((p1 - p2) % p3 !== 0) { continue; } }
      else if (mode === "times") { var t1 = ri(12, 29), t2 = ri(2, 6); q = t1 + " · " + t2; a = t1 * t2; }
      else { var m1 = ri(3, 9), m2 = ri(3, 9); q = m1 + " · " + m2; a = m1 * m2; }
      if (out.filter(function (z) { return z.q === q; }).length === 0) {
        out.push({ q: q, a: a, hint: TRIAL_HINT[mode] || TRIAL_HINT.mix });
      }
    }
    return out;
  }
  function trialStart() {
    var p = load();
    if (p.gems < 6) { return { error: "gems", need: 6 }; }
    p.gems -= 6; save(p);
    var mode = trialMode2();
    return { mode: mode, items: trialQuestions(mode), gems: p.gems };
  }

  /* ================= ЗАГІН ПОМІЧНИКІВ =================
     Куплені персонажі — не просто аватарки: кожен дає свою силу.
     У загоні 3 місця + герой; однакові родини ефектів не складаються. */
  var HELPERS = [
    { f: "avatars/boy-tymko.webp", n: "Тімко", r: "Жабеня-герой", d: "першим стрибає в пригоду і тягне друзів за собою",
      s: "Перший крок", e: "+1 ❤️ щодня", fx: { t: "heart", amt: 1, per: "day", n: 1 } },
    { f: "avatars/boy-petryk.webp", n: "Петрик", r: "Стрибунець", d: "не сидить на місці й швидко відновлюється",
      s: "Пружні лапки", e: "серце вертається за 28 хв", fx: { t: "regen", min: 28 } },
    { f: "avatars/boy-yarema.webp", n: "Ярема", r: "Коваль", d: "латає обладунок навіть під дощем",
      s: "Латка", e: "безкоштовний щит щодня", fx: { t: "shield", per: "day", n: 1 } },
    { f: "avatars/boy-danylo.webp", n: "Данило", r: "Вартовий", d: "стоїть на стіні й не дає вогню згаснути",
      s: "Варта", e: "серія не згорає раз на тиждень", fx: { t: "freeze", per: "week", n: 1 } },
    { f: "avatars/anne-boonchuy.webp", n: "Енн", r: "Серце загону", d: "вірить у друзів навіть коли всі здались",
      s: "Сила дружби", e: "рятує, коли серце останнє", fx: { t: "rescue", per: "day", n: 1 } },
    { f: "avatars/sasha-waybright.webp", n: "Саша", r: "Ватажок", d: "домовляється навіть із жабами-розбійниками",
      s: "Перемовини", e: "безкоштовне 50:50 щодня", fx: { t: "options", per: "day", n: 1 } },
    { f: "avatars/marcy-wu.webp", n: "Марсі", r: "Стратег", d: "бачить задачу на три кроки вперед",
      s: "План", e: "безкоштовна підказка щодня", fx: { t: "hint", per: "day", n: 1 } },
    { f: "avatars/polly-plantar.webp", n: "Поллі", r: "Пустунка", d: "маленька, але ідеї — на цілу армію",
      s: "Пустощі", e: "безкоштовні 4 варіанти щодня", fx: { t: "options", per: "day", n: 1 } },

    { f: "avatars/boy-matviy.webp", n: "Матвій", r: "Рахівник", d: "рахує зернятка й кристали в голові",
      s: "Лічба", e: "+2 💎 за тренування", fx: { t: "gem", on: "practice", amt: 2, per: "day", n: 1 } },
    { f: "avatars/boy-ostap.webp", n: "Остап", r: "Рибалка", d: "уміє чекати, поки клюне",
      s: "Терпіння", e: "перерва тренування −2 хв", fx: { t: "time", min: 2 } },
    { f: "avatars/girl-halya.webp", n: "Галя", r: "Травниця", d: "знає, який листок лікує",
      s: "Відвар", e: "+1 ❤️ щоранку", fx: { t: "heart", amt: 1, per: "day", n: 1 } },
    { f: "avatars/girl-olesya.webp", n: "Олеся", r: "Співачка", d: "співає так, що жаби танцюють",
      s: "Пісня", e: "+1 💎 за урок", fx: { t: "gem", on: "lesson", amt: 1, per: "day", n: 1 } },
    { f: "avatars/girl-zoryana.webp", n: "Зоряна", r: "Звіздарка", d: "читає небо як карту",
      s: "Зоряний шлях", e: "підсвічує наступну скриню", fx: { t: "look", what: "chest" } },
    { f: "avatars/girl-ivanka.webp", n: "Іванка", r: "Мисливиця", d: "знаходить слід там, де його нема",
      s: "Слід", e: "показує найслабше місце", fx: { t: "look", what: "weak" } },

    { f: "avatars/chuck.webp", n: "Чак", r: "Гонець", d: "доставляє зілля швидше за вітер",
      s: "Доставка", e: "+1 💎 з кожної скрині", fx: { t: "gem", on: "chest", amt: 1, per: "day", n: 3 } },
    { f: "avatars/felicia-sundew.webp", n: "Феліція Сандо", r: "Крамнична", d: "усі ціни знає напам'ять",
      s: "Знижка", e: "−20% на суперсилу", fx: { t: "discount", amt: 20, per: "week", n: 1 } },
    { f: "avatars/hop-pop-plantar.webp", n: "Хоп-Поп Плантар", r: "Фермер", d: "встає до сонця й інших будить",
      s: "Ранній підйом", e: "перерва тренування −3 хв", fx: { t: "time", min: 3 } },
    { f: "avatars/ivy-sundew.webp", n: "Айві Сандо", r: "Спритниця", d: "пролізе крізь будь-яку щілину",
      s: "Спритність", e: "мостик на 2 хв довше", fx: { t: "bridge", min: 2 } },
    { f: "avatars/leif.webp", n: "Лейф", r: "Садівник", d: "вирощує врожай навіть у болоті",
      s: "Урожай", e: "+2 💎 до кубка розділу", fx: { t: "gem", on: "cup", amt: 2 } },
    { f: "avatars/loggle.webp", n: "Логгл", r: "Майстер", d: "з двох трісок зробить щит",
      s: "Майстерня", e: "безкоштовний щит щотижня", fx: { t: "shield", per: "week", n: 1 } },
    { f: "avatars/maddie-flour.webp", n: "Медді Флавер", r: "Відьмочка", d: "її зілля забуття пахне полуницею",
      s: "Забуття", e: "прибирає одну помилку", fx: { t: "learn", what: "mistake", per: "day", n: 1 } },
    { f: "avatars/mrs-croaker.webp", n: "Місіс Крокер", r: "Учителька", d: "дисципліна — теж суперсила",
      s: "Дисципліна", e: "повторний урок платить як перший", fx: { t: "learn", what: "repeat", per: "day", n: 1 } },
    { f: "avatars/sprig-plantar.webp", n: "Спріг Плантар", r: "Стрибун", d: "найшвидші ноги в болоті",
      s: "Швидкі ноги", e: "+10 секунд у дуелі", fx: { t: "duel", what: "time", amt: 10 } },
    { f: "avatars/wally-ribbiton.webp", n: "Воллі Ріббітон", r: "Байкар", d: "розкаже історію, поки ти думаєш",
      s: "Байка", e: "+3 💎 за перемогу в дуелі", fx: { t: "gem", on: "duel", amt: 3 } },

    { f: "avatars/braddock.webp", n: "Бреддок", r: "Сержантка", d: "муштра до останнього жаби",
      s: "Муштра", e: "+1 💎 за кожну правильну в тренуванні", fx: { t: "gem", on: "practice", amt: 1, per: "day", n: 1 } },
    { f: "avatars/captain-grime.webp", n: "Капітан Грайм", r: "Капітан", d: "армія слухає його без слів",
      s: "Наказ армії", e: "+10 💎 за 5/5 у дуелі", fx: { t: "gem", on: "duel5", amt: 10 } },
    { f: "avatars/general-yunnan.webp", n: "Генерал Юннан", r: "Генералка", d: "бачить ворога за три пагорби",
      s: "Розвідка", e: "показує найближчих суперників", fx: { t: "look", what: "rivals" } },
    { f: "avatars/king-aldrich.webp", n: "Король Олдріх", r: "Старий король", d: "пам'ятає давні союзи",
      s: "Старий союз", e: "заморозка серії раз на місяць", fx: { t: "freeze", per: "month", n: 1 } },
    { f: "avatars/king-andrias.webp", n: "Король Андріас", r: "Король", d: "його указ відчиняє двері",
      s: "Королівський указ", e: "−50% на одну суперсилу раз на місяць", fx: { t: "discount", amt: 50, per: "month", n: 1 } },
    { f: "avatars/lady-olivia.webp", n: "Леді Олівія", r: "Церемоніймейстер", d: "свято за її словом",
      s: "Церемонія", e: "+3 💎 до кубка розділу", fx: { t: "gem", on: "cup", amt: 3 } },
    { f: "avatars/mayor-toadstool.webp", n: "Мер Тодстул", r: "Мер", d: "ключ від міста завжди в кишені",
      s: "Міський ключ", e: "+2 💎 за задачу дня", fx: { t: "gem", on: "daily", amt: 2 } },
    { f: "avatars/mr-boonchuy.webp", n: "Містер Бунчуй", r: "Кухар", d: "нагодує загін після бою",
      s: "Домашня кухня", e: "+1 ❤️ на день", fx: { t: "heart", amt: 1, per: "day", n: 1 } },
    { f: "avatars/percy.webp", n: "Персі", r: "Вартовий воріт", d: "усіх вітає як рідних",
      s: "Вітання", e: "рятує, коли серце останнє", fx: { t: "rescue", per: "day", n: 1 } },
    { f: "avatars/soggy-joe.webp", n: "Соггі Джо", r: "Шинкар", d: "спокій — його головна страва",
      s: "Спокій", e: "перша помилка тренування не йде у слабкі", fx: { t: "learn", what: "practice", per: "day", n: 1 } },
    { f: "avatars/stumpy.webp", n: "Стампі", r: "Крамар", d: "знає, де вигідно",
      s: "Стейк", e: "+2 💎 за урок", fx: { t: "gem", on: "lesson", amt: 2, per: "day", n: 1 } },
    { f: "avatars/toadie.webp", n: "Тоді", r: "Писар", d: "паспорт, віза, печатка — усе в нього",
      s: "Паспорт", e: "показує XP до наступної ліги на карті", fx: { t: "look", what: "xp" } },

    { f: "avatars/barrel.webp", n: "Баррел", r: "Легендарний воїн", d: "його панцир тримав цілі битви",
      s: "Панцир", e: "два безкоштовні щити на тиждень", fx: { t: "shield", per: "week", n: 2 } },
    { f: "avatars/darcy.webp", n: "Дарсі", r: "Тінь", d: "проходить там, де стіна",
      s: "Тіньовий крок", e: "мостик на 3 хв довше", fx: { t: "bridge", min: 3 } },
    { f: "avatars/mother-olm.webp", n: "Мати Олм", r: "Праматір", d: "пам'ятає все, що було до болота",
      s: "Пам'ять роду", e: "3 безкоштовні підказки на день", fx: { t: "hint", per: "day", n: 3 } },
    { f: "avatars/the-core.webp", n: "Ядро", r: "Розум", d: "рахує швидше за будь-яку жабку",
      s: "Обчислення", e: "перша цифра відповіді в дуелі", fx: { t: "duel", what: "digit", per: "day", n: 1 } }
  ];
  var HELPER_BY = {};
  HELPERS.forEach(function (x) { HELPER_BY[x.f] = x; });
  var HELPER_FAMILY = { heart: "Серце", regen: "Відновлення", shield: "Щит", freeze: "Серія",
    rescue: "Порятунок", hint: "Підказка", options: "Варіанти", time: "Тренування",
    bridge: "Мостик", gem: "Кристали", learn: "Навчання", look: "Розвідка",
    duel: "Дуель", discount: "Знижка" };

  function squadOf(p) {
    var s = Array.isArray(p.squad) ? p.squad.slice(0, 3) : [];
    while (s.length < 3) { s.push(null); }
    var owned = p.ownedAvatars || [];
    p.squad = s.map(function (f) {
      return (typeof f === "string" && owned.indexOf(f) > -1) ? f : null;
    });
    return p.squad;
  }
  function activeHelpers(p) {
    var owned = p.ownedAvatars || [];
    var files = [];
    var hero = p.profile && p.profile.avatar;
    if (typeof hero === "string" && hero.indexOf("avatars/") === 0 && owned.indexOf(hero) > -1) { files.push(hero); }
    squadOf(p).forEach(function (f) { if (f && files.indexOf(f) < 0) { files.push(f); } });
    return files.map(function (f) { return HELPER_BY[f]; }).filter(Boolean);
  }
  /* найсильніший помічник певного типу (одна родина не складається) */
  function helperBest(p, type, sub) {
    var best = null;
    activeHelpers(p).forEach(function (h) {
      var f = h.fx;
      if (f.t !== type) { return; }
      if (sub && f.on !== sub && f.what !== sub) { return; }
      if (!best) { best = { h: h, f: f }; return; }
      if (type === "regen") { if (f.min < best.f.min) { best = { h: h, f: f }; } return; }
      var a = f.amt || f.n || f.min || 0, b = best.f.amt || best.f.n || best.f.min || 0;
      if (a > b) { best = { h: h, f: f }; }
    });
    return best;
  }
  function quotaBucket(per) {
    if (per === "week") { return { k: "w", v: mondayStr() }; }
    if (per === "month") { return { k: "m", v: todayStr().slice(0, 7) }; }
    return { k: "d", v: todayStr() };
  }
  function quotaLeftP(p, file, key, per, n) {
    var u = (p.hUse || {})[file + ":" + key];
    var b = quotaBucket(per || "day");
    var used = (u && u[b.k] === b.v) ? (u.n || 0) : 0;
    return Math.max(0, (n || 1) - used);
  }
  function useQuotaP(p, file, key, per, n) {
    p.hUse = p.hUse || {};
    var b = quotaBucket(per || "day");
    var k = file + ":" + key, u = p.hUse[k];
    if (!u || u[b.k] !== b.v) { u = {}; u[b.k] = b.v; u.n = 0; }
    u.n += 1;
    p.hUse[k] = u;
    return u.n;
  }
  /* для сторінок: безкоштовна допомога певного типу (підказка / варіанти / щит) */
  function helperFree(type) {
    var p = load();
    var best = helperBest(p, type);
    if (!best) { return null; }
    if (quotaLeftP(p, best.h.f, type, best.f.per || "day", best.f.n || 1) <= 0) { return null; }
    useQuotaP(p, best.h.f, type, best.f.per || "day", best.f.n || 1);
    save(p);
    return best.h;
  }
  /* бонусні кристали від помічника: on = lesson | chest | daily | cup | practice | duel | duel5
     чиста версія — мутує переданий p, без load/save (щоб не перетерти профіль у awardLesson) */
  function gemBonusP(p, on) {
    var best = helperBest(p, "gem", on);
    if (!best) { return { amt: 0 }; }
    if (best.f.per && quotaLeftP(p, best.h.f, "gem:" + on, best.f.per, best.f.n || 1) <= 0) { return { amt: 0 }; }
    if (best.f.per) { useQuotaP(p, best.h.f, "gem:" + on, best.f.per, best.f.n || 1); }
    return { amt: best.f.amt || 0, name: best.h.n, token: best.h.s };
  }
  function helperGem(on) {
    var p = load();
    var r = gemBonusP(p, on);
    if (r.amt) { save(p); }
    return r;
  }
  function helperLook(what) {
    var b = helperBest(load(), "look", what);
    return b ? b.h : null;
  }
  function helperDuelBonus() {
    var p = load();
    var b = helperBest(p, "gem", "duel5");
    return b ? b.f.amt : 0;
  }
  function helperDuelSeconds() {
    var b = helperBest(load(), "duel", "time");
    return b ? (b.f.amt || 0) : 0;
  }
  function helperDuelDigit() {
    var p = load();
    var b = helperBest(p, "duel", "digit");
    if (!b) { return false; }
    if (quotaLeftP(p, b.h.f, "duel:digit", b.f.per || "day", b.f.n || 1) <= 0) { return false; }
    useQuotaP(p, b.h.f, "duel:digit", b.f.per || "day", b.f.n || 1);
    save(p);
    return true;
  }
  function trainCooldownMs() {
    var b = helperBest(load(), "time");
    var ms = TRAIN_COOLDOWN - (b ? b.f.min * 60000 : 0);
    return Math.max(2 * 60000, ms);
  }
  function bridgeBonusMs() {
    var b = helperBest(load(), "bridge");
    return b ? b.f.min * 60000 : 0;
  }
  /* UI: картка помічника + скільки квот лишилось */
  function helperCard(file) {
    var p = load(), h = HELPER_BY[file];
    if (!h) { return null; }
    var owned = (p.ownedAvatars || []).indexOf(file) > -1;
    var hero = p.profile && p.profile.avatar === file;
    var slot = squadOf(p).indexOf(file);
    var left = h.fx.per ? quotaLeftP(p, file, h.fx.t + (h.fx.on ? ":" + h.fx.on : ""), h.fx.per, h.fx.n || 1) : null;
    return { f: file, n: h.n, role: h.r, d: h.d, s: h.s, e: h.e, fam: HELPER_FAMILY[h.fx.t] || "",
             owned: owned, hero: hero, slot: slot, left: left, cap: h.fx.n || 0 };
  }
  function squadInfo() {
    var p = load();
    var hero = HELPER_BY[p.profile.avatar] || null;
    var slots = squadOf(p).map(function (f) { return f ? helperCard(f) : null; });
    return { hero: hero ? helperCard(hero.f) : null, slots: slots };
  }
  function setSquadSlot(i, file) {
    var p = load();
    i = Math.round(Number(i));
    if (!(i >= 0 && i < 3)) { return { error: "slot" }; }
    var s = squadOf(p);
    if (file) {
      if ((p.ownedAvatars || []).indexOf(file) < 0) { return { error: "locked" }; }
      if (s.indexOf(file) > -1) { return { error: "already" }; }
      if (p.profile.avatar === file) { return { error: "hero" }; }
      s[i] = file;
    } else { s[i] = null; }
    p.squad = s;
    save(p);
    return { ok: true, slots: s };
  }
  function makeHero(file) {
    var p = load();
    if ((p.ownedAvatars || []).indexOf(file) < 0) { return { error: "locked" }; }
    var s = squadOf(p);
    var at = s.indexOf(file);
    if (at > -1) { s[at] = null; }
    p.squad = s;
    save(p);
    return selectAvatar(file);
  }

  /* знімок стану для профілю */
  function powerState() {
    var p = load(), w = p.powers;
    var gate = gateBlocker(p);
    return {
      gems: p.gems, lives: p.lives, maxLives: MAX_LIVES,
      shields: w.shields, thoughts: w.thoughts, freezes: w.freezes,
      bridgeLeft: Math.max(0, (w.bridgeUntil || 0) - Date.now()), bridgeSi: w.bridgeSi,
      adv: w.adv, albumAll: w.albumAll, albumCount: Object.keys(w.leagues).length,
      theme: w.theme, emblem: w.emblem,
      hourglassLeft: Math.max(0, HOURGLASS_MS - (Date.now() - (w.hourglassAt || 0))),
      boostLeft: Math.max(0, (p.boostUntil || 0) - Date.now()),
      freezeToday: p.freezeFor === todayStr(),
      gateSi: (gate && gate.index + 1 < SECTIONS.length) ? gate.index + 1 : -1,
      gateTitle: gate ? SECTIONS[gate.index].title : "",
      gateNextTitle: (gate && gate.index + 1 < SECTIONS.length) ? SECTIONS[gate.index + 1].title : "",
      gatePct: gate ? Math.round(sectionProgress(p, SECTIONS[gate.index]).pct * 100) : 0,
      gateMinPct: Math.round(ADVANCE_MIN * 100),
      gemsToAlbum: ALBUM_COST
    };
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
    { name: "Небесна", emoji: "✨", crest: "art/league_celestial.webp?v=20261125c", city: "art/city_celestial.webp?v=20261205a", color: "#7fd3ff", need: 55000 }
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

  /* ---------- досягнення (сходинки під поточний масштаб гри: 322 уроки, 32 розділи, 21 ліга) ---------- */
  function achievements(p) {
    var a = [];
    function add(o, tiers) {
      var v = o.val, n = 0;
      for (var i = 0; i < tiers.length; i++) { if (v >= tiers[i]) { n++; } }
      var goal = tiers[Math.min(n, tiers.length - 1)];
      o.now = Math.min(v, goal); o.goal = goal; o.level = n; o.max = tiers.length;
      delete o.val; a.push(o);
    }
    function countKeys(o) { return o && typeof o === "object" ? Object.keys(o).length : 0; }
    var pw = powersOf(p);
    var secsDone = countKeys(p.stats.sectionsDone);
    var cards = countKeys(p.album);
    var owned = (p.ownedAvatars || []).length;
    var chestsOpen = (Array.isArray(p.chests) ? p.chests : []).filter(function (c) { return c && c.opened; }).length;
    var powOwned = countKeys(pw.themes) + countKeys(pw.emblems) + countKeys(pw.adv) + countKeys(pw.leagues) + (pw.albumAll ? 1 : 0);
    var I = function (f) { return '<img src="art/' + f + '.webp?v=20261120b" class="ico" alt="">'; };
    add({ id: "first", icon: I("icon_star"), title: "Перший крок", val: p.stats.lessons,
          desc: "Пройди перший урок" }, [1]);
    add({ id: "ten", icon: I("ach_books"), title: "Старанний", val: p.stats.lessons,
          desc: "10 · 50 · 120 · 200 уроків" }, [10, 50, 120, 200]);
    add({ id: "marathon", icon: I("ach_boots"), title: "Марафонець", val: secsDone,
          desc: "Повністю проходи розділи" }, [1, 4, 10, 20, SECTIONS.length]);
    add({ id: "perfect5", icon: I("ach_target"), title: "Без помилок", val: p.stats.perfect,
          desc: "Ідеальних уроків без жодної помилки" }, [5, 25, 80, 150]);
    add({ id: "streak3", icon: I("ach_fire"), title: "Серія", val: p.streak,
          desc: "Займайся кілька днів підряд" }, [3, 17, 40, 70]);
    add({ id: "xp500", icon: I("ach_bolt"), title: "Мудрий", val: p.xp,
          desc: "Наколич бали за уроки й тренування" }, [500, 2500, 6000, 12000, 20000]);
    add({ id: "gems25", icon: I("icon_gem"), title: "Кристальний", val: p.gems,
          desc: "Тримай на рахунку все більше кристалів" }, [25, 75, 150, 300]);
    add({ id: "league", icon: I("icon_trophy"), title: "Чемпіон", val: leagueOf(p).index,
          desc: "Піднімайся лігами вгору" }, [5, 9, 13, 17, LEAGUES.length - 1]);
    add({ id: "trainer", icon: I("icon_clock"), title: "Тренувальник", val: p.practice.rounds,
          desc: "Відвідай раунди тренування" }, [1, 10, 30, 60]);
    add({ id: "squad", icon: I("shop_crown"), title: "Загін мрії", val: owned,
          desc: "Пригодуй друзів у загін" }, [10, 14, 20, 28]);
    add({ id: "album", icon: I("icon_check"), title: "Картотека", val: cards,
          desc: "Збирай картки за розвʼязані задачі" }, [25, 80, 160, 240]);
    add({ id: "powers", icon: I("shop_lantern"), title: "Суперсильний", val: powOwned,
          desc: "Купуй суперсили в крамниці профілю" }, [1, 3, 6, 10]);
    add({ id: "chests", icon: I("icon_chest"), title: "Скарбничник", val: chestsOpen,
          desc: "Відкривай скрині на мапі" }, [2, 10, 25, 45]);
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
    document.body.classList.toggle("winter-league", !!lg.cur.winter);
    applyTheme();                    /* 🌙 тема стежки з профілю */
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

  function bridgeText(left) {
    var s = Math.ceil(left / 1000);
    return "🌉 " + Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
  }
  function bridgeChip() {
    var left = bridgeLeftMs();
    if (left <= 0) { return ""; }
    return '<span class="chip" style="color:#9ad7ff"><b id="hud-bridge">' + bridgeText(left) + '</b></span>';
  }

  function hudHTML() {
    var p = load();
    return '<span class="chip lives"><img src="art/icon_heart.webp?v=20261120b" class="ico sm" alt=""> <b id="hud-lives">' + p.lives + '</b></span>' +
           '<span class="chip gems"><img src="art/icon_gem.webp?v=20261120b" class="ico sm" alt=""> <b id="hud-gems">' + p.gems + '</b></span>' +
           '<span class="chip xp"><img src="art/ach_bolt.webp?v=20261120b" class="ico sm" alt=""> <b id="hud-xp">' + p.xp + '</b></span>' +
           '<span class="chip streak"><img src="art/ach_fire.webp?v=20261120b" class="ico sm" alt=""> <b id="hud-streak">' + p.streak + '</b></span>' +
           '<span class="chip combo"><img src="art/icon_star.webp?v=20261120b" class="ico sm" alt=""> <b id="hud-combo">x' + (p.combo || 0) + '</b></span>' +
           boostChip() + bridgeChip();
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

  /* тік лічильників зілля й мостика в HUD */
  setInterval(function () {
    var eb = document.getElementById("hud-boost");
    if (eb) {
      var left = boostLeft();
      if (left <= 0) { eb.parentNode.style.display = "none"; }
      else { eb.textContent = boostText(left); }
    }
    var ebr = document.getElementById("hud-bridge");
    if (ebr) {
      var bl = bridgeLeftMs();
      if (bl <= 0) { ebr.textContent = ""; ebr.parentNode.style.display = "none"; }
      else { ebr.textContent = bridgeText(bl); }
    }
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
    cupReward: cupReward, CUP_GEMS: CUP_GEMS, PART_GEMS: PART_GEMS, PART_HP: PART_HP, partReward: partReward, claimPartChest: claimPartChest, partLastSectionIndex: partLastSectionIndex, partOfSection: partOfSection,
    LESSON_GEMS: LESSON_GEMS, GEM_TIER: GEM_TIER, DIFF: DIFF,
    SECTION_GATE: SECTION_GATE, gateNeed: gateNeed, sectionUnlocked: sectionUnlocked,
    lessonOpen: lessonOpen, isUnlocked: isUnlocked, gateBlocker: gateBlocker,
    finishPracticeRound: finishPracticeRound, loseLife: loseLife,
    roundPays: roundPays, practicePaidLeft: practicePaidLeft, PRACTICE_PAID_ROUNDS: PRACTICE_PAID_ROUNDS,
    TASK_OF_DAY_GEMS: TASK_OF_DAY_GEMS,
    trainReady: trainReady, trainLeft: trainLeft, trainMark: trainMark,
    BOOST_MS: BOOST_MS, boostLeft: boostLeft, boostMul: boostMul, addBoost: addBoost,
    quests: quests, claimQuest: claimQuest, leagueOf: leagueOf, weekLeaderboard: weekLeaderboard,
    achievements: achievements, renderSidebar: renderSidebar,
    taskOfDay: taskOfDay, claimTaskOfDay: claimTaskOfDay,
    dailyChestState: dailyChestState, openDailyChest: openDailyChest, hudHTML: hudHTML, syncHud: syncHud,
    toast: toast, esc: esc, positionOf: positionOf, taskById: taskById, nextLessonId: nextLessonId,
    avatarMarkup: avatarMarkup,
    markRepeat: markRepeat, isRepeat: isRepeat, markMistake: markMistake, mistakes: mistakes,
    takeMistake: takeMistake, clearMistake: clearMistake, markX: markX, markXDone: markXDone, lessonSteps: lessonSteps,
    sanitize: sanitize, SECTION_SHADE: SECTION_SHADE, LESSON_MODE: LESSON_MODE,
    shopItems: shopItems, buyItem: buyItem, equipItem: equipItem, SHOP: SHOP, shopIconHTML: shopIconHTML,
    avatarShop: avatarShop, buyAvatar: buyAvatar, selectAvatar: selectAvatar,
    /* суперсили профілю */
    POWERS: POWERS, POWER_CATS: POWER_CATS, THEMES: THEMES, EMBLEMS: EMBLEMS,
    powerState: powerState, buyPower: buyPower, absorbMistake: absorbMistake,
    trialMode: trialMode, bridgeLeftMs: bridgeLeftMs,
    leagueAlbum: leagueAlbum, buyLeagueCard: buyLeagueCard, buyAlbum: buyAlbum,
    themeList: themeList, buyTheme: buyTheme, useTheme: useTheme, applyTheme: applyTheme,
    emblemList: emblemList, buyEmblem: buyEmblem, useEmblem: useEmblem,
    duelStart: duelStart, duelFinish: duelFinish, trialStart: trialStart,
    /* загін друзів */
    HELPERS: HELPERS, HELPER_FAMILY: HELPER_FAMILY,
    squadInfo: squadInfo, setSquadSlot: setSquadSlot, makeHero: makeHero,
    helperCard: helperCard, activeHelpers: activeHelpers,
    helperFree: helperFree, helperGem: helperGem, helperLook: helperLook,
    helperDuelBonus: helperDuelBonus, helperDuelSeconds: helperDuelSeconds, helperDuelDigit: helperDuelDigit,
    trainCooldownMs: trainCooldownMs, bridgeBonusMs: bridgeBonusMs
  };
})();
