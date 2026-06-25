/* ============================================================
   杰涵食汇 · 企业贸易商城  (B2B WeChat Mall)
   Vanilla-JS recreation of the real mini-program in
   杰涵商城/mallFrontWX. Light theme · deep blue · red prices ·
   先询价后下单 flow · tabs: 首页/分类/询价/下单/我的.
============================================================ */
(function () {
  'use strict';

  var LOGO = 'images/logos/logo-foodfusion.png';
  var photo = function (img) { return 'images/photos/' + img + '.jpg?v=2'; };

  // 8 category tiles (gradient circle + glyph), matching the real grid menu
  var CATS = [
    ['调味品', '🧂'], ['食品制品', '🍱'], ['米面粮油', '🌾'], ['酒水饮料', '🥤'],
    ['休闲食品', '🍪'], ['南北干货', '🍄'], ['食品添加剂', '⚗️'], ['更多分类', '➕']
  ];

  var PRODUCTS = [
    { id: 1, name: '金兰甘醇酱油', price: 168, unit: '箱', cat: '调味品', img: 'opt-sauce', tag: '热销', attrs: ['1.6L×6瓶', '整箱起批'] },
    { id: 2, name: '特级初榨菜籽油', price: 256, unit: '箱', cat: '米面粮油', img: 'supply-source', tag: '产地直采', attrs: ['5L×4桶', '非转基因'] },
    { id: 3, name: '东北珍珠大米', price: 138, unit: '袋', cat: '米面粮油', img: 'supply-brands', attrs: ['25kg/袋', '当季新米'] },
    { id: 4, name: '云南香辛料礼盒', price: 98, unit: '盒', cat: '南北干货', img: 'supply-pack', tag: '可定制', attrs: ['定制分装'] },
    { id: 5, name: '红烧调味底料', price: 210, unit: '箱', cat: '调味品', img: 'hero-food', attrs: ['2kg×10包'] },
    { id: 6, name: '精选干香菇', price: 320, unit: '箱', cat: '南北干货', img: 'supply-qc', attrs: ['5kg/箱', '香菇王'] }
  ];

  var TABS = [
    ['home', '首页', '⌂'], ['category', '分类', '▦'],
    ['inquiry', '询价', '📋'], ['order', '下单', '🛒'], ['me', '我的', '◔']
  ];

  // ---- State ----
  var state = {
    tab: 'home',
    product: null,
    detailQty: 1,
    catActive: '全部',
    inquiry: []   // [{ p, qty }]
  };
  var inquiryCount = function () { return state.inquiry.reduce(function (s, it) { return s + it.qty; }, 0); };

  function addToInquiry(p, qty) {
    var ex = state.inquiry.find(function (it) { return it.p.id === p.id; });
    if (ex) { ex.qty += qty; } else { state.inquiry.push({ p: p, qty: qty }); }
  }
  function changeQty(id, d) {
    state.inquiry = state.inquiry
      .map(function (it) { return it.p.id === id ? { p: it.p, qty: Math.max(0, it.qty + d) } : it; })
      .filter(function (it) { return it.qty > 0; });
  }

  // ---- Fragments ----
  function statusBar() {
    return '<div class="wm-status"><span>9:41</span><span class="wm-status-r"><span>5G</span><span class="wm-batt"></span></span></div>';
  }
  function titleBar(title, back) {
    return '<div class="wm-titlebar">' +
      (back ? '<button class="wm-back" data-action="back">‹</button>' : '<span style="width:28px"></span>') +
      '<span class="wm-title">' + title + '</span>' +
      '<span class="wm-nav-cap"><span>•••</span><span class="wm-cap-div"></span><span class="wm-cap-o"></span></span>' +
      '</div>';
  }

  function pcard(p) {
    return '<button class="wm-pcard" data-action="open" data-id="' + p.id + '">' +
      '<span class="wm-pcard-img"><img src="' + photo(p.img) + '" alt="' + p.name + '">' +
      (p.tag ? '<span class="wm-pcard-tag">' + p.tag + '</span>' : '') + '</span>' +
      '<span class="wm-pcard-body">' +
      '<span class="wm-pcard-name">' + p.name + '</span>' +
      '<span class="wm-pcard-attrs">' + p.attrs.map(function (a) { return '<span class="wm-attr">' + a + '</span>'; }).join('') + '</span>' +
      '<span class="wm-pcard-foot">' +
      '<span class="wm-price">¥' + p.price + '<small>/' + p.unit + '</small></span>' +
      '<span class="wm-inquiry-btn" data-action="inquire" data-id="' + p.id + '" title="加入询价单">+</span>' +
      '</span></span></button>';
  }

  function tabbar() {
    if (state.product) return '';
    var c = inquiryCount();
    return '<div class="wm-tabbar">' + TABS.map(function (t) {
      var id = t[0], badge = (id === 'inquiry' && c > 0) ? '<span class="wm-dot">' + c + '</span>' : '';
      return '<button class="wm-tab' + (state.tab === id ? ' active' : '') + '" data-action="tab" data-tab="' + id + '">' +
        '<span class="wm-tab-ic">' + t[2] + badge + '</span><span class="wm-tab-lbl">' + t[1] + '</span></button>';
    }).join('') + '</div>';
  }

  // ---- Screens ----
  function homeScreen() {
    return statusBar() +
      '<div class="wm-scroll">' +
      '<div class="wm-headband">' +
      '<div class="wm-nav">' +
      '<span class="wm-msg" data-action="noop"><span class="wm-msg-ic">✉</span>消息<span class="wm-msg-badge">2</span></span>' +
      '<img class="wm-nav-logo" src="' + LOGO + '" alt="杰涵食汇">' +
      '<span class="wm-nav-cap"><span>•••</span><span class="wm-cap-div"></span><span class="wm-cap-o"></span></span>' +
      '</div>' +
      '<div class="wm-search" data-action="goCat"><span class="wm-search-l"><span class="wm-search-mag"></span>商品搜索, 请您选择...</span><span class="wm-search-btn">搜索</span></div>' +
      '<div class="wm-banner" data-action="goCat">' +
      '<img src="' + photo('hero-food') + '" alt="企业整箱采购">' +
      '<div class="wm-banner-overlay"><div class="wm-banner-title">企业整箱采购 · 一件起批</div>' +
      '<div class="wm-banner-sub">先询价 · 后下单 · 支持账期结算</div></div>' +
      '<div class="wm-banner-ind"><b>1</b> / 4</div>' +
      '</div>' +
      '<div class="wm-grid-card"><div class="wm-grid">' +
      CATS.map(function (c, i) {
        return '<button class="wm-gi" data-action="cat-go" data-cat="' + c[0] + '">' +
          '<span class="wm-gi-ic g' + i + '">' + c[1] + '</span>' +
          '<span class="wm-gi-name">' + c[0] + '</span></button>';
      }).join('') +
      '</div><div class="wm-grid-dots"><i class="on"></i><i></i></div></div>' +
      '</div>' +
      '<div class="wm-sec"><span class="wm-sec-t">企业精选供应</span><span class="wm-sec-more" data-action="goCat">查看全部 ›</span></div>' +
      '<div class="wm-waterfall">' + PRODUCTS.map(pcard).join('') + '</div>' +
      '<div class="wm-foot">杰涵食汇 · 企业贸易商城 · 先询价后下单</div>' +
      '</div>';
  }

  function categoryScreen() {
    var cats = ['全部'].concat(CATS.map(function (c) { return c[0]; }).filter(function (c) { return c !== '更多分类'; }));
    var active = state.catActive;
    var list = active === '全部' ? PRODUCTS : PRODUCTS.filter(function (p) { return p.cat === active; });
    return statusBar() + titleBar('商品分类', false) +
      '<div class="wm-cat-page">' +
      '<div class="wm-rail">' +
      cats.map(function (c) {
        return '<button class="wm-rail-item' + (active === c ? ' active' : '') + '" data-action="cat" data-cat="' + c + '">' + c + '</button>';
      }).join('') +
      '</div>' +
      '<div class="wm-rail-list">' +
      '<div class="wm-rail-head">' + active + '</div>' +
      '<div class="wm-waterfall" style="padding:0">' +
      (list.length ? list.map(pcard).join('') : '<div class="wm-empty">该分类暂无商品</div>') +
      '</div></div></div>';
  }

  function productScreen() {
    var p = state.product;
    return statusBar() + titleBar('商品详情', true) +
      '<div class="wm-pd"><div class="wm-scroll">' +
      '<div class="wm-pd-hero"><img src="' + photo(p.img) + '" alt="' + p.name + '"></div>' +
      '<div class="wm-pd-info">' +
      '<div class="wm-pd-price"><b>¥' + p.price + '</b><span>/' + p.unit + '</span>' +
      (p.tag ? '<span class="wm-pd-badge">' + p.tag + '</span>' : '') + '</div>' +
      '<h2 class="wm-pd-name">' + p.name + '</h2>' +
      '<div class="wm-pd-attrs">' + p.attrs.map(function (a) { return '<span class="wm-attr">' + a + '</span>'; }).join('') +
      '<span class="wm-attr">分类 · ' + p.cat + '</span></div>' +
      '</div>' +
      '<div class="wm-pd-block"><div class="wm-pd-block-h">商品详情</div>' +
      '<p class="wm-pd-desc">杰涵供应链严选商品，源头直采 · 出厂级质检 · 全程冷链可追溯。企业客户专属商品包，支持按需定制分装、整箱配送与账期结算。</p>' +
      '<ul class="wm-pd-feat"><li>源头产地直采，品质稳定</li><li>出库前实验室抽检合格</li><li>次日达 · TMS 智能配送</li><li>支持先询价 · 后下单 · 账期结算</li></ul>' +
      '</div></div>' +
      '<div class="wm-pd-bar">' +
      '<div class="wm-qty"><button data-action="detail-dec">−</button><span>' + state.detailQty + '</span><button data-action="detail-inc">+</button></div>' +
      '<button class="wm-btn outline" data-action="add-inquiry">加入询价单</button>' +
      '<button class="wm-btn" data-action="order-now">立即下单</button>' +
      '</div></div>';
  }

  function inquiryScreen() {
    if (state.inquiry.length === 0) {
      return statusBar() + titleBar('询价单', false) +
        '<div class="wm-empty-screen"><div class="wm-empty-ic">📋</div><p>询价单还是空的<br>挑选商品，先询价后下单</p>' +
        '<button class="wm-btn" data-action="tab" data-tab="home">去逛逛</button></div>';
    }
    var est = state.inquiry.reduce(function (s, it) { return s + it.p.price * it.qty; }, 0);
    return statusBar() + titleBar('询价单', false) +
      '<div class="wm-cart">' +
      '<div class="wm-cart-note">先询价 · 后下单 · 支持账期结算，提交后商务专员将为您核价</div>' +
      '<div class="wm-scroll">' +
      state.inquiry.map(function (it) {
        return '<div class="wm-cart-item">' +
          '<span class="wm-cart-img"><img src="' + photo(it.p.img) + '" alt=""></span>' +
          '<div class="wm-cart-mid"><div class="wm-cart-name">' + it.p.name + '</div>' +
          '<div class="wm-cart-spec">' + it.p.attrs.join(' · ') + '</div>' +
          '<div class="wm-cart-price">¥' + it.p.price + '<span>/' + it.p.unit + '</span></div></div>' +
          '<div class="wm-qty wm-qty-sm"><button data-action="inq-dec" data-id="' + it.p.id + '">−</button>' +
          '<span>' + it.qty + '</span><button data-action="inq-inc" data-id="' + it.p.id + '">+</button></div>' +
          '</div>';
      }).join('') +
      '</div>' +
      '<div class="wm-checkout"><div class="wm-total">预估金额<b>¥' + est + '</b><small>最终以核价为准</small></div>' +
      '<button class="wm-btn" data-action="submit-inquiry">提交询价单</button></div></div>';
  }

  function orderScreen() {
    return statusBar() + titleBar('企业下单', false) +
      '<div class="wm-pane">' +
      '<img src="' + LOGO + '" alt="杰涵食汇">' +
      '<h3>先询价 · 后下单</h3>' +
      '<p>提交询价单后，商务专员核价确认，即可在此整箱下单。<br>企业客户支持账期结算与定制配送。</p>' +
      '<div class="pills"><span class="pill">整箱采购</span><span class="pill">账期结算</span><span class="pill">次日达</span><span class="pill">专属商品包</span></div>' +
      '<button class="wm-btn" data-action="tab" data-tab="inquiry">查看询价单</button>' +
      '</div>';
  }

  function meScreen() {
    return statusBar() + titleBar('我的', false) +
      '<div class="wm-pane">' +
      '<img src="' + LOGO + '" alt="杰涵食汇">' +
      '<h3>企业账户中心</h3>' +
      '<p>订单 · 账务 · 专属商品包 · 收货地址<br>企业资质审核通过后享受协议价与账期。</p>' +
      '<div class="pills"><span class="pill">我的订单</span><span class="pill">询价记录</span><span class="pill">企业资质</span><span class="pill">账期对账</span></div>' +
      '</div>';
  }

  function bodyHTML() {
    if (state.product) return productScreen();
    switch (state.tab) {
      case 'home': return homeScreen();
      case 'category': return categoryScreen();
      case 'inquiry': return inquiryScreen();
      case 'order': return orderScreen();
      default: return meScreen();
    }
  }

  // ---- Render ----
  var screen = document.getElementById('screen');
  function render() { screen.innerHTML = bodyHTML() + tabbar(); }

  // ---- Delegated clicks ----
  screen.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var a = el.getAttribute('data-action');
    var id = el.getAttribute('data-id');
    switch (a) {
      case 'tab': state.tab = el.getAttribute('data-tab'); state.product = null; render(); break;
      case 'back': state.product = null; render(); break;
      case 'noop': break;
      case 'goCat': state.tab = 'category'; state.catActive = '全部'; state.product = null; render(); break;
      case 'cat-go': {
        var cg = el.getAttribute('data-cat');
        state.tab = 'category'; state.catActive = (cg && cg !== '更多分类') ? cg : '全部'; render(); break;
      }
      case 'cat': state.catActive = el.getAttribute('data-cat'); render(); break;
      case 'open': {
        // ignore clicks that originated on the inquiry (+) button
        if (e.target.closest('[data-action="inquire"]')) return;
        state.product = PRODUCTS.find(function (p) { return p.id === parseInt(id, 10); });
        state.detailQty = 1; render(); break;
      }
      case 'inquire': {
        e.stopPropagation();
        var p = PRODUCTS.find(function (x) { return x.id === parseInt(id, 10); });
        addToInquiry(p, 1); render(); break;
      }
      case 'detail-dec': state.detailQty = Math.max(1, state.detailQty - 1); render(); break;
      case 'detail-inc': state.detailQty = state.detailQty + 1; render(); break;
      case 'add-inquiry': addToInquiry(state.product, state.detailQty); state.product = null; state.tab = 'inquiry'; render(); break;
      case 'order-now': alert('企业下单需先提交询价单核价。已为您加入询价单。'); addToInquiry(state.product, state.detailQty); state.product = null; state.tab = 'inquiry'; render(); break;
      case 'inq-dec': changeQty(parseInt(id, 10), -1); render(); break;
      case 'inq-inc': changeQty(parseInt(id, 10), 1); render(); break;
      case 'submit-inquiry': alert('询价单已提交！商务专员将尽快为您核价并联系您。'); break;
    }
  });

  render();
})();
