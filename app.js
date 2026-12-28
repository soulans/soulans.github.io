/* ==========================================================================
 * 玖音接单排单表 · 展示端逻辑
 * 纯渲染：所有数据已由 exe 端生成并展平到 window.JIUYIN_DATA，
 * 本文件不做任何计算/请求，只负责把数据画出来并做日期切换。
 * 支持 file:// 直接双击打开（数据通过 <script> 注入，无 fetch/CORS）。
 * ========================================================================== */
(function () {
  'use strict';

  var DATA = window.JIUYIN_DATA || { title: '玖音接单排单表', exhibitions: [], generatedAt: '' };
  var EXS = Array.isArray(DATA.exhibitions) ? DATA.exhibitions : [];
  var CAL = Array.isArray(DATA.calendar) ? DATA.calendar : [];
  var APP = document.getElementById('app');
  var lastDetailDate = null;      // 从单日进入平铺前正在看的那天，返回时回到它

  /** 软件名（与站点标题分开）：引导页用，老工程没有该字段时回落 */
  var APP_NAME = DATA.appName || '玖音接单排单表';   // 客户端展示名，与管理端软件名分开

  /* ---------- 工具 ---------- */

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /** 生成 CSS url()：必须用单引号，若用双引号会截断外层的 style="..." 属性 */
  function cssUrl(s) {
    return "url('" + String(s).replace(/['\\]/g, '\\$&').replace(/[\r\n]/g, '') + "')";
  }

  function tagClass(i) { return ['', 't2', 't3', 't4'][i % 4]; }

  function tagsHTML(tags, limit) {
    var list = (tags || []).slice(0, limit || 99);
    if (!list.length) return '<span class="tag">待公布</span>';
    return list.map(function (t, i) {
      return '<span class="tag ' + tagClass(i) + '">' + esc(t) + '</span>';
    }).join('');
  }

  function coverHTML(cover, cls) {
    if (cover) {
      return '<img class="' + (cls || 'cover') + '" src="' + esc(cover) +
        '" alt="漫展头图" loading="lazy">';
    }
    return '<div class="cover-fallback">玖音 · 档期一览</div>';
  }

  function fmtGenerated(s) {
    if (!s) return '';
    var d = new Date(s);
    if (isNaN(d.getTime())) return '';
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate()) +
      ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  /** 品牌信息：标题 / 副标题 / 方形图标 / 顶部 logo 全部来自编辑端设置 */
  function brand() { return DATA.brand || {}; }

  function markHTML() {
    var m = brand().mark || '';
    return '<span class="brand-mark' + (m ? ' has-img' : '') + '" aria-hidden="true">' +
      (m ? '<img src="' + esc(m) + '" alt="">' : '✦') + '</span>';
  }

  /** 顶部模式导航：segmented 分段器（参考「编辑 / 管理」那种胶囊切换） */
  function modeNavHTML(active) {
    function tab(mode, hash, ico, text) {
      return '<a class="mode-tab' + (active === mode ? ' on' : '') + '" href="' + hash +
        '" data-act="mode" data-mode="' + mode + '" role="button" tabindex="0" aria-current="' +
        (active === mode ? 'page' : 'false') + '"><span class="mt-ico">' + ico + '</span>' + text + '</a>';
    }
    return '<nav class="mode-nav" role="tablist" aria-label="模式切换">' +
      '<span class="mode-nav-track">' +
      tab('exhibition', '#/', '◈', '场照排单') +
      tab('daily', '#/daily', '◷', '日常约单') +
      '</span>' +
      '</nav>';
  }

  function shell(inner, wide, mode) {
    var b = brand();
    var sub = b.subtitle == null ? '漫展档期一览 · 点击查看每日可预约时间' : b.subtitle;
    return '<header class="topbar"><div class="topbar-inner">' +
      '<div class="brand">' + markHTML() +
      '<div><h1 class="title">' + esc(b.title || DATA.title || '玖音接单排单表') + '</h1>' +
      (sub ? '<p class="subtitle">' + esc(sub) + '</p>' : '') + '</div></div>' +
      (mode === 'guide' ? '' : modeNavHTML(mode || 'exhibition')) +
      '</div></header><main class="wrap' + (wide ? ' wrap-wide' : '') + '">' + inner +
      '<p class="foot">最近更新 ' +
      esc(fmtGenerated(DATA.generatedAt) || '—') + '</p></main>';
  }

  /* ---------- 引导页 ---------- */

  function renderGuide() {
    var bookingCount = CAL.reduce(function (n, d) { return n + (d.bookings || []).length; }, 0);
    var exCount = EXS.length;
    var inner = '<div class="guide">' +
      '<div class="guide-grid">' +
      '<a class="guide-card" href="#/" data-act="mode" data-mode="exhibition" role="button" tabindex="0">' +
      '<span class="gc-ico ex">◈</span><b>场照排单</b>' +
      '<small>' + exCount + ' 场漫展 · 按日期查看每日可预约时段</small><span class="gc-go">进入 →</span></a>' +
      '<a class="guide-card" href="#/daily" data-act="mode" data-mode="daily" role="button" tabindex="0">' +
      '<span class="gc-ico daily">◷</span><b>日常约单</b>' +
      '<small>' + bookingCount + ' 条约单 · 月历里一眼看完整月安排</small><span class="gc-go">进入 →</span></a>' +
      '</div></div>';
    APP.innerHTML = shell(inner, false, 'guide');
    window.scrollTo(0, 0);
  }

  /* ---------- 日常约单 ---------- */

  var KIND_CN = { workday: '工作日', weekend: '周末', holiday: '法定假日', makeup: '调休上班' };

  function bookingHTML(bk) {
    var cls = 'bk-status ' + (bk.status === 'done' ? 'done' : bk.status === 'pending' ? 'pending' : 'booked');
    var tags = '';
    if (bk.cn) tags += '<span class="bk-tag">CN · ' + esc(bk.cn) + '</span>';
    if (bk.ip) tags += '<span class="bk-tag">IP · ' + esc(bk.ip) + '</span>';
    if (bk.role) tags += '<span class="bk-tag">角色 · ' + esc(bk.role) + '</span>';
    return '<div class="bk-item">' +
      '<div class="bk-time">' + esc(bk.time) + '<small>至 ' + esc(bk.end || '') + '</small></div>' +
      '<div class="bk-main">' +
      '<div class="bk-line"><b>' + esc(bk.title || '约单') + '</b>' +
      '<span class="' + cls + '">' + esc(bk.statusText || '') + '</span></div>' +
      (tags ? '<div class="bk-tags">' + tags + '</div>' : '') +
      (bk.note ? '<div class="bk-note">' + esc(bk.note) + '</div>' : '') +
      '</div></div>';
  }

  var YEARVIEW = DATA.yearView || { years: [], defaultYear: null, byYear: {} };
  var YEARS = YEARVIEW.years || [];
  var WEEK_CN = ['一', '二', '三', '四', '五', '六', '日'];
  var LEVEL_CN = { both: '场照+约单', photo: '场照', book: '约单', free: '空闲' };

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  /** 浏览器本地“今天”，只用于页头提示与回到今天，不参与档期计算 */
  function todayState() {
    var d = new Date();
    var w = WEEK_CN[(d.getDay() + 6) % 7];
    return {
      year: d.getFullYear(),
      key: d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()),
      label: d.getFullYear() + '年' + pad2(d.getMonth() + 1) + '月' + pad2(d.getDate()) + '日 周' + w
    };
  }

  /** 页头右侧：「回到今天」+ 今天日期。选中的月份不是本月（含同年其他月）就出按钮 */
  function yearNowHTML(year) {
    var t = todayState();
    var y = year || currentYear || t.year;
    var selKey = currentMonth || (y + '-01');
    var back = (YEARS.indexOf(t.year) >= 0 && selKey !== t.key.slice(0, 7))
      ? '<button class="yp-today" data-act="year-today" title="回到今天并选中今天">回到今天</button>'
      : '';
    return back + '<small>今天 · ' + esc(t.label) + '</small>';
  }

  /** 年份翻页条：‹ 2027 年 ›，年份显示在中间；选中的月份不是当月时右侧出现「回到今天」 */
  function yearPagerHTML(year) {
    if (!YEARS.length) return '';
    var i = YEARS.indexOf(year);
    if (i < 0) i = YEARS.length - 1;
    var prevDisabled = i <= 0 ? ' disabled' : '';
    var nextDisabled = i >= YEARS.length - 1 ? ' disabled' : '';
    return '<div class="year-head"><div class="year-pager">' +
      '<button class="yp-arrow" data-act="year-prev"' + prevDisabled +
      ' role="button" aria-label="上一年" title="上一年">‹</button>' +
      '<span class="yp-label">' + esc(year) + '<small>年</small></span>' +
      '<button class="yp-arrow" data-act="year-next"' + nextDisabled +
      ' role="button" aria-label="下一年" title="下一年">›</button>' +
      '</div><div class="year-now">' + yearNowHTML(year) + '</div></div>';
  }

  /**
   * 日历格：big=false 用于全年 12 个月的缩略按钮（只留忙闲色与角标）；
   * big=true 用于下方当月大月历（节日名称与日期同行、可点选展开当天排单）。
   */
  function cellHTML(c, big) {
    if (c.blank) {
      return '<span class="yc' + (big ? ' big' : '') + ' blank">' +
        (c.outDay != null ? c.outDay : '') + '</span>';
    }
    var mark = '';
    if (c.holiday) mark = '<i class="yc-mark hol"></i>';
    else if (c.festival) mark = '<i class="yc-mark fest"></i>';
    else if (c.kind === 'makeup') mark = '<i class="yc-mark mk"></i>';
    var name = '';
    if (big) {
      if (c.holiday) name = '<span class="yc-name hol">' + esc(c.holiday) + '</span>';
      else if (c.festival) name = '<span class="yc-name fest">' + esc(c.festival) + '</span>';
      else if (c.kind === 'makeup') name = '<span class="yc-name mk">调休</span>';
    }
    var extra = '';
    if (big && c.avatar) {
      extra += '<img class="yc-avatar" src="' + esc(c.avatar) + '" alt="" aria-hidden="true">';
    }
    if (big && c.busyName) {
      extra += '<span class="yc-who">' + esc(c.busyName) + '</span>';
    }
    return '<span class="yc' + (big ? ' big' : '') + ' lv-' + esc(c.level) +
      ' k-' + esc(c.kind) + (c.holiday ? ' h-hol' : '') + (c.festival ? ' h-fest' : '') +
      (c.date === dailySelectedDate ? ' sel' : '') + '"' +
      (big ? ' data-act="cal-day" data-date="' + esc(c.date) +
        '" role="button" tabindex="0"' : '') +
      ' title="' + esc(c.tip) + '">' +
      '<span class="yc-date">' + c.day + '</span>' + name + extra + mark + '</span>';
  }

  /** 全年缩略月：整块是一个「月份按钮」，点它切换下方当月大月历 */
  function miniMonthHTML(m) {
    var key = m.year + '-' + pad2(m.month);
    return '<section class="ym" data-act="pick-month" data-month="' + key +
      '" data-sel="' + (key === currentMonth ? '1' : '0') +
      '" role="button" tabindex="0" title="查看' + esc(m.year + '年' + m.month + '月') + '月历">' +
      '<span class="ym-watermark" aria-hidden="true">' + pad2(m.month) + '</span>' +
      '<div class="ym-w">' + WEEK_CN.map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>' +
      '<div class="ym-g">' + m.cells.map(function (c) { return cellHTML(c, false); }).join('') + '</div></section>';
  }

  /**
   * 下方大月历的格子：扁平表格风格，日期左上、节日小药丸、忙闲小圆点；
   * 不属于本月的补位日期照样显示数字，只做灰度处理（不可点）。
   */
  function monthCellHTML(c, idx) {
    if (c.blank) {
      return '<span class="mc out" aria-hidden="true">' +
        '<span class="mc-d">' + (c.outDay != null ? c.outDay : '') + '</span></span>';
    }
    var tags = '';
    if (c.holiday) tags += '<span class="mc-tag hol">' + esc(c.holiday) + '</span>';
    else if (c.festival) tags += '<span class="mc-tag fest">' + esc(c.festival) + '</span>';
    else if (c.kind === 'makeup') tags += '<span class="mc-tag mk">调休</span>';
    var dots = '';
    if (c.hasBooking) dots += '<i class="mc-dot book" aria-hidden="true"></i>';
    if (c.hasPhoto) dots += '<i class="mc-dot photo" aria-hidden="true"></i>';
    var col = idx % 7;
    return '<span class="mc' + (col === 5 ? ' sat' : col === 6 ? ' sun' : '') +
      ' k-' + esc(c.kind) + (c.holiday ? ' h-hol' : '') + (c.festival ? ' h-fest' : '') +
      (c.date === dailySelectedDate ? ' sel' : '') + '"' +
      ' data-act="cal-day" data-date="' + esc(c.date) + '" role="button" tabindex="0"' +
      ' title="' + esc(c.tip) + '">' +
      '<span class="mc-top"><span class="mc-d">' + c.day + '</span>' +
      (tags ? '<span class="mc-tags">' + tags + '</span>' : '') + '</span>' +
      (dots ? '<span class="mc-dots">' + dots + '</span>' : '') +
      '</span>';
  }

  /** 全年：12 个缩略月份按钮平铺（默认一行 12 个） */
  function yearGridHTML(y) {
    return '<div class="year-grid">' + (y ? y.months.map(miniMonthHTML).join('') : '') + '</div>';
  }

  /** 当月大月历：星期头 + 7 列日期格，节日名与日期同行；翻月可跨年 */
  function monthDetailHTML() {
    if (!currentMonth) return '';
    var y = parseInt(currentMonth.slice(0, 4), 10);
    var mo = parseInt(currentMonth.slice(5, 7), 10);
    var yi = YEARS.indexOf(y);
    var prev = mo > 1 ? y + '-' + pad2(mo - 1)
      : (yi > 0 ? YEARS[yi - 1] + '-12' : '');
    var next = mo < 12 ? y + '-' + pad2(mo + 1)
      : (yi >= 0 && yi < YEARS.length - 1 ? YEARS[yi + 1] + '-01' : '');
    var yd = YEARVIEW.byYear[y];
    if (!yd || !yd.months[mo - 1]) return '';
    var m = yd.months[mo - 1];

    function arrow(act, key, label) {
      return '<button class="md-arrow" data-act="' + act + '" data-month="' + key +
        '" role="button" aria-label="' + label + '" title="' + label + '"' +
        (key ? '' : ' disabled') + '>' + (act === 'month-prev' ? '‹' : '›') + '</button>';
    }
    return '<section class="month-detail" id="monthDetail">' +
      '<div class="md-head">' + arrow('month-prev', prev, '上个月') +
      '<div class="md-title"><b>' + esc(y + '年' + mo + '月') + '</b></div>' +
      arrow('month-next', next, '下个月') + '</div>' +
      '<div class="md-w">' + WEEK_CN.map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>' +
      '<div class="md-g">' + m.cells.map(monthCellHTML).join('') + '</div>' +
      '</section>';
  }

  /** 某日活动明细（复用约单渲染），只有有活动的日期才出列表 */
  function dayHTML(d) {
    var flags = [];
    if (d.holiday) flags.push('<span class="day-flag holiday">' + esc(d.holiday) + '</span>');
    if (d.festival) flags.push('<span class="day-flag festival">' + esc(d.festival) + '</span>');
    if (d.kind === 'makeup') flags.push('<span class="day-flag makeup">调休上班</span>');
    else if (d.kind === 'weekend') flags.push('<span class="day-flag weekend">周末</span>');
    (d.exhibitions || []).forEach(function (ex) {
      flags.push('<span class="day-flag photo">' + esc(ex.name) + ' · 场照</span>');
    });
    var body = (d.bookings || []).length
      ? d.bookings.map(bookingHTML).join('')
      : '<div class="bk-empty">当日场照 · 无日常约单</div>';
    return '<article class="daily-day kind-' + esc(d.kind) + '" data-date="' + esc(d.date) + '">' +
      '<div class="dd-head"><div class="dd-date"><b>' + esc(d.label) + '</b>' +
      '<small>' + esc(d.weekday) + ' · ' + esc(KIND_CN[d.kind] || d.kind) + '</small></div>' +
      '<div class="dd-flags">' + flags.join('') + '</div></div>' +
      '<div class="dd-body">' + body + '</div></article>';
  }

  /** 当前月份里「有活动」的日期，用于月历下方的明细 */
  function activeDays(m) {
    if (!m) return [];
    var keys = {};
    m.cells.forEach(function (c) { if (!c.blank) keys[c.date] = 1; });
    return CAL.filter(function (d) { return keys[d.date]; });
  }

  function dailyBgHTML() {
    var b = brand();
    if (!b.dailyBg) return '';
    var fx = b.dailyBgFx == null ? 62 : +b.dailyBgFx;
    var fy = b.dailyBgFy == null ? 50 : +b.dailyBgFy;
    var fz = b.dailyBgFz == null ? 2 : +b.dailyBgFz;
    return '<div class="daily-bg" style="--fx:' + fx + '%;--fy:' + fy + '%;--fz:' + fz + '">' +
      '<img class="dbg-blur" src="' + esc(b.dailyBg) + '" alt="" aria-hidden="true">' +
      '<img class="dbg-photo" src="' + esc(b.dailyBg) + '" alt="" aria-hidden="true">' +
      '<i class="dbg-scrim"></i></div>';
  }

  /**
   * 只换下方当月月历 + 同步缩略条选中态，不重建整页。
   * 点月份时用它，年历的 scrollLeft 完全不动，避免整条左右跳。
   */
  function refreshMonthOnly() {
    var md = document.getElementById('monthDetail');
    if (!md || !md.parentNode || typeof md.outerHTML !== 'string') return false;
    var html = monthDetailHTML();
    if (!html) return false;
    md.outerHTML = html;
    var slot = document.getElementById('dayDetailSlot');
    if (slot) slot.innerHTML = '';
    // 换了月份，右上角「回到今天」也要跟着出现 / 消失
    var ynow = APP.querySelector ? APP.querySelector('.year-now') : null;
    if (ynow) ynow.innerHTML = yearNowHTML(currentYear);
    var strip = APP.querySelector ? APP.querySelector('.year-scroll') : null;
    if (strip && strip.querySelectorAll) {
      Array.prototype.forEach.call(strip.querySelectorAll('.ym'), function (ym) {
        ym.setAttribute('data-sel', ym.getAttribute('data-month') === currentMonth ? '1' : '0');
      });
    }
    // 同年翻月也要让上方缩略条跟上（翻到 1 月 / 12 月时尤其明显）
    alignYearStrip(true);
    return true;
  }

  var currentYear = null;        // 当前查看的年份（‹ › 翻页 / 路由 #/daily/<年> 指定）
  var currentMonth = null;       // 下方当月大月历 YYYY-MM（点全年缩略月份按钮切换）
  var dailySelectedDate = null;  // 当前选中并展开「当天场照排单」的日期

  /** 当天有没有安排：有场照或有约单才算，空日期不展开面板 */
  function dayHasPlans(date) {
    var rec = null;
    CAL.forEach(function (d) { if (d.date === date) rec = d; });
    if (!rec) return false;
    return !!((rec.sessions && rec.sessions.length) || (rec.bookings && rec.bookings.length));
  }

  /** 当日漫展卡片：头图 + 名称 + 时间地点 + 时段数，整块可点，跳到该漫展该日的场照页 */
  function dayExCardHTML(s, date) {
    var st = s.stats || {};
    var statText = st.total
      ? (st.booked ? st.booked + '/' + st.total + ' 个时段已约' : '共 ' + st.total + ' 个时段')
      : '';
    return '<a class="dd-ex" href="#/ex/' + encodeURIComponent(s.id) + '/' +
      encodeURIComponent(date) + '">' +
      (s.cover
        ? '<img class="dd-ex-cover" src="' + esc(s.cover) + '" alt="">'
        : '<span class="dd-ex-cover ph" aria-hidden="true">场照</span>') +
      '<span class="dd-ex-main">' +
      '<b>' + esc(s.name) + '</b>' +
      '<span class="dd-ex-meta">' + esc(s.timeText || '') +
      (s.location ? (s.timeText ? ' · ' : '') + esc(s.location) : '') + '</span>' +
      (statText ? '<span class="dd-ex-stat">' + esc(statText) + '</span>' : '') +
      '</span>' +
      '<span class="dd-ex-go">查看场照 ›</span></a>';
  }

  /** 点日历格 / 横带后展开的当天排单：漫展卡片可跳转，约单沿用时段 slotHTML */
  function dayDetailHTML(date) {
    if (!date) return '';
    var rec = null;
    CAL.forEach(function (d) { if (d.date === date) rec = d; });
    var sessions = rec && rec.sessions ? rec.sessions : [];
    var bookings = rec && rec.bookings ? rec.bookings : [];
    if (!sessions.length && !bookings.length) return '';   // 当天没有安排：不显示面板
    var head = '<div class="day-detail-head"><div class="dd-date"><b>' +
      esc(rec ? rec.label : date) + '</b><small>' + esc(rec ? rec.weekday : '') +
      (sessions.length ? ' · 当天场照排单' : ' · 当天约单') + '</small></div>' +
      '<button class="dd-close" data-act="day-close" aria-label="收起" title="收起">×</button></div>';
    var body = '';
    if (sessions.length) {
      body += '<div class="dd-ex-list">' + sessions.map(function (s) {
        return dayExCardHTML(s, date);
      }).join('') + '</div>';
    }
    if (bookings.length) {
      body += '<div class="dd-session"><div class="dd-session-head"><b>日常约单</b></div>' +
        '<div class="dd-bookings">' + bookings.map(bookingHTML).join('') + '</div></div>';
    }
    return '<section class="day-detail" id="dayDetail" data-date="' + esc(date) + '">' +
      head + '<div class="dd-body">' + body + '</div></section>';
  }

  function renderDaily(year, scrollMode, monthOverride, yearAutoScroll) {
    if (YEARS.indexOf(year) >= 0 && year !== currentYear) {
      currentYear = year;
      currentMonth = null;          // 换年后重新默认到当月 / 一月
      dailySelectedDate = null;
    }
    if (currentYear == null || YEARS.indexOf(currentYear) < 0) {
      currentYear = YEARVIEW.defaultYear != null ? YEARVIEW.defaultYear : YEARS[0];
      currentMonth = null;
    }
    if (monthOverride) currentMonth = monthOverride;
    if (!currentMonth) {
      var t0 = todayState();
      currentMonth = (currentYear === t0.year) ? t0.key.slice(0, 7) : (currentYear + '-01');
    }
    var y = YEARVIEW.byYear[currentYear];
    var inner = '';
    if (!y) {
      inner += '<div class="empty"><span class="big">◌</span>暂无日历数据，请在编辑端添加约单或场照。</div>';
    } else {
      inner += '<div class="year-wrap" id="yearWrap">' +
        yearPagerHTML(currentYear) +
        '<div class="year-scroll">' + yearGridHTML(y) + '</div></div>' +
        monthDetailHTML() +
        '<div class="day-detail-slot" id="dayDetailSlot">' + dayDetailHTML(dailySelectedDate) + '</div>';
    }
    APP.innerHTML = shell(inner, true, 'daily');
    initYearScroll(yearAutoScroll !== false);
    // top=回顶部；detail=滚到当月月历；stay=原地不动（点月份/翻月用，避免页面跳动）
    if (scrollMode === 'detail') {
      var md = document.getElementById('monthDetail');
      if (md && md.scrollIntoView) md.scrollIntoView({ block: 'start', behavior: 'smooth' });
    } else if (scrollMode !== 'stay') {
      window.scrollTo(0, 0);
    }
  }

  /* ---------- 首页 ---------- */

  function daysCount(ex) { return (ex.dates || []).length; }
  function freeCount(ex) {
    return (ex.dates || []).reduce(function (n, d) {
      return n + ((d.stats && d.stats.free) || 0);
    }, 0);
  }

  function cardHTML(ex) {
    var n = daysCount(ex), f = freeCount(ex);
    return '<article class="card" data-act="open" data-id="' + esc(ex.id) +
      '" role="link" tabindex="0" aria-label="查看 ' + esc(ex.name) + ' 排期">' +
      '<div class="cover-wrap">' + coverHTML(ex.cover) +
      '<div class="cover-shade"></div>' +
      '<div class="cover-badge">✦ ' + esc(ex.timeText || '档期待定') + '</div></div>' +
      '<div class="card-body">' +
      '<h3 class="card-title">' + esc(ex.name) + '</h3>' +
      '<div class="meta-row"><span class="ico">◷</span><span>' +
      esc(ex.timeText || '时间待定') + '</span></div>' +
      '<div class="meta-row"><span class="ico">⌖</span><span>' +
      esc(ex.location || '地点待定') + '</span></div>' +
      '<div class="tags">' + tagsHTML(ex.statusTags) + '</div>' +
      '<div class="card-foot"><span>' + n + ' 个可约日 · ' + f + ' 个空闲档</span>' +
      '<span class="go">查看排期 <span class="arrow">→</span></span></div>' +
      '</div></article>';
  }

  function renderHome() {
    var inner = '<div class="sec-head"><h2><span class="bar"></span>漫展档期</h2></div>';
    if (!EXS.length) {
      inner += '<div class="empty"><span class="big">◌</span>暂无漫展档期，请等待桌面端生成内容。</div>';
    } else {
      inner += '<div class="grid">' + EXS.map(cardHTML).join('') + '</div>';
    }
    APP.innerHTML = shell(inner, false, 'exhibition');
    window.scrollTo(0, 0);
  }

  /* ---------- 详情 ---------- */

  function infoHTML(k, v) {
    if (v == null || String(v).trim() === '') return '';
    return '<span class="info"><span class="k">' + esc(k) + '</span>' +
      '<span class="v">' + esc(v) + '</span></span>';
  }

  function slotHTML(s) {
    var hasBg = !!s.bg;
    var infos = infoHTML('CN', s.cn) + infoHTML('IP', s.ip) + infoHTML('角色', s.role);
    var state = s.free
      ? '<span class="state free"><i></i>空闲 · 可预约</span>'
      : '<span class="state busy"><i></i>已排单</span>';
    // 取景：--fx/--fy 是图片中心落在卡片里的位置（百分比），--fz 是相对卡片高度的放大倍数
    var fx = s.fx == null ? 62 : +s.fx;
    var fy = s.fy == null ? 50 : +s.fy;
    var fz = s.fz == null ? 2 : +s.fz;
    var src = hasBg ? esc(s.bg) : '';
    var bgLayer = hasBg
      ? '<div class="slot-bg" style="--fx:' + fx + '%;--fy:' + fy + '%;--fz:' + fz + '">' +
        '<img class="slot-blur" src="' + src + '" alt="" aria-hidden="true">' +
        '<img class="slot-photo" src="' + src + '" alt="" aria-hidden="true">' +
        '<i class="slot-scrim"></i></div>'
      : '';
    return '<div class="slot' + (hasBg ? ' has-bg' : '') + (s.free ? '' : ' is-busy') + '">' +
      bgLayer +
      '<div class="slot-inner">' +
      '<div class="slot-time">' +
      '<div class="t1">' + esc(s.time) + '</div>' +
      '<div class="t2">至 ' + esc(s.end) + '</div></div>' +
      '<div class="slot-main">' + state + (infos ? '<div class="infos">' + infos + '</div>' : '') +
      '</div><div class="slot-rail' + (s.free ? '' : ' busy') + '"></div>' +
      '</div></div>';
  }

  /* ---------- 顶部导航（返回入口 / 品牌 logo） ---------- */

  /** 品牌 logo：点它等同「返回漫展列表」。没设 logo 时整块不渲染（不显示，也不塞文字占位） */
  function brandHTML(cls) {
    var logo = brand().logo || '';
    if (!logo) return '';
    var name = brand().title || '玖音';
    return '<a class="brand-link' + (cls ? ' ' + cls : '') + '" data-act="home"' +
      ' role="button" tabindex="0" aria-label="' + esc(name) + ' · 返回漫展列表" title="返回漫展列表">' +
      '<img class="brand-logo" src="' + esc(logo) + '" alt="' + esc(name) + '"></a>';
  }

  /**
   * 顶部导航条：先「返回漫展列表」，平铺页再跟一个「单日查看」。
   * logo 由各页面自己安排位置（详情页在导航左侧，平铺页在标题条右侧）。
   */
  function navHTML(showSingle, showBrand, days) {
    return '<nav class="topnav' + (days ? ' board-nav' : '') + '"' +
      (days ? ' style="--days:' + Math.max(1, days) + '"' : '') + '>' +
      (showBrand ? brandHTML() : '') +
      '<a class="back" data-act="home" role="button" tabindex="0">← 返回漫展列表</a>' +
      (showSingle ? '<button class="back-single" data-act="single">← 单日查看</button>' : '') +
      '</nav>';
  }

  /* ---------- 标题条（单日 / 平铺共用）：封面 + 名称 + 档期 + 品牌 logo ---------- */

  /** 点封面（或鼠标悬浮）看宣传图：hover 弹预览，点击开全屏灯箱 */
  function barInner(ex, days) {
    var tags = (ex.statusTags || []).slice(0, 1);
    return '<button class="bh-cover-wrap" type="button" data-act="cover"' +
      ' aria-label="查看 ' + esc(ex.name) + ' 的宣传图" title="看宣传图">' +
      coverHTML(ex.cover, 'bh-cover') +
      '<span class="cover-pop">' + coverHTML(ex.cover, 'cover-pop-img') + '</span>' +
      '</button>' +
      '<div class="board-heading"><h2>' + esc(ex.name) +
      (tags.length ? '<span class="bh-tags">' + tagsHTML(tags, 1) + '</span>' : '') + '</h2>' +
      '<span class="bh-meta">' + esc(ex.timeText || '时间待定') + ' · ' +
      esc(ex.location || '地点待定') + ' · 共 ' + days + ' 天</span></div>' +
      brandHTML('bar-brand');
  }

  /* ---------- 宣传图灯箱 ---------- */

  function coverBox() {
    var el = document.getElementById('jyLightbox');
    if (!el) {
      el = document.createElement('div');
      el.id = 'jyLightbox';
      el.className = 'lightbox';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.innerHTML = '<button class="lb-x" type="button" aria-label="关闭">×</button>' +
        '<img alt="">';
      el.addEventListener('click', closeCover);
      document.body.appendChild(el);
    }
    return el;
  }

  function openCover(src, name) {
    if (!src) return;
    var el = coverBox();
    var im = el.querySelector('img');
    im.src = src;
    im.alt = (name || '漫展') + ' 宣传图';
    el.classList.add('on');
    document.body.classList.add('lb-open');
  }

  function closeCover() {
    var el = document.getElementById('jyLightbox');
    if (!el) return;
    el.classList.remove('on');
    document.body.classList.remove('lb-open');
  }

  function renderDetail(ex, dateIndex) {
    var dates = ex.dates || [];
    var idx = Math.max(0, Math.min(dates.length - 1, dateIndex | 0));
    // 单日页也用平铺页那条紧凑标题条（不再铺一整屏大图），封面可看宣传图
    // 标题条 + 日期条一起塞进 .board-sticky：下滚时整块钉在窗口顶部，和平铺页同一套逻辑
    var head = navHTML(false, false) +
      '<div class="board-sticky detail-sticky" id="boardSticky" style="--days:' +
      Math.max(1, dates.length) + '">' +
      '<section class="board-bar detail-bar">' + barInner(ex, dates.length) + '</section>';

    if (!dates.length) {
      APP.innerHTML = shell(head + '</div><div class="empty" style="margin-top:20px">' +
        '<span class="big">◌</span>该漫展暂未配置可预约日期</div>');
      return;
    }
    lastDetailDate = dates[idx].date;

    var d = dates[idx];
    var st = d.stats || { total: (d.slots || []).length, free: 0, booked: 0 };
    var pct = st.total ? Math.round(st.free / st.total * 100) : 0;

    // 只把「日期切换」留在置顶区，统计条随正文滚走：置顶厚度与平铺页一致
    var daytop = '<div class="daybar-top">' +
      '<button class="day-nav" data-act="prev" data-i="' + idx + '"' +
      (idx <= 0 ? ' disabled' : '') + ' aria-label="上一天">‹</button>' +
      '<div class="day-dots">' + dates.map(function (x, i) {
        return '<button class="day-dot' + (i === idx ? ' on' : '') + '" data-act="day" data-i="' + i +
          '" title="' + esc(x.date) + '" aria-label="' + esc(x.date) + '">' +
          esc(x.label) + '<small>' + esc(x.weekday) + '</small></button>';
      }).join('') + '</div>' +
      '<button class="board-btn" data-act="board" title="全部平铺：把 ' + dates.length +
      ' 天并排铺开，可左右滑动查看" aria-label="全部平铺查看">⊞</button>' +
      '<button class="day-nav" data-act="next" data-i="' + idx + '"' +
      (idx >= dates.length - 1 ? ' disabled' : '') + ' aria-label="下一天">›</button>' +
      '</div>' +
      '</div>';   // 闭合 .board-sticky：统计条与时段列表都在它外面，正常滚动

    var summary = '<div class="summary detail-summary"><span class="num">空闲 <b>' + st.free + '</b> / 共 ' + st.total + ' 档' +
      '　已排 <b class="busy">' + st.booked + '</b></span>' +
      '<div class="prog"><i style="width:' + pct + '%"></i></div>' +
      '<div class="legend"><span><i style="background:#0f9d76"></i>空闲可约</span>' +
      '<span><i style="background:#d63384"></i>已排单</span></div></div>';

    var slots = (d.slots || []).length
      ? '<div class="slots">' + d.slots.map(function (s) { return slotHTML(s); }).join('') + '</div>'
      : '<div class="empty" style="margin-top:18px"><span class="big">◌</span>该日期暂无时间段</div>';

    APP.innerHTML = shell(head + daytop + summary + slots);
    // 让当前选中的日期在横滑条中保持可见（多日期时尤为重要）
    var onDot = APP.querySelector ? APP.querySelector('.day-dot.on') : null;
    if (onDot && onDot.scrollIntoView) {
      try { onDot.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) { /* noop */ }
    }
    // 与平铺页同一套悬浮逻辑：只钉住，日期条随标题条常显
    STICKY.wrap = APP.querySelector ? APP.querySelector('.board-sticky') : null;
    STICKY.head = null; STICKY.board = null;
    if (STICKY.wrap) { bindSticky(); stickyTick(); }
  }

  /* ---------- 全档期平铺（所有日期并排，可左右滑动） ---------- */

  var BOARD = { dragging: false, moved: false, x0: 0, y0: 0, left0: 0, top0: 0, pid: null };

  /* 看板悬浮：标题条 sticky 置顶，下面的日期列头条跟着看板横向同步。
     看板本身是横向滚动容器，列头在里面 sticky 不住纵轴，所以另做一条克隆条。 */
  var STICKY = { wrap: null, head: null, board: null, bound: false };

  /** 悬浮日期条跟随看板横向位置：整行位移（不做滚动容器，永远不会有滚动条） */
  function syncHead() {
    var b = STICKY.board, hb = STICKY.head;
    if (!b || !hb || !hb.style || !hb.style.setProperty) return;
    hb.style.setProperty('--sx', (-b.scrollLeft) + 'px');
  }

  function stickyTick() {
    var wrap = STICKY.wrap;
    if (!wrap || !wrap.isConnected) return;
    var wr = wrap.getBoundingClientRect();
    wrap.classList.toggle('stuck', wr.top <= 0.5);
    // 单日页没有看板：标题条 + 日期条整块钉顶，不需要克隆列头条
    var b = STICKY.board, hb = STICKY.head;
    if (!b || !hb) return;
    var br = b.getBoundingClientRect();
    // 真正的列头被标题条盖住时，才浮出日期条；滚回顶部会自动收起
    wrap.classList.toggle('show-heads', br.top < wr.bottom - 6);
    syncHead();
  }

  function bindSticky() {
    if (STICKY.bound) return;
    STICKY.bound = true;
    window.addEventListener('scroll', stickyTick, { passive: true });
    window.addEventListener('resize', stickyTick);
  }

  /** 列头（日期 + 空闲数 + 进度）：看板里和悬浮日期条共用同一份结构，两边永远一致 */
  function colHeadHTML(d, i, clone) {
    var st = d.stats || { total: (d.slots || []).length, free: 0, booked: 0 };
    var pct = st.total ? Math.round(st.free / st.total * 100) : 0;
    return '<button class="board-col-head' + (clone ? ' hb-head' : '') + '" data-act="day" data-i="' + i +
      '" title="点这里单独查看 ' + esc(d.date) + '"' + (clone ? ' tabindex="-1"' : '') + '>' +
      '<span class="bch-top"><span class="bch-date"><b>' + esc(d.label) +
      '</b><small>' + esc(d.weekday) + '</small></span>' +
      '<span class="bch-stat">空闲 <b>' + st.free + '</b> / ' + st.total + '</span></span>' +
      '<span class="prog"><i style="width:' + pct + '%"></i></span></button>';
  }

  /** 点 ‹ › 或按 ← →：横向滚过一列 */
  function boardStep(dir) {
    var b = APP.querySelector ? APP.querySelector('.board') : null;
    if (!b) return;
    var col = b.querySelector ? b.querySelector('.board-col') : null;
    // 列距由 --col-gap 控制（窄屏 11px、宽屏 14px），按实际值翻页才不会越滑越偏
    var grid = b.querySelector ? b.querySelector('.board-grid') : null;
    var gap = 14;
    if (grid && window.getComputedStyle) {
      gap = parseFloat(window.getComputedStyle(grid).columnGap) || 14;
    }
    var w = (col && col.getBoundingClientRect ? col.getBoundingClientRect().width : 260) + gap;
    if (typeof b.scrollBy === 'function') {
      try { b.scrollBy({ left: dir * w, behavior: 'smooth' }); }
      catch (err) { b.scrollLeft += dir * w; }
    } else if ('scrollLeft' in b) {
      b.scrollLeft += dir * w;
    }
  }

  /* ---------- 全年 12 月缩略条：按住拖动横向滚动，触摸交给原生惯性 ---------- */
  var YSCROLL = { dragging: false, moved: false, x0: 0, left0: 0, pid: null, swallowClick: false };

  /**
   * 让上方缩略条滚动到当前选中月份。
   * 已经完整露出的就一动不动（点相邻月份不会整条左右跳）；
   * 完全看不到/被裁掉时才滚过去，跨年、翻到 1 月、12 月都能正确跟随。
   */
  function alignYearStrip(smooth) {
    var ys = APP.querySelector ? APP.querySelector('.year-scroll') : null;
    if (!ys || !ys.querySelector) return;
    var sel = ys.querySelector('.ym[data-sel="1"]');
    if (!sel) return;
    var cw = ys.clientWidth || 0;
    if (!cw) return;
    var l, w;
    if (sel.getBoundingClientRect && ys.getBoundingClientRect) {
      var sr = sel.getBoundingClientRect();
      var cr = ys.getBoundingClientRect();
      l = sr.left - cr.left + (ys.scrollLeft || 0);
      w = sr.width || sel.offsetWidth || 0;
    } else {
      l = sel.offsetLeft || 0;
      w = sel.offsetWidth || 0;
    }
    var vl = ys.scrollLeft || 0;
    var pad = 8;   // 卡片与容器左右边界之间至少留 8px，避免贴边被裁
    // 已完整可见 → 保持原样，绝不横向抖动
    if (l >= vl + pad && l + w <= vl + cw - pad) return;
    // 只滚「刚好露出」的距离：左边被裁就贴左，右边被裁就贴右。
    // 不做居中 —— 点 11 月时不会把 12 月一起拖进视野。
    var want = l < vl + pad ? l - pad : l + w - cw + pad;
    var max = (ys.scrollWidth || 0) - cw;
    if (want < 0) want = 0;
    if (max >= 0 && want > max) want = max;
    if (Math.abs(want - vl) < 1) return;
    if (typeof ys.scrollTo === 'function') {
      if (smooth) {
        try { ys.scrollTo({ left: want, behavior: 'smooth' }); return; } catch (err) { /* 退化到立即跳 */ }
      }
      try { ys.scrollTo({ left: want }); return; } catch (err) { /* 退化到直接赋值 */ }
    }
    ys.scrollLeft = want;
  }

  function initYearScroll(autoScroll) {
    var ys = APP.querySelector ? APP.querySelector('.year-scroll') : null;
    if (!ys || !ys.addEventListener) return;
    // 防止上一次聚焦留下的容器内滚，让卡片顶部完整显示
    ys.scrollTop = 0;
    ys.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      YSCROLL.dragging = true; YSCROLL.moved = false;
      YSCROLL.x0 = e.clientX; YSCROLL.left0 = ys.scrollLeft || 0; YSCROLL.pid = e.pointerId;
      // 这里绝不能 setPointerCapture：它会把 click 重定向到容器，月份按钮就点不到了
    });
    ys.addEventListener('pointermove', function (e) {
      if (!YSCROLL.dragging) return;
      var dx = e.clientX - YSCROLL.x0;
      if (!YSCROLL.moved && Math.abs(dx) < 5) return;
      if (!YSCROLL.moved) {
        YSCROLL.moved = true;
        ys.classList.add('dragging');
        // 确认是拖动之后才接管指针：纯点击仍然落在月份卡片上
        try { ys.setPointerCapture(YSCROLL.pid); } catch (err) { /* noop */ }
      }
      ys.scrollLeft = YSCROLL.left0 - dx;
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    function endDrag() {
      if (!YSCROLL.dragging) return;
      YSCROLL.dragging = false;
      ys.classList.remove('dragging');
      if (YSCROLL.moved) YSCROLL.swallowClick = true;
      try { ys.releasePointerCapture(YSCROLL.pid); } catch (err) { /* noop */ }
      YSCROLL.pid = null;
    }
    ys.addEventListener('pointerup', endDrag);
    ys.addEventListener('pointercancel', endDrag);
    // 只吞掉拖动后的误触；纯点击放给 APP 的委托去处理 pick-month
    ys.addEventListener('click', function (e) {
      if (!YSCROLL.swallowClick) return;
      YSCROLL.swallowClick = false;
      e.stopPropagation();
      if (e.preventDefault) e.preventDefault();
    }, true);
    // 点月份卡片会使其获得焦点，浏览器默认把容器内滚一点点，顶部就被裁掉；拉回顶部
    ys.addEventListener('focusin', function () {
      ys.scrollTop = 0;
      if (typeof setTimeout === 'function') setTimeout(function () { ys.scrollTop = 0; }, 0);
    });
    // 整页重建后立刻对齐到选中月份（不带动画）；点月份/翻月的局部刷新走平滑对齐
    if (autoScroll !== false) alignYearStrip(false);
  }

  /** 手动滑动：鼠标按住拖动（左右滑看更多天，上下拖滚动整页）/ Shift+滚轮；触摸交给浏览器原生惯性滚动 */
  function initBoard() {
    var b = APP.querySelector ? APP.querySelector('.board') : null;
    if (!b || !b.addEventListener) return;

    function pageTop() {
      return (typeof window.pageYOffset === 'number' ? window.pageYOffset : 0) ||
        (document.documentElement && document.documentElement.scrollTop) || 0;
    }

    b.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.target.closest && e.target.closest('button,a,[data-act]')) return;
      BOARD.dragging = true; BOARD.moved = false;
      BOARD.x0 = e.clientX; BOARD.y0 = e.clientY;
      BOARD.left0 = b.scrollLeft; BOARD.top0 = pageTop(); BOARD.pid = e.pointerId;
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    });
    b.addEventListener('pointermove', function (e) {
      if (!BOARD.dragging) return;
      var dx = e.clientX - BOARD.x0;
      var dy = e.clientY - BOARD.y0;
      if (!BOARD.moved && Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      BOARD.moved = true;
      b.classList.add('dragging');
      b.scrollLeft = BOARD.left0 - dx;
      // 上下拖动 = 拖动画布本身：整页跟着走，看板再长也能一把拉到底
      if (dy && typeof window.scrollTo === 'function') {
        window.scrollTo(0, Math.max(0, BOARD.top0 - dy));
      }
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    function endDrag() {
      if (!BOARD.dragging) return;
      BOARD.dragging = false;
      b.classList.remove('dragging');
      try { b.releasePointerCapture(BOARD.pid); } catch (err) { /* noop */ }
      BOARD.pid = null;
    }
    b.addEventListener('pointerup', endDrag);
    b.addEventListener('pointercancel', endDrag);
    b.addEventListener('wheel', function (e) {
      if (!e.shiftKey || !e.deltaY) return;
      b.scrollLeft += e.deltaY;
      if (e.cancelable) e.preventDefault();
    }, { passive: false });

    /* 悬浮日期条：横向位置始终和看板一致（整行位移，本身不滚动，也就没有滚动条） */
    var wrap = APP.querySelector('.board-sticky');
    var hb = APP.querySelector('.headbar');
    if (wrap && hb) {
      b.addEventListener('scroll', syncHead, { passive: true });
      STICKY.wrap = wrap; STICKY.head = hb; STICKY.board = b;
      bindSticky();
      stickyTick();
    }

    // 日期少时把列宽撑满（1 天独占整行、2 天各占一半），再排卡片两行文字
    initBoardFit();
    initSlotRows();
  }

  /* ---------- 日期少时列宽自适应撑满 ---------- */
  var BOARDFIT = { bound: false, t: null };

  /**
   * 天数少时按可用宽度均分：1 天独占整行、2 天各占一半、3 天各占三分之一；
   * 多到放不下（均分后比基准列宽还窄）就退回固定列宽横滑，保持原来的多日看板。
   * 只写共同祖先 .wrap 上的 --col-w —— 看板 / 悬浮表头 / 标题条 / 导航条
   * 共用同一个值，因此逐列仍严格对齐，不会一处宽一处窄。
   * 手机端列宽本身是 calc(100vw - 46px)（已经贴屏），不参与均分。
   */
  function fitBoardColumns() {
    if (!APP.querySelector || !window.getComputedStyle || !document.documentElement) return;
    var b = APP.querySelector('.board');
    var main = APP.querySelector('.wrap');
    var grid = b && b.querySelector ? b.querySelector('.board-grid') : null;
    var cols = grid && grid.querySelectorAll ? grid.querySelectorAll('.board-col') : null;
    var days = cols ? cols.length : 0;
    if (!main || !main.style || !main.style.setProperty || !grid || !b || !days) return;
    var cs = window.getComputedStyle(b);
    var gcs = window.getComputedStyle(grid);
    var gap = parseFloat(gcs.columnGap) || 14;
    var pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    var avail = (b.clientWidth || 0) - pad;
    var base = parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue('--col-w'));
    if (avail <= 0 || !isFinite(base)) return;
    var fit = (avail - (days - 1) * gap) / days;
    if (fit <= base) { main.style.removeProperty('--col-w'); return; }
    main.style.setProperty('--col-w', Math.floor(fit) + 'px');
  }

  /** 首帧立即量一次；窗口变化后重算列宽并重排卡片两行文字（只绑定一次） */
  function initBoardFit() {
    fitBoardColumns();
    if (BOARDFIT.bound) return;
    BOARDFIT.bound = true;
    window.addEventListener('resize', function () {
      if (BOARDFIT.t) clearTimeout(BOARDFIT.t);
      BOARDFIT.t = setTimeout(function () {
        fitBoardColumns();
        layoutSlotRows();
      }, 120);
    });
  }

  /* ---------- 平铺卡两行排版 ---------- */

  /* 规则：tag 的先后顺序永远不动（CN → IP → 角色），只决定从哪一个开始换到第二行。
     做法：先尽量把**末尾**的 tag 摆进第二行（第二行优先吃饱），剩下的前缀留在第一行、跟在状态后面；
     于是从上往下读仍是 CN → IP → 角色。
     DOM 顺序完全不变，只把末尾 k 个包进 .slot-line（flex:0 0 100% 自动落到第二行）。 */
  var SLOTROWS = { bound: false, t: null };

  /** 还原成「一行到底」的结构，并按原始顺序排好（每次重排都从干净状态开始） */
  function slotGroups(main) {
    var infos = main.querySelector ? main.querySelector('.infos') : null;
    if (!infos) return null;
    var line = infos.querySelector('.slot-line');
    if (line) {
      while (line.firstChild) infos.insertBefore(line.firstChild, line);
      infos.removeChild(line);
    }
    var chips = [].slice.call(infos.querySelectorAll('.info'));
    for (var i = 0; i < chips.length; i++) {
      if (chips[i].__oi == null) chips[i].__oi = i;
    }
    chips.sort(function (a, b) { return a.__oi - b.__oi; });
    for (var j = 0; j < chips.length; j++) infos.appendChild(chips[j]);
    return { infos: infos, chips: chips };
  }

  /** 第一步：还原结构 + 关掉收缩与换行（只写不读，攒到最后一起量） */
  function prepareSlotRow(main) {
    var g = slotGroups(main);
    if (!g || g.chips.length < 2) return null;
    var chips = g.chips;
    main.style.flexWrap = 'nowrap';
    for (var i = 0; i < chips.length; i++) chips[i].style.flex = '0 0 auto';
    return { main: main, infos: g.infos, chips: chips, state: main.querySelector('.state') };
  }

  /** 第二步：算分组并落 DOM（所有卡片先量完再统一改，避免一张一张触发重排） */
  function applySlotRow(job) {
    var main = job.main, chips = job.chips, infos = job.infos;
    var widths = job.widths, gap = job.gap;
    main.style.flexWrap = '';
    for (var r = 0; r < chips.length; r++) chips[r].style.flex = '';

    var avail = job.avail, stateW = job.stateW, hasState = !!job.state;
    var n = chips.length;
    function sumPrefix(cnt) { var s = 0; for (var x = 0; x < cnt; x++) s += widths[x]; return s; }
    function sumSuffix(cnt) { var s = 0; for (var x = n - cnt; x < n; x++) s += widths[x]; return s; }
    function lineW(total, cnt) { return total + gap * Math.max(0, cnt - 1); }

    var all = lineW(stateW + sumPrefix(n), n + (hasState ? 1 : 0));
    if (all <= avail + 0.5) return;   // 一行放得下：保持原样

    // 挑「换行点」：k = 末尾几个 tag 放第二行（顺序不变），
    // 两行都放得下为前提，取两行长度最接近的那个（避免一行挤爆、一行空荡）
    var k = 0, bestDiff = Infinity;
    for (var t = n; t >= 1; t--) {
      var row2 = lineW(sumSuffix(t), t);
      var rest = n - t;
      var row1 = lineW(stateW + sumPrefix(rest), rest + (hasState ? 1 : 0));
      if (row2 > avail + 0.5 || row1 > avail + 0.5) continue;
      var diff = Math.abs(row1 - row2);
      if (diff < bestDiff - 0.5) { bestDiff = diff; k = t; }
    }
    if (!k) return;   // 怎么摆都放不下：交给原来的自然换行

    // 顺序不动：只把末尾 k 个 tag 包进第二行，前面的照旧留在状态后面
    var line = document.createElement('div');
    line.className = 'slot-line';
    line.style.gap = job.rowGap + 'px ' + gap + 'px';
    for (var q = n - k; q < n; q++) line.appendChild(chips[q]);
    infos.appendChild(line);
    main.__packed = true;
  }

  function layoutSlotRows() {
    if (!APP.querySelectorAll) return;
    var mains = APP.querySelectorAll('.board .slot-main');
    var jobs = [], i, j;
    for (i = 0; i < mains.length; i++) {
      var job = prepareSlotRow(mains[i]);
      if (job) jobs.push(job);
    }
    // 统一量：中间不写样式，整页只重排一次
    for (j = 0; j < jobs.length; j++) {
      var jb = jobs[j], cs = getComputedStyle(jb.main);
      jb.widths = [];
      for (i = 0; i < jb.chips.length; i++) jb.widths.push(jb.chips[i].getBoundingClientRect().width);
      jb.stateW = jb.state ? jb.state.getBoundingClientRect().width : 0;
      jb.avail = jb.main.clientWidth;
      jb.gap = parseFloat(cs.columnGap) || 0;
      jb.rowGap = parseFloat(cs.rowGap) || 0;
    }
    for (j = 0; j < jobs.length; j++) applySlotRow(jobs[j]);
    // 兜底：两行还是超高（字体 / 缩放异常）就退回自然换行
    for (j = 0; j < jobs.length; j++) {
      var m = jobs[j].main;
      if (m.__packed && m.scrollHeight > m.clientHeight + 1) {
        m.__packed = false;
        slotGroups(m);
      }
    }
    alignBoardRows();
  }

  /**
   * 手机上卡片高度跟内容走：某天带图、某天只有文字，两列就会一行一行错开，
   * 左右的「13:00」不在同一水平线上。量出全表最高的卡片与列头，写成
   * --row-h / --head-h 给所有列共用，行线就重新对齐了。
   * 只有窄屏需要：宽屏每张卡本来就是固定 84px。
   */
  function alignBoardRows() {
    var grid = APP.querySelector ? APP.querySelector('.board-grid') : null;
    if (!grid) return;
    if (!window.matchMedia || !window.matchMedia('(max-width:420px)').matches) {
      grid.style.removeProperty('--row-h');
      grid.style.removeProperty('--head-h');
      return;
    }
    // 先撤掉上一轮统一的行高，量到的才是各卡自己的自然高度
    grid.style.setProperty('--row-h', '0px');
    grid.style.setProperty('--head-h', '0px');
    var slots = grid.querySelectorAll('.board-col-body > .slot');
    var heads = grid.querySelectorAll('.board-col-head');
    var maxRow = 0, maxHead = 0, i, h;
    for (i = 0; i < slots.length; i++) {
      h = slots[i].getBoundingClientRect().height;
      if (h > maxRow) maxRow = h;
    }
    for (i = 0; i < heads.length; i++) {
      h = heads[i].getBoundingClientRect().height;
      if (h > maxHead) maxHead = h;
    }
    if (maxRow > 0) grid.style.setProperty('--row-h', Math.ceil(maxRow) + 'px');
    if (maxHead > 0) grid.style.setProperty('--head-h', Math.ceil(maxHead) + 'px');
  }

  /** 立刻量一遍（避免首帧闪动）；字体就绪与窗口变化时再重排（只绑定一次） */
  function initSlotRows() {
    layoutSlotRows();
    if (SLOTROWS.bound) return;
    SLOTROWS.bound = true;
    window.addEventListener('resize', function () {
      if (SLOTROWS.t) clearTimeout(SLOTROWS.t);
      SLOTROWS.t = setTimeout(layoutSlotRows, 120);
    });
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(function () { layoutSlotRows(); });
    }
  }

  function renderBoard(ex) {
    var dates = ex.dates || [];
    // 导航按钮跟着看板一起收窄居中，左边缘与标题条、首列对齐
    var hero = navHTML(true, false, dates.length || 1);
    // 平铺页把大图换成紧凑标题条：首屏直接就是看板，不用先滚过一整屏头图
    // 标题条塞进 .board-sticky：往下滚时钉在窗口顶部，日期列头浮在它下面
    var bar = '<div class="board-sticky" id="boardSticky" style="--days:' + Math.max(1, dates.length) + '">' +
      '<section class="board-bar">' + barInner(ex, dates.length) + '</section>';

    if (!dates.length) {
      APP.innerHTML = shell(hero + bar + '</div>' +
        '<div class="empty" style="margin-top:18px"><span class="big">◌</span>该漫展暂未配置可预约日期</div>');
      return;
    }

    var cols = dates.map(function (d, i) {
      var body = (d.slots || []).length
        ? d.slots.map(function (s) { return slotHTML(s); }).join('')
        : '<div class="board-empty">该日暂无时间段</div>';
      return '<article class="board-col">' + colHeadHTML(d, i) +
        '<div class="board-col-body">' + body + '</div></article>';
    }).join('');

    // 悬浮日期条：与看板列宽、间距完全一致，横向位移跟随看板 scrollLeft
    bar += '<div class="headbar" id="boardHeadBar" aria-label="各日期"><div class="headbar-row">' +
      dates.map(function (d, i) {
        return '<div class="hb-col">' + colHeadHTML(d, i, true) + '</div>';
      }).join('') + '</div></div></div>';

    APP.innerHTML = shell(hero + bar +
      '<section class="board"><div class="board-grid">' + cols + '</div></section>', true);
    initBoard();
    window.scrollTo(0, 0);
  }

  /* ---------- 路由 ---------- */

  function parseHash() {
    var raw = location.hash || '';
    // 首次进入（无 hash）直接落在「选择模式」引导页
    if (!raw) return { view: 'guide' };
    var h = raw.replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    if (parts[0] === 'guide') return { view: 'guide' };
    if (parts[0] === 'daily') {
      var yr = parts[1] != null ? parseInt(parts[1], 10) : NaN;
      return { view: 'daily', year: isFinite(yr) ? yr : undefined };
    }
    if (parts[0] !== 'ex' || !parts[1]) return { view: 'home' };
    var id = decodeURIComponent(parts[1]);
    var ex = EXS.filter(function (e) { return e.id === id; })[0];
    if (!ex) return { view: 'home' };
    if (parts[2] === 'all') return { view: 'board', ex: ex, i: 0 };
    var di = 0;
    if (parts[2]) {
      var found = (ex.dates || []).map(function (d) { return d.date; })
        .indexOf(decodeURIComponent(parts[2]));
      if (found >= 0) di = found;
    }
    return { view: 'detail', ex: ex, i: di };
  }

  function render() {
    var r = parseHash();
    if (r.view === 'detail') renderDetail(r.ex, r.i);
    else if (r.view === 'board') renderBoard(r.ex);
    else if (r.view === 'guide') renderGuide();
    else if (r.view === 'daily') renderDaily(r.year);
    else renderHome();
    var prefix = (r.view === 'detail' || r.view === 'board') ? r.ex.name + ' · '
      : (r.view === 'daily' ? '日常约单 · ' : r.view === 'guide' ? '选择模式 · ' : '');
    document.title = prefix + (brand().title || DATA.title || '玖音接单排单表');
  }

  function go(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  /* ---------- 事件（委托） ---------- */

  APP.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (act === 'mode') {
      var m = el.getAttribute('data-mode');
      if (m === 'daily') go('#/daily');
      else go('#/');
      return;
    }
    if (act === 'home') { go('#/'); return; }
    if (act === 'year-today') {
      // 回到今天：跳回今天的年份与月份，并默认选中今天展开当天安排
      var t = todayState();
      if (YEARS.indexOf(t.year) < 0) return;
      currentYear = t.year;              // 先对齐年份，避免 renderDaily 把月份/选中日重置
      currentMonth = t.key.slice(0, 7);
      dailySelectedDate = t.key;
      go('#/daily/' + t.year);
      return;
    }
    if (act === 'year-prev' || act === 'year-next') {
      // 翻年：整页换成对应年份的 12 个月，并收起已选日期
      var yi = YEARS.indexOf(currentYear);
      if (yi < 0) yi = YEARS.length - 1;
      var yj = yi + (act === 'year-next' ? 1 : -1);
      if (yj < 0 || yj >= YEARS.length) return;
      currentMonth = null;
      dailySelectedDate = null;
      go('#/daily/' + YEARS[yj]);
      return;
    }
    if (act === 'pick-month' || act === 'month-prev' || act === 'month-next') {
      // 点全年缩略月份按钮 / 大月历翻月：切换下方当月月历，可跨年；上方年份同步跟随
      var mk = el.getAttribute('data-month');
      if (!mk || currentMonth === mk) return;
      var mkYear = parseInt(mk.slice(0, 4), 10);
      if (YEARS.indexOf(mkYear) < 0) return;
      currentMonth = mk;
      dailySelectedDate = null;
      var sameYear = mkYear === currentYear;
      if (!sameYear) {
        currentYear = mkYear;
        // 同步路由年份，刷新仍停在对应年；renderDaily 会保留 currentMonth
        if (location.hash !== '#/daily/' + mkYear) location.hash = '#/daily/' + mkYear;
      }
      // 同年切月只换下方月历，上方缩略条保持原位；跨年才整页重建
      if (sameYear && refreshMonthOnly()) return;
      renderDaily(mkYear, 'stay', mk, act !== 'pick-month');
      return;
    }
    if (act === 'cal-day') {
      // 点当月月历格：选中该日并在下方展开当天场照排单（再点同一天收起）
      var d = el.getAttribute('data-date');
      if (!d) return;
      var md = document.getElementById('monthDetail');
      var clearSel = function () {
        if (md && md.querySelectorAll) {
          Array.prototype.forEach.call(md.querySelectorAll('.mc.sel'), function (c) { c.classList.remove('sel'); });
        }
      };
      // 当天没有安排：收起面板，不显示空壳
      if (!dayHasPlans(d)) {
        dailySelectedDate = null;
        var empty = document.getElementById('dayDetailSlot');
        if (empty) empty.innerHTML = '';
        clearSel();
        return;
      }
      dailySelectedDate = (dailySelectedDate === d) ? null : d;
      var slot = document.getElementById('dayDetailSlot');
      if (slot) slot.innerHTML = dayDetailHTML(dailySelectedDate);
      clearSel();
      if (dailySelectedDate && el.classList && el.classList.toggle) el.classList.toggle('sel', true);
      if (dailySelectedDate && slot && slot.scrollIntoView) {
        slot.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
      return;
    }
    if (act === 'day-close') {
      dailySelectedDate = null;
      var slot2 = document.getElementById('dayDetailSlot');
      if (slot2) slot2.innerHTML = '';
      return;
    }
    // 首页点卡片：按工程设置决定落在「单日查看」还是「全部平铺」
    if (act === 'open') {
      var openId = el.getAttribute('data-id');
      go('#/ex/' + encodeURIComponent(openId) + (DATA.defaultView === 'board' ? '/all' : ''));
      return;
    }
    var r = parseHash();
    if (r.view === 'home') return;
    var dates = r.ex.dates || [];

    if (act === 'cover') {
      var wrap = el.closest ? el.closest('.bh-cover-wrap') : el;
      var im = wrap && wrap.querySelector ? wrap.querySelector('.bh-cover') : null;
      openCover(im && (im.currentSrc || im.src), r.ex.name);
      return;
    }
    if (act === 'board') { go('#/ex/' + encodeURIComponent(r.ex.id) + '/all'); return; }
    if (act === 'single') {
      var back = lastDetailDate || (dates[0] && dates[0].date);
      go('#/ex/' + encodeURIComponent(r.ex.id) + (back ? '/' + encodeURIComponent(back) : ''));
      return;
    }

    var i = +el.getAttribute('data-i');
    var target = act === 'prev' ? i - 1 : act === 'next' ? i + 1 : i;
    target = Math.max(0, Math.min(dates.length - 1, target));
    if (dates[target]) {
      go('#/ex/' + encodeURIComponent(r.ex.id) + '/' + encodeURIComponent(dates[target].date));
      var on = APP.querySelector('.day-dot.on');
      if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    }
  });

  APP.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var el = e.target.closest('[data-act]');
    if (el && (el.tagName === 'ARTICLE' || el.tagName === 'A')) {
      e.preventDefault(); el.click();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      // 灯箱优先：开着的时候 Esc 只关灯箱，不跳页
      if (document.body.classList.contains('lb-open')) { closeCover(); return; }
      var rb = parseHash();
      if (rb.view === 'board') {
        var datesB = rb.ex.dates || [];
        var backD = lastDetailDate || (datesB[0] && datesB[0].date);
        go('#/ex/' + encodeURIComponent(rb.ex.id) + (backD ? '/' + encodeURIComponent(backD) : ''));
      }
      return;
    }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var r = parseHash();
    var step = e.key === 'ArrowRight' ? 1 : -1;
    if (r.view === 'board') { e.preventDefault(); boardStep(step); return; }
    if (r.view !== 'detail') return;
    var dates = r.ex.dates || [];
    var t = r.i + step;
    if (t < 0 || t >= dates.length) return;
    e.preventDefault();
    go('#/ex/' + encodeURIComponent(r.ex.id) + '/' + encodeURIComponent(dates[t].date));
  });

  window.addEventListener('hashchange', render);
  render();
})();
