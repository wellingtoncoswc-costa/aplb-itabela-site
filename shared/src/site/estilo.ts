/** CSS do site, portado do protótipo aprovado. Fontes servidas pelo próprio Worker em /assets/fontes. */
export const FONTES_CSS = `@font-face{font-family:"Barlow Condensed";font-weight:600;font-style:normal;font-display:swap;src:url("/assets/fontes/barlow-condensed-latin-600-normal.woff2") format("woff2")}
@font-face{font-family:"Barlow Condensed";font-weight:600;font-style:italic;font-display:swap;src:url("/assets/fontes/barlow-condensed-latin-600-italic.woff2") format("woff2")}
@font-face{font-family:"Barlow Condensed";font-weight:700;font-style:italic;font-display:swap;src:url("/assets/fontes/barlow-condensed-latin-700-italic.woff2") format("woff2")}
@font-face{font-family:"Barlow";font-weight:400;font-style:normal;font-display:swap;src:url("/assets/fontes/barlow-latin-400-normal.woff2") format("woff2")}
@font-face{font-family:"Barlow";font-weight:500;font-style:normal;font-display:swap;src:url("/assets/fontes/barlow-latin-500-normal.woff2") format("woff2")}
@font-face{font-family:"Barlow";font-weight:600;font-style:normal;font-display:swap;src:url("/assets/fontes/barlow-latin-600-normal.woff2") format("woff2")}`;

