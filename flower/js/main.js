
document.addEventListener('DOMContentLoaded', () => {
    // 轮播图逻辑
    const slider = document.querySelector('.slides');
    const dots = document.querySelectorAll('.dot');
    let index = 0;
    let timer = null;

    if(slider) {
        const update = () => {
            slider.style.transform = `translateX(-${index * 100}%)`;
            dots.forEach((d, i) => d.classList.toggle('active', i === index));
        };
        const next = () => { index = (index + 1) % dots.length; update(); };
        const start = () => timer = setInterval(next, 5000);
        dots.forEach((d, i) => d.addEventListener('click', () => { index = i; update(); clearInterval(timer); start(); }));
        slider.addEventListener('mouseenter', () => clearInterval(timer));
        slider.addEventListener('mouseleave', start);
        start();
    }

    // 视差动效预留
    window.addEventListener('scroll', () => {
        const scrolled = window.pageYOffset;
        const banner = document.querySelector('.slide img');
        if(banner) banner.style.transform = `translateY(${scrolled * 0.3}px)`;
    });
});
