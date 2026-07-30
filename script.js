// ============================================
// 杰涵·餐料百汇 Website Scripts
// ============================================

// Navbar scroll effect
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});

// Mobile menu toggle
const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');
navToggle.addEventListener('click', () => {
  navMenu.classList.toggle('active');
});

// Close mobile menu on link click
document.querySelectorAll('.nav-menu a').forEach(link => {
  link.addEventListener('click', () => {
    navMenu.classList.remove('active');
  });
});

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    if (href.length < 2) return;
    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      if (window.lenis) {
        window.lenis.scrollTo(target, { offset: -80 });
      } else {
        const targetPosition = target.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top: targetPosition, behavior: 'smooth' });
      }
    }
  });
});

// Counter animation
const counters = document.querySelectorAll('.counter');
const animateCounter = (counter) => {
  const target = +counter.getAttribute('data-target');
  const duration = 2000;
  const step = target / (duration / 16);
  let current = 0;

  const update = () => {
    current += step;
    if (current < target) {
      counter.innerText = Math.floor(current);
      requestAnimationFrame(update);
    } else {
      counter.innerText = target;
    }
  };
  update();
};

// NOTE: scroll reveals + stat counters are now handled professionally by
// GSAP ScrollTrigger in motion.js (native scroll, no inertia). The old
// IntersectionObserver reveal system has been removed to avoid conflicts.

// Client logos wall injection (hardcoded so it works via file:// too)
const clientLogos = [
  { file: 'images/logos/client-tangpalace.png', name: '山石榴' },
  { file: 'images/logos/client-hengshan.png', name: '衡山集团' },
  { file: 'images/logos/client-diandiande.png', name: '点都德' },
  { file: 'images/logos/client-sodexo.png', name: 'Sodexo 索迪斯' },
  { file: 'images/logos/client-huajia.png', name: '爱玛客' },
  { file: 'images/logos/client-xinfaxian.png', name: '牛new' },
  { file: 'images/logos/client-sihai.png', name: '四海游龙' },
  { file: 'images/logos/client-onestep.png', name: '玛嘉烈' },
  { file: 'images/logos/client-shiep.png', name: '上海电力大学' },
  { file: 'images/logos/client-julou.png', name: '很久以前' },
];
const wall = document.getElementById('clientsWall');
if (wall) {
  clientLogos.forEach(c => {
    const tile = document.createElement('div');
    tile.className = 'client-tile';
    tile.title = c.name;
    const img = document.createElement('img');
    img.src = c.file;
    img.alt = c.name;
    img.loading = 'lazy';
    tile.appendChild(img);
    wall.appendChild(tile);
  });
}

// Process tabs
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.process-content');

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.getAttribute('data-tab');

    tabBtns.forEach(b => b.classList.remove('active'));
    tabContents.forEach(c => c.classList.remove('active'));

    btn.classList.add('active');
    document.getElementById(target).classList.add('active');
  });
});

// Active nav link based on scroll position
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-menu a');

window.addEventListener('scroll', () => {
  let current = '';
  sections.forEach(section => {
    const sectionTop = section.offsetTop - 120;
    if (window.scrollY >= sectionTop) {
      current = section.getAttribute('id');
    }
  });

  navLinks.forEach(link => {
    link.style.color = '';
    link.style.background = '';
    if (link.getAttribute('href') === `#${current}`) {
      link.style.color = 'var(--primary)';
      link.style.background = 'var(--primary-soft)';
    }
  });
});

// Hero parallax effect
const heroStripes = document.querySelectorAll('.hero-stripes span');
window.addEventListener('scroll', () => {
  const scrolled = window.scrollY;
  if (scrolled < window.innerHeight) {
    heroStripes.forEach((stripe, i) => {
      const speed = (i + 1) * 0.08;
      stripe.style.transform = `rotate(-25deg) translateX(${scrolled * speed}px)`;
    });
  }
});

// ============================================
// 留言咨询表单  —  客户填表，公司收到信息
// ============================================
// ▶ 如何启用真实接收（二选一，1 分钟搞定）：
//   ① 国内推荐「金数据 jinshuju.net」/「麦客 mikecrm.com」：
//      注册 → 新建表单 → 在「集成 / 推送」拿到「提交接口地址」，填到下面 FORM_ENDPOINT。
//      提交后可在后台查看，并按需开启「邮件 / 短信 / 微信」通知。
//   ② 国际可用「Formspree formspree.io」：
//      注册 → New Form → 复制 https://formspree.io/f/xxxxxx 填到 FORM_ENDPOINT。
//      客户每次提交都会自动发到你注册的邮箱，也能在后台查看。
//   ③ 公司自有服务器（推荐，直发公司邮箱）：
//      部署 deploy/contact-server.py（见 deploy/部署说明-给运维.md），
//      后端跑通后把下面改为 '/api/contact' 即可。
//   留空 = 演示模式：只显示「提交成功」，不真正发送（方便先给领导看效果）。
const FORM_ENDPOINT = ''; // 例：'https://formspree.io/f/abcdwxyz'

const contactForm = document.getElementById('contactForm');
if (contactForm) {
  const statusEl = document.getElementById('formStatus');
  const submitBtn = document.getElementById('contactSubmit');

  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // 蜜罐命中 = 机器人，静默丢弃
    if (contactForm.querySelector('[name="_gotcha"]').value) return;

    // 必填校验
    if (!contactForm.checkValidity()) {
      statusEl.textContent = '请填写公司名称、联系人和联系电话。';
      statusEl.className = 'form-status error';
      contactForm.reportValidity && contactForm.reportValidity();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '提交中…';
    statusEl.textContent = '';
    statusEl.className = 'form-status';

    const data = new FormData(contactForm);
    data.append('来源', '杰涵官网 · 留言咨询');

    try {
      if (FORM_ENDPOINT) {
        const res = await fetch(FORM_ENDPOINT, {
          method: 'POST',
          body: data,
          headers: { 'Accept': 'application/json' }
        });
        if (!res.ok) throw new Error('提交失败');
      } else {
        // 演示模式：模拟网络延迟
        await new Promise((r) => setTimeout(r, 700));
        console.info('[留言咨询] 演示模式（未配置 FORM_ENDPOINT）。本次提交内容：',
          Object.fromEntries(data.entries()));
      }
      showContactSuccess();
    } catch (err) {
      submitBtn.disabled = false;
      submitBtn.textContent = '提交咨询 →';
      statusEl.textContent = '提交失败，请稍后重试。';
      statusEl.className = 'form-status error';
    }
  });
}

function showContactSuccess() {
  const form = document.getElementById('contactForm');
  if (!form) return;
  form.innerHTML =
    '<div class="form-success">' +
    '<div class="form-success-ic">✓</div>' +
    '<h3>提交成功！</h3>' +
    '<p>感谢您的咨询，杰涵商务专员会尽快与您联系。<br>请保持电话畅通。</p>' +
    '</div>';
}

console.log('🎉 杰涵·餐料百汇官网加载完成');