export const ESTILO_CSS = `:root{
  --red:#D00F14; --red-dark:#A00B0F; --ink:#2B2B2B; --ink-2:#4A4A4A; --sun:#F6C200;
  --paper:#F3F3F1; --line:#E1E1DD; --muted:#6E6E69; --white:#fff;
  --cond:"Barlow Condensed","Arial Narrow",sans-serif; --body:"Barlow",system-ui,sans-serif;
  --wrap:1180px;
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important;animation:none!important}}
body{margin:0;font-family:var(--body);color:var(--ink);background:var(--white);font-size:16px;line-height:1.55}
a{color:inherit}
img{max-width:100%;display:block}
:focus-visible{outline:3px solid var(--sun);outline-offset:2px}
.wrap{max-width:var(--wrap);margin:0 auto;padding:0 20px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}


/* utility bar */
.util{background:var(--ink);color:#d9d9d6;font-size:13.5px}
.util .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:42px;flex-wrap:wrap}
.util-info{display:flex;gap:22px;flex-wrap:wrap}
.util-info span{display:inline-flex;align-items:center;gap:6px}
.util svg{width:14px;height:14px;fill:none;stroke:var(--sun);stroke-width:2}
.search{display:flex;align-items:center;background:#3a3a3a;border-radius:3px;overflow:hidden}
.search input{background:transparent;border:0;color:#fff;font:inherit;padding:7px 10px;width:220px}
.search input::placeholder{color:#a9a9a5}
.search button{background:var(--red);border:0;color:#fff;padding:7px 12px;cursor:pointer;font:600 13px var(--body)}

/* header */
.head{background:#fff;border-bottom:1px solid var(--line)}
.head .wrap{display:flex;align-items:center;justify-content:space-between;gap:20px;padding-top:14px;padding-bottom:14px}
.brand{display:flex;align-items:flex-end;gap:14px;text-decoration:none}
.brand img{height:74px;width:auto}
.brand-nucleo{font:700 italic 26px/1 var(--cond);color:var(--ink);padding-bottom:6px;border-left:3px solid var(--red);padding-left:12px}
.btn{display:inline-flex;align-items:center;gap:8px;background:var(--red);color:#fff;text-decoration:none;font:600 15px var(--body);padding:11px 20px;border-radius:3px;border:0;cursor:pointer}
.btn:hover{background:var(--red-dark)}
.btn.ghost{background:transparent;color:var(--ink);box-shadow:inset 0 0 0 2px var(--ink)}
.btn.ghost:hover{background:var(--ink);color:#fff}
.btn.sun{background:var(--sun);color:var(--ink)}
.btn.sun:hover{background:#e3b300}

/* nav */
.nav{background:var(--red);position:sticky;top:0;z-index:20;box-shadow:0 2px 0 var(--red-dark)}
.nav .wrap{display:flex;align-items:stretch}
.menu{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap}
.menu>li{position:relative}
.menu>li>a,.menu>li>button{display:flex;align-items:center;gap:6px;height:50px;padding:0 15px;color:#fff;text-decoration:none;font:600 16.5px var(--cond);letter-spacing:.02em;background:none;border:0;cursor:pointer}
.menu>li>a:hover,.menu>li>button:hover,.menu>li.open>button,.menu>li>a.active,.menu>li>button.active{background:var(--red-dark)}
.menu>li>button::after{content:"";width:7px;height:7px;border-right:2px solid #fff;border-bottom:2px solid #fff;transform:rotate(45deg) translateY(-3px);opacity:.8}
.sub{display:none;position:absolute;top:100%;left:0;min-width:250px;background:#fff;list-style:none;margin:0;padding:6px 0;border-top:3px solid var(--sun);box-shadow:0 10px 24px rgba(43,43,43,.18)}
.menu>li.open .sub{display:block}
.sub a{display:block;padding:9px 18px;text-decoration:none;font-size:15px;color:var(--ink)}
.sub a:hover{background:var(--paper);color:var(--red)}
.burger{display:none;margin-left:auto;background:none;border:0;color:#fff;font:600 16px var(--cond);height:50px;padding:0 6px;cursor:pointer}

/* hero */
.hero{position:relative;background:var(--ink);color:#fff;overflow:hidden}
.slide{display:none;min-height:400px;position:relative}
.slide.on{display:block}
.slide .wrap{position:relative;z-index:2;display:flex;flex-direction:column;justify-content:center;min-height:400px;padding-top:40px;padding-bottom:70px}
.slide .tag{display:inline-block;align-self:flex-start;background:var(--sun);color:var(--ink);font:600 14px var(--body);padding:4px 10px;border-radius:2px;margin-bottom:16px}
.slide h1,.slide h2{font:700 italic clamp(40px,6.2vw,76px)/.95 var(--cond);margin:0 0 16px;max-width:15ch;letter-spacing:-.01em}
.slide .btn{align-self:flex-start}
.slide p{max-width:46ch;font-size:18px;margin:0 0 24px;color:#ececea}
/* swoosh: the logo's red-yellow stroke, stretched across the banner */
.swoosh{position:absolute;inset:0;z-index:1;pointer-events:none}
.swoosh::before,.swoosh::after{content:"";position:absolute;right:-10%;width:78%;transform-origin:right center}
.swoosh::before{top:44%;height:150px;background:linear-gradient(90deg,transparent 0%,var(--red) 30%,var(--red) 100%);clip-path:polygon(0 48%,100% 0,100% 100%,0 52%);transform:rotate(-8deg)}
.swoosh::after{top:51%;height:70px;background:linear-gradient(90deg,transparent 10%,var(--sun) 45%,#F28C00 100%);clip-path:polygon(0 49%,100% 0,100% 100%,0 51%);transform:rotate(-8deg)}
.hero.red{background:var(--red)}
.slide.red{background:var(--red)}
.slide.red .swoosh::before{background:linear-gradient(90deg,transparent 0%,var(--ink) 30%,var(--ink) 100%)}
.slide.paper{background:#fff;color:var(--ink)}
.slide.paper p{color:var(--ink-2)}
.hero-ctrl{position:absolute;z-index:3;left:0;right:0;bottom:22px}
.hero-ctrl .wrap{display:flex;align-items:center;gap:10px}
.dot{width:34px;height:6px;border:0;background:rgba(255,255,255,.4);cursor:pointer;padding:0}
.dot.on{background:var(--sun)}
.hero.light .dot{background:rgba(43,43,43,.25)}
.hero.light .dot.on{background:var(--red)}
.hero.light .arrow{background:rgba(43,43,43,.15);color:var(--ink)}
.arrow{background:rgba(0,0,0,.25);border:0;color:#fff;width:36px;height:36px;border-radius:50%;cursor:pointer;font-size:18px;margin-left:6px}

/* shortcuts */
.shortcuts{background:var(--paper);border-bottom:1px solid var(--line)}
.shortcuts ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(6,1fr)}
.shortcuts a{display:flex;flex-direction:column;align-items:center;gap:10px;padding:26px 10px;text-decoration:none;font:600 17px/1.15 var(--cond);text-align:center;color:var(--ink);border-right:1px solid var(--line)}
.shortcuts li:last-child a{border-right:0}
.shortcuts a:hover{background:#fff;color:var(--red)}
.shortcuts a:hover .ic{background:var(--red)}
.ic{width:54px;height:54px;border-radius:50%;background:var(--ink);display:grid;place-items:center;transition:background .15s}
.ic svg{width:26px;height:26px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}

/* sections */
section.block{padding:54px 0}
.sec-head{display:flex;align-items:baseline;justify-content:space-between;gap:16px;margin-bottom:22px;border-bottom:3px solid var(--ink);padding-bottom:8px}
.sec-head h2{font:700 italic 34px/1 var(--cond);margin:0}
.sec-head a{font-weight:600;font-size:15px;color:var(--red);text-decoration:none}
.sec-head a:hover{text-decoration:underline}
.home-grid{display:grid;grid-template-columns:1.75fr 1fr;gap:44px}

.news{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}
.news.list{grid-template-columns:repeat(3,1fr)}
.card{text-decoration:none;display:flex;flex-direction:column;gap:10px}
.thumb{aspect-ratio:16/10;border-radius:2px;position:relative;overflow:hidden;display:grid;place-items:center;color:rgba(255,255,255,.85);font:700 italic 22px var(--cond)}
.thumb.t0{background:var(--red)} .thumb.t1{background:var(--ink)} .thumb.t2{background:#5b5b57}
.thumb::after{content:"";position:absolute;left:-20%;right:-20%;top:58%;height:14px;background:var(--sun);transform:rotate(-8deg);opacity:.9}
.thumb.t0::after{background:var(--ink)}
.cat{font:600 13px var(--body);color:var(--red)}
.card h3{font:600 21px/1.15 var(--cond);margin:0;color:var(--ink)}
.card:hover h3{color:var(--red);text-decoration:underline;text-decoration-thickness:2px}
.meta{font-size:14px;color:var(--muted)}
.card p{margin:0;font-size:15px;color:var(--ink-2)}

.events{list-style:none;margin:0;padding:0}
.events li{display:grid;grid-template-columns:64px 1fr;gap:14px;padding:14px 0;border-bottom:1px solid var(--line)}
.events li:first-child{padding-top:0}
.date{background:var(--red);color:#fff;text-align:center;border-radius:2px;padding:6px 0 7px;align-self:start}
.date b{display:block;font:700 italic 30px/1 var(--cond)}
.date span{font:600 13px var(--body);text-transform:lowercase}
.events h3{font:600 19px/1.15 var(--cond);margin:0 0 3px}
.events p{margin:0;font-size:14.5px;color:var(--muted)}

.contact-band{background:var(--ink);color:#e7e7e4}
.contact-band .wrap{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:40px;padding-top:44px;padding-bottom:44px}
.contact-band h2{font:700 italic 26px/1 var(--cond);color:#fff;margin:0 0 14px}
.contact-band p{margin:0 0 6px}
.contact-band a{color:var(--sun)}
.links{list-style:none;margin:0;padding:0}
.links li{border-bottom:1px solid #444}
.links a{display:block;padding:9px 0;text-decoration:none;color:#fff}
.links a:hover{color:var(--sun)}

/* footer */
footer{background:#1f1f1f;color:#b5b5b1;font-size:14px}
footer .wrap{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding-top:18px;padding-bottom:18px}
footer a{color:#fff;text-decoration:none}
footer a:hover{color:var(--sun)}

/* inner pages */
.page-head{background:var(--ink);color:#fff;position:relative;overflow:hidden}
.page-head .wrap{position:relative;z-index:2;padding-top:30px;padding-bottom:34px}
.page-head h1{font:700 italic clamp(34px,4.6vw,52px)/1 var(--cond);margin:6px 0 0}
.page-head::after{content:"";position:absolute;right:-5%;top:55%;width:45%;height:22px;background:var(--red);transform:rotate(-8deg);box-shadow:0 16px 0 -6px var(--sun)}
.crumbs{font-size:14px;color:#c9c9c5}
.crumbs a{color:#fff;text-decoration:none}
.crumbs a:hover{text-decoration:underline}
.content{padding:40px 0 64px}
.layout{display:grid;grid-template-columns:250px 1fr;gap:40px}
.side h2{font:600 15px var(--body);color:var(--muted);margin:0 0 8px}
.side ul{list-style:none;margin:0 0 24px;padding:0;border-top:3px solid var(--red)}
.side a{display:block;padding:10px 12px;border-bottom:1px solid var(--line);text-decoration:none;font-size:15px}
.side a:hover{background:var(--paper)}
.side a.on{background:var(--paper);font-weight:600;color:var(--red);box-shadow:inset 3px 0 0 var(--red)}
.prose{max-width:72ch}
.prose h2{font:700 italic 30px/1.1 var(--cond);margin:28px 0 10px}
.prose p{margin:0 0 14px}

table.docs{width:100%;border-collapse:collapse;font-size:15px}
.docs th{text-align:left;background:var(--ink);color:#fff;font:600 14px var(--body);padding:10px 12px}
.docs td{padding:11px 12px;border-bottom:1px solid var(--line);vertical-align:top}
.docs tr:nth-child(even) td{background:#fafaf8}
.docs .num{white-space:nowrap;font-weight:600}
.dl{display:inline-flex;align-items:center;gap:6px;color:var(--red);font-weight:600;text-decoration:none;white-space:nowrap;background:none;border:0;cursor:pointer;font:600 14px var(--body);padding:0}
.dl:hover{text-decoration:underline}
.filters{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px}
.filters input,.filters select{font:inherit;padding:9px 12px;border:1px solid #cfcfca;border-radius:3px;background:#fff}
.filters input{flex:1;min-width:200px}
.empty{padding:24px;background:var(--paper);border-left:3px solid var(--sun)}

.people{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:22px}
.person{border:1px solid var(--line);border-radius:3px;overflow:hidden}
.avatar{aspect-ratio:1;background:var(--paper);display:grid;place-items:center;font:700 italic 54px var(--cond);color:var(--red)}
.person div.i{padding:12px 14px}
.person b{display:block;font:600 19px/1.15 var(--cond)}
.person span{font-size:14px;color:var(--muted)}

.albums{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:22px}
.album .thumb{aspect-ratio:4/3}

.form{display:grid;grid-template-columns:1fr 1fr;gap:16px;max-width:720px}
.form label{display:flex;flex-direction:column;gap:6px;font-weight:600;font-size:15px}
.form .full{grid-column:1/-1}
.form input,.form select,.form textarea{font:400 16px var(--body);padding:11px 12px;border:1px solid #c9c9c4;border-radius:3px}
.form textarea{min-height:120px;resize:vertical}
.ok{background:#eef7ee;border-left:4px solid #2e7d32;padding:16px 18px;max-width:720px}
.benefits{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin:10px 0 34px}
.benefits div{background:var(--paper);padding:18px;border-top:3px solid var(--red)}
.benefits b{display:block;font:600 20px/1.15 var(--cond);margin-bottom:6px}

details{border-bottom:1px solid var(--line);padding:4px 0}
summary{cursor:pointer;font:600 20px/1.3 var(--cond);padding:12px 0;list-style:none;display:flex;justify-content:space-between;gap:12px}
summary::-webkit-details-marker{display:none}
summary::after{content:"+";color:var(--red);font-size:26px;line-height:1}
details[open] summary::after{content:"–"}
details p{margin:0 0 14px;max-width:70ch}

.map{aspect-ratio:16/9;background:repeating-linear-gradient(0deg,#ecece8 0 1px,transparent 1px 40px),repeating-linear-gradient(90deg,#ecece8 0 1px,transparent 1px 40px),var(--paper);display:grid;place-items:center;border:1px solid var(--line);color:var(--muted);margin-bottom:20px}
.article .lead{font-size:19px;color:var(--ink-2)}
.article .thumb{margin:6px 0 22px}
.sitemap{columns:3;column-gap:40px}
.sitemap section{break-inside:avoid;margin-bottom:22px}
.sitemap h2{font:700 italic 24px var(--cond);margin:0 0 6px}
.sitemap ul{margin:0;padding-left:18px}

.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--ink);color:#fff;padding:12px 18px;border-radius:3px;font-size:15px;box-shadow:0 8px 24px rgba(0,0,0,.25);z-index:50;display:none}
.toast.on{display:block}
.wa{position:fixed;right:20px;bottom:20px;width:56px;height:56px;border-radius:50%;background:#25D366;display:grid;place-items:center;box-shadow:0 6px 18px rgba(0,0,0,.25);z-index:30}
.wa svg{width:30px;height:30px;fill:#fff}

@media (max-width:980px){
  .home-grid,.layout{grid-template-columns:1fr}
  .shortcuts ul{grid-template-columns:repeat(3,1fr)}
  .shortcuts li:nth-child(3n) a{border-right:0}
  .shortcuts li a{border-bottom:1px solid var(--line)}
  .contact-band .wrap{grid-template-columns:1fr}
  .news,.news.list{grid-template-columns:1fr 1fr}
  .side{order:2}
  .sitemap{columns:2}
}
@media (max-width:820px){
  .burger{display:block}
  .menu{display:none;flex-direction:column;width:100%}
  .nav.open .menu{display:flex}
  .nav .wrap{flex-wrap:wrap}
  .sub{position:static;box-shadow:none;border-top:0;background:var(--red-dark)}
  .sub a{color:#fff}
  .sub a:hover{background:rgba(0,0,0,.15);color:#fff}
  .util-info span:nth-child(3){display:none}
  .brand img{height:56px}
  .brand-nucleo{font-size:20px}
  .head .btn{display:none}
}
@media (max-width:600px){
  .news,.news.list,.benefits,.form{grid-template-columns:1fr}
  .search input{width:150px}
  .util-info span:nth-child(2){display:none}
  .sitemap{columns:1}
  .docs thead{display:none}
  .docs tr{display:block;border-bottom:1px solid var(--line);padding:8px 0}
  .docs td{display:block;border:0;padding:3px 0;background:none!important}
  .swoosh::before{top:auto;bottom:70px;height:80px;width:110%}
  .swoosh::after{top:auto;bottom:90px;height:36px;width:110%}
  .slide .wrap{padding-bottom:170px}
}
`;

/** Só entra na prévia do painel: destaca os campos que se podem clicar para editar. */
export const ESTILO_PREVIA_CSS = `
[data-edit]{cursor:pointer}
[data-edit]:hover{outline:2px dashed var(--red);outline-offset:3px}
`;

export const ESTILO_EXTRA_CSS = `
.chips{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px}
.chip{padding:6px 14px;border:1px solid #cfcfca;border-radius:999px;text-decoration:none;font-size:14.5px;color:var(--ink)}
.chip:hover{border-color:var(--red);color:var(--red)}
.chip.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.thumb img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.avatar img{width:100%;height:100%;object-fit:cover}
.fotos{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}
.fotos figure{margin:0}
.fotos img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:2px}
.fotos figcaption{font-size:14px;color:var(--muted);margin-top:4px}
.erro-form{background:#fdeeee;border-left:4px solid var(--red);padding:12px 16px;margin-top:12px;max-width:720px}
.rascunho-aviso{background:var(--sun);color:var(--ink);font:600 13px var(--body);padding:2px 8px;border-radius:2px}
`;
