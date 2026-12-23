import { CATEGORY_LABELS } from "@/lib/defaults";
import {
  CatalogPost,
  GalleryImageSlot,
  GlobalTemplateSettings,
  ParsedGuideContent,
} from "@/types/blog";

function escapeHtml(str: string): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttrUrl(url: string): string {
  const trimmed = String(url ?? "").trim();
  if (!trimmed) return "";
  if (/^(https?:\/\/|data:image\/|\/)/i.test(trimmed)) {
    return trimmed.replace(/"/g, "%22").replace(/'/g, "%27");
  }
  return "";
}

const REFERENCE_STYLE_CSS = `<style>
.bp-post-wrap,.bp-post-wrap *{box-sizing:border-box;margin:0;padding:0;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,sans-serif}

/* overflow: clip prevents horizontal scroll WITHOUT breaking position: sticky on desktop/laptop */
.bp-post-wrap{width:100%!important;max-width:100%!important;background-color:#ffffff!important;color:#0f172a;overflow:clip;display:block}

/* ================= 1. HERO COVER BANNER (IMAGE 1: THUMBNAIL) ================= */
.bp-post-hero{position:relative;width:100%;min-height:460px;background-color:#0e1420;background-size:cover;background-position:center;display:flex;align-items:flex-end;padding:clamp(120px,16vh,155px) clamp(16px,4vw,40px) clamp(40px,6vh,60px);color:#ffffff}
.bp-post-hero::before{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,20,32,.72) 0%,rgba(14,20,32,.48) 45%,rgba(14,20,32,.92) 100%);z-index:1}
.bp-post-hero-inner{position:relative;z-index:2;width:100%;max-width:1060px;margin:0 auto}

.bp-post-top-row{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:16px}
.bp-post-cat{display:inline-block;background:#f97316;color:#ffffff;font-size:11.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;padding:6px 14px;border-radius:50px}

.bp-post-save-btn{display:inline-flex!important;align-items:center!important;gap:8px;background:rgba(255,255,255,.14)!important;backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.28)!important;color:#ffffff!important;font-size:13px!important;font-weight:600!important;padding:8px 16px!important;border-radius:50px!important;cursor:pointer;transition:all .25s ease}
.bp-post-save-btn:hover{background:rgba(255,255,255,.24)!important;transform:translateY(-1px)}
.bp-post-save-btn svg{width:16px;height:16px;stroke:#f97316;fill:transparent;stroke-width:2.2;transition:fill .25s ease}
.bp-post-save-btn.is-liked{background:#ffffff!important;color:#0f172a!important;border-color:#ffffff!important}
.bp-post-save-btn.is-liked svg{fill:#f97316;stroke:#f97316}

.bp-post-title{font-size:clamp(1.85rem,4.4vw,3.15rem);font-weight:800;line-height:1.15;letter-spacing:-.025em;color:#ffffff!important;margin-bottom:14px;max-width:880px}
.bp-post-lead{font-size:clamp(.95rem,1.5vw,1.12rem);line-height:1.6;color:rgba(255,255,255,.88)!important;max-width:760px;margin-bottom:22px}

.bp-post-meta-bar{display:flex;align-items:center;flex-wrap:wrap;gap:20px;font-size:14px;font-weight:600;color:rgba(255,255,255,.9)}
.bp-post-meta-item{display:inline-flex;align-items:center;gap:8px}
.bp-post-meta-item svg{width:17px;height:17px;color:#f97316;flex-shrink:0}
.bp-post-brand-pill{display:inline-flex;align-items:center;gap:7px;font-weight:700;color:#ffffff}
.bp-post-brand-pill svg{width:18px;height:18px;color:#f97316}

/* ================= 2. QUICK TRIP SNAPSHOT STRIP ================= */
.bp-post-snap-sec{width:100%;background:#fdf7f0;border-bottom:1px solid #fae8d4;padding:24px clamp(16px,4vw,40px)}
.bp-post-snap-grid{max-width:1060px;margin:0 auto;display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.bp-snap-box{background:#ffffff;border:1px solid #fae8d4;border-radius:14px;padding:14px 16px}
.bp-snap-box span{display:block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#f97316;margin-bottom:4px}
.bp-snap-box strong{font-size:14px;font-weight:700;color:#0f172a;line-height:1.35;display:block}

/* ================= 3. MAIN ARTICLE LAYOUT (STICKY SIDEBAR + CONTENT) ================= */
.bp-post-body-sec{width:100%;background:#ffffff;padding:clamp(40px,6vw,68px) clamp(16px,4vw,40px) clamp(48px,6vw,72px)}
.bp-post-layout{max-width:1060px;margin:0 auto;display:grid;grid-template-columns:260px 1fr;gap:clamp(28px,4.5vw,52px);align-items:start}

/* Sticky Left Sidebar on Laptop & Big Screens */
.bp-post-sidebar{position:-webkit-sticky;position:sticky;top:96px;align-self:start;display:flex;flex-direction:column;gap:20px;z-index:10}
body.admin-bar .bp-post-sidebar{top:124px}

.bp-toc-card,.bp-share-card{background:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:20px}
.bp-side-heading{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#0f172a;margin-bottom:12px}
.bp-toc-list{list-style:none!important;display:flex;flex-direction:column;gap:6px}
.bp-toc-list a{display:block;font-size:13.5px;font-weight:600;color:#475569!important;text-decoration:none!important;padding:7px 12px;border-left:2.5px solid transparent;border-radius:0 8px 8px 0;transition:all .2s ease}
.bp-toc-list a:hover,.bp-toc-list a.is-active{color:#f97316!important;background:#fff7ed;border-left-color:#f97316}

.bp-share-row{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
.bp-share-btn{width:40px;height:40px;border-radius:50%!important;background:#ffffff!important;border:1px solid #e2e8f0!important;color:#0f172a!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;text-decoration:none!important;cursor:pointer;flex-shrink:0;transition:all .22s ease}
.bp-share-btn:hover{background:#f97316!important;border-color:#f97316!important;color:#ffffff!important;transform:translateY(-2px)}
.bp-share-btn svg{width:17px;height:17px}

/* Article Typography & Blocks */
.bp-article{min-width:0}
.bp-article section{margin-bottom:38px;scroll-margin-top:105px}
.bp-article h2{font-size:clamp(1.4rem,2.4vw,1.8rem);font-weight:800;color:#0f172a!important;letter-spacing:-.02em;line-height:1.25;margin-bottom:14px;padding-bottom:10px;border-bottom:2px solid #fff3e6}
.bp-article h3{font-size:17px;font-weight:700;color:#0f172a!important;margin:18px 0 8px}
.bp-article p{font-size:15.5px;line-height:1.78;color:#334155;margin-bottom:16px}
.bp-article ul{list-style:none!important;display:flex;flex-direction:column;gap:10px;margin:14px 0 18px}
.bp-article ul li{position:relative;padding-left:22px;font-size:15px;line-height:1.68;color:#334155}
.bp-article ul li::before{content:'';position:absolute;left:0;top:10px;width:8px;height:8px;border-radius:50%;background:#f97316}

/* How to Reach 3-Card Grid */
.bp-reach-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:18px 0}
.bp-reach-card{background:#fdf7f0;border:1px solid #fae8d4;border-radius:14px;padding:18px}
.bp-reach-mode{display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:800;color:#ea580c;text-transform:uppercase;letter-spacing:.04em;margin-bottom:8px}
.bp-reach-mode svg{width:17px;height:17px}
.bp-reach-card p{font-size:13.8px!important;line-height:1.6!important;color:#334155!important;margin-bottom:0!important}

/* ================= 3-4 IMAGE HORIZONTAL PLACE GALLERY (NO CAPTIONS) ================= */
.bp-place-gallery{
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(165px,1fr));
  gap:14px;
  margin:22px 0 26px;
}
.bp-gallery-item{
  margin:0;
  border-radius:15px;
  overflow:hidden;
  border:1px solid #e2e8f0;
  background:#f8fafc;
  box-shadow:0 8px 22px rgba(15,23,42,.05);
  transition:transform .28s cubic-bezier(.16,1,.3,1),box-shadow .28s ease;
}
.bp-gallery-item:hover{
  transform:translateY(-4px);
  box-shadow:0 14px 28px rgba(15,23,42,.09);
}
.bp-gallery-item img{
  width:100%;
  height:100%;
  aspect-ratio:4/3;
  object-fit:cover;
  display:block;
  transition:transform .55s cubic-bezier(.16,1,.3,1);
}
.bp-gallery-item:hover img{transform:scale(1.06)}

/* ================= RESPONSIVE DAY-BY-DAY ROUTE ITINERARY ================= */
.bp-blog-days{display:flex;flex-direction:column;gap:14px;margin:16px 0}
.bp-blog-day{position:relative;border:1px solid #e2e8f0;border-left:4px solid #f97316;border-radius:14px;padding:18px 20px;background:#ffffff;box-shadow:0 4px 14px rgba(15,23,42,.03);transition:border-color .2s ease,transform .2s ease}
.bp-blog-day:hover{border-color:#fdba74;border-left-color:#f97316}
.bp-blog-day-head{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:8px}
.bp-blog-day-num{display:inline-flex;align-items:center;background:#fff3e6;border:1px solid #fed7aa;color:#ea580c;font-size:12px;font-weight:800;padding:4px 12px;border-radius:50px;white-space:nowrap;flex-shrink:0}
.bp-blog-day-head strong{font-size:16px;font-weight:800;color:#0f172a;line-height:1.35}
.bp-blog-day p{font-size:14.5px!important;line-height:1.68!important;color:#475569!important;margin-bottom:0!important}

/* ================= INTERACTIVE PLACE MAP CARD ================= */
.bp-map-card{border:1px solid #e2e8f0;border-radius:18px;overflow:hidden;background:#f8fafc;box-shadow:0 10px 28px rgba(15,23,42,.05);margin:18px 0 24px}
.bp-map-topbar{background:#ffffff;padding:14px 18px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
.bp-map-loc{display:flex;align-items:center;gap:9px;font-size:14px;font-weight:700;color:#0f172a}
.bp-map-loc svg{width:18px;height:18px;color:#f97316;flex-shrink:0}
.bp-map-dir-btn{display:inline-flex!important;align-items:center!important;gap:6px;background:#fff7ed!important;border:1px solid #fdba74!important;color:#ea580c!important;text-decoration:none!important;font-size:12.5px!important;font-weight:700!important;padding:7px 14px!important;border-radius:50px!important;transition:all .2s ease}
.bp-map-dir-btn:hover{background:#f97316!important;border-color:#f97316!important;color:#ffffff!important}
.bp-map-frame-wrap{position:relative;width:100%;height:clamp(270px,38vw,380px);background:#e2e8f0}
.bp-map-frame-wrap iframe{width:100%!important;height:100%!important;border:0!important;display:block}

/* Highlight Tip Callout */
.bp-tip-callout{background:#fff7ed;border-left:4px solid #f97316;border-radius:0 14px 14px 0;padding:18px 20px;margin:20px 0}
.bp-tip-callout strong{display:block;font-size:14.5px;font-weight:800;color:#9a3412;margin-bottom:4px}
.bp-tip-callout p{font-size:14px!important;color:#7c2d12!important;margin-bottom:0!important;line-height:1.6!important}

/* Planner CTA Banner at Bottom of Post */
.bp-post-planner-cta{background:#0e1420;color:#ffffff;border-radius:18px;padding:24px 26px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;margin-top:32px}
.bp-post-planner-cta h3{font-size:18px;font-weight:800;color:#ffffff!important;margin:0 0 4px!important}
.bp-post-planner-cta p{font-size:13.5px!important;color:#94a3b8!important;margin:0!important}
.bp-post-planner-cta a{background:#f97316!important;color:#ffffff!important;text-decoration:none!important;font-size:14px;font-weight:700;padding:12px 22px;border-radius:10px;white-space:nowrap;transition:background-color .2s ease}
.bp-post-planner-cta a:hover{background:#ea580c!important}

/* First-Hand Exploration Authenticity Note Section */
.bp-exp-note{margin-top:24px;margin-bottom:36px;background:#fdf7f0;border:1px solid #fae8d4;border-radius:16px;padding:20px 22px;display:flex;align-items:flex-start;gap:14px}
.bp-exp-icon{width:42px;height:42px;border-radius:12px;background:#fff3e6;color:#f97316;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:2px}
.bp-exp-icon svg{width:20px;height:20px}
.bp-exp-content h4{font-size:15px;font-weight:800;color:#0f172a!important;margin-bottom:4px}
.bp-exp-content p{font-size:13.8px!important;line-height:1.62!important;color:#475569!important;margin-bottom:0!important}

/* ================= FAQ ACCORDION SECTION ================= */
.bp-faq-list{display:flex;flex-direction:column;gap:12px;margin-top:16px}
.bp-faq-item{border:1px solid #e2e8f0;border-radius:14px;background:#ffffff;overflow:hidden;transition:border-color .2s ease,box-shadow .2s ease}
.bp-faq-item.is-open{border-color:#fdba74;box-shadow:0 8px 22px rgba(249,115,22,.07)}
.bp-faq-q{width:100%!important;background:transparent!important;border:none!important;padding:16px 20px!important;text-align:left!important;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:14px;cursor:pointer;font-size:15px!important;font-weight:700!important;color:#0f172a!important;line-height:1.4!important;text-transform:none!important;letter-spacing:normal!important}
.bp-faq-q:hover{color:#f97316!important}
.bp-faq-icon{width:28px;height:28px;border-radius:50%;background:#fff3e6;color:#f97316;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;transition:transform .25s ease,background-color .2s ease,color .2s ease}
.bp-faq-icon svg{width:15px;height:15px}
.bp-faq-item.is-open .bp-faq-icon{transform:rotate(180deg);background:#f97316;color:#ffffff}
.bp-faq-a{display:none;padding:0 20px 18px;font-size:14.2px;line-height:1.68;color:#475569;border-top:1px solid #f8fafc}
.bp-faq-item.is-open .bp-faq-a{display:block}

/* ================= TEAM BAGPACKER & POWERED BY CREA SPACE FOOTER ================= */
.bp-post-footer{margin-top:34px;padding:22px 24px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:18px}
.bp-author-box{display:flex;align-items:center;gap:14px;min-width:0}
.bp-author-avatar{width:46px;height:46px;border-radius:50%;background:#fff3e6;border:1px solid #fed7aa;color:#f97316;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
.bp-author-avatar svg{width:22px;height:22px}
.bp-author-meta{display:flex;flex-direction:column;gap:2px}
.bp-author-meta strong{display:block;font-size:15.5px;font-weight:800;color:#0f172a;line-height:1.3}
.bp-author-meta span{display:block;font-size:13px;font-weight:500;color:#64748b;line-height:1.4}
.bp-author-meta a{color:#f97316!important;font-weight:700;text-decoration:none!important;transition:color .2s ease}
.bp-author-meta a:hover{color:#ea580c!important;text-decoration:underline!important}

.bp-footer-share-wrap{display:flex;align-items:center;gap:10px;flex-wrap:wrap}

/* ================= BOTTOM RELATED SECTIONS (TOP GUIDES + RELATED PLACES) ================= */
.bp-more-guides-sec{width:100%;background:#fdf7f0;border-top:1px solid #fae8d4;padding:clamp(48px,7vw,76px) clamp(16px,4vw,40px)}
.bp-more-container{max-width:1180px;margin:0 auto}
.bp-more-block{margin-bottom:clamp(44px,6vw,64px)}
.bp-more-block:last-child{margin-bottom:0}

.bp-more-head{display:flex;align-items:flex-end;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:24px}
.bp-more-kicker{display:block;font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#f97316;margin-bottom:4px}
.bp-more-head h2{font-size:clamp(1.45rem,2.8vw,1.95rem);font-weight:800;color:#0f172a!important;letter-spacing:-.02em;line-height:1.2}
.bp-more-all-link{font-size:13.5px;font-weight:700;color:#f97316!important;text-decoration:none!important;display:inline-flex;align-items:center;gap:5px;transition:transform .2s ease}
.bp-more-all-link:hover{transform:translateX(3px)}

.bp-more-track{display:grid;grid-template-columns:repeat(4,1fr);gap:22px;align-items:start}

.bp-mini-card{position:relative;background:#ffffff;border:1px solid #f1f5f9;border-radius:16px;padding:12px;display:flex;flex-direction:column;box-shadow:0 6px 20px rgba(15,23,42,.04);transition:transform .28s cubic-bezier(.16,1,.3,1),box-shadow .28s ease}
.bp-mini-card:hover{transform:translateY(-5px);box-shadow:0 14px 30px rgba(15,23,42,.08)}
.bp-mini-link{display:flex;flex-direction:column;text-decoration:none!important;color:inherit}

.bp-mini-thumb{position:relative;width:100%;aspect-ratio:16/10.5;border-radius:12px;overflow:hidden;background:#f1f5f9;margin-bottom:12px}
.bp-mini-thumb img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .5s cubic-bezier(.16,1,.3,1)}
.bp-mini-card:hover .bp-mini-thumb img{transform:scale(1.06)}

.bp-mini-badge{position:absolute;top:10px;left:10px;background:#f97316;color:#ffffff;font-size:10px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;padding:5px 11px;border-radius:50px;z-index:2;pointer-events:none}

.bp-mini-like{position:absolute;top:18px;right:18px;width:34px;height:34px;border-radius:50%!important;background:#ffffff!important;border:none!important;padding:0!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;cursor:pointer;box-shadow:0 4px 12px rgba(15,23,42,.16)!important;z-index:5;transition:transform .22s ease}
.bp-mini-like:hover{transform:scale(1.1)}
.bp-mini-like svg{width:16px;height:16px;stroke:#f97316;fill:transparent;stroke-width:2.2}
.bp-mini-like.is-liked svg{fill:#f97316;stroke:#f97316}

.bp-mini-meta{font-size:12px;font-weight:600;color:#64748b;margin-bottom:6px;display:flex;align-items:center;gap:6px}
.bp-mini-title{font-size:15.5px;font-weight:800;line-height:1.34;letter-spacing:-.015em;color:#0f172a!important;margin-bottom:6px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;transition:color .2s ease}
.bp-mini-card:hover .bp-mini-title{color:#f97316!important}
.bp-mini-excerpt{font-size:13px;line-height:1.55;color:#64748b;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}

/* Toast */
.bp-post-toast{position:fixed;bottom:24px;right:24px;background:#0e1420;color:#ffffff;font-size:13.5px;font-weight:600;padding:12px 18px;border-radius:12px;box-shadow:0 12px 30px rgba(0,0,0,.25);border-left:4px solid #f97316;z-index:99999;opacity:0;transform:translateY(14px);pointer-events:none;transition:opacity .25s ease,transform .25s ease}
.bp-post-toast.is-shown{opacity:1;transform:translateY(0)}

/* Entrance Animations */
@keyframes bpPostUp{0%{opacity:0;transform:translateY(18px)}100%{opacity:1;transform:translateY(0)}}
.bp-p-anim1{animation:bpPostUp .55s cubic-bezier(.16,1,.3,1) both}
.bp-p-anim2{animation:bpPostUp .65s cubic-bezier(.16,1,.3,1) .1s both}
.bp-p-anim3{animation:bpPostUp .75s cubic-bezier(.16,1,.3,1) .18s both}

/* ================= RESPONSIVE BREAKPOINTS ================= */
@media(max-width:1024px){
  .bp-more-track{grid-template-columns:repeat(2,1fr)}
}
@media(max-width:960px){
  .bp-post-layout{grid-template-columns:1fr}
  .bp-post-sidebar{position:static;order:2}
  .bp-post-snap-grid{grid-template-columns:repeat(2,1fr)}
  .bp-reach-grid{grid-template-columns:1fr}
}

/* Mobile & Small Screens: Keep 3-4 Place Gallery Images in a Horizontal Scroll Row */
@media(max-width:768px){
  .bp-place-gallery{
    display:flex;
    flex-wrap:nowrap;
    overflow-x:auto;
    scroll-snap-type:x mandatory;
    -webkit-overflow-scrolling:touch;
    gap:12px;
    padding-bottom:8px;
    scrollbar-width:none;
  }
  .bp-place-gallery::-webkit-scrollbar{display:none}
  .bp-gallery-item{
    flex:0 0 230px;
    min-width:230px;
    scroll-snap-align:start;
  }
  .bp-gallery-item:hover{transform:none}

  .bp-more-guides-sec{padding-left:0;padding-right:0}
  .bp-more-head{padding:0 16px}
  .bp-more-track{
    display:flex;
    flex-wrap:nowrap;
    overflow-x:auto;
    scroll-snap-type:x mandatory;
    -webkit-overflow-scrolling:touch;
    gap:14px;
    padding:4px 16px 14px;
    scrollbar-width:none;
  }
  .bp-more-track::-webkit-scrollbar{display:none}
  .bp-mini-card{
    flex:0 0 265px;
    min-width:265px;
    scroll-snap-align:start;
  }
  .bp-mini-card:hover{transform:none}
}

/* Small Screen & Mobile Refinements for Itinerary & Team BagPacker Footer */
@media(max-width:600px){
  .bp-post-snap-grid{grid-template-columns:1fr}
  .bp-post-planner-cta a,.bp-map-dir-btn{width:100%;justify-content:center;text-align:center}
  .bp-exp-note{flex-direction:column;gap:10px}

  /* Itinerary cards stack cleanly on narrow phones */
  .bp-blog-day{padding:15px 16px}
  .bp-blog-day-head{flex-direction:column;align-items:flex-start;gap:6px}
  .bp-blog-day-head strong{font-size:15px}
  .bp-blog-day p{font-size:13.8px!important}

  /* Team BagPacker & 4 Social Buttons stack cleanly and center on mobile */
  .bp-post-footer{flex-direction:column;align-items:flex-start;padding:18px;gap:16px}
  .bp-footer-share-wrap{width:100%;padding-top:14px;border-top:1px solid #e2e8f0;justify-content:flex-start;gap:12px}

  .bp-post-toast{left:16px;right:16px;bottom:16px;text-align:center}
}
</style>`;

const SVG_HEART = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;

const SVG_COMPASS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`;

const SVG_CALENDAR = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;

const SVG_AIR = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>`;

const SVG_TRAIN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="16" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><path d="M8 15h0"/><path d="M16 15h0"/></svg>`;

const SVG_ROAD = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`;

const SVG_MAP_PIN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`;

const SVG_EXTERNAL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`;

const SVG_SHIELD = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`;

const SVG_CHEVRON_DOWN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`;

const SVG_WHATSAPP = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`;

const SVG_FACEBOOK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>`;

const SVG_INSTAGRAM = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>`;

const SVG_YOUTUBE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/></svg>`;

const SVG_LINK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;

export interface CompileBlogOptions {
  parsed: ParsedGuideContent;
  heroImageUrl: string;
  galleryImages: GalleryImageSlot[];
  settings: GlobalTemplateSettings;
  catalogPosts?: CatalogPost[];
  forPreview?: boolean;
}

const PLACEHOLDER_GALLERY_SVGS = [
  "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect fill="#fdf7f0" width="800" height="600"/><circle cx="400" cy="270" r="46" fill="#ffedd5"/><path d="M240 420l110-120 85 90 65-70 100 100H240z" fill="#fdba74"/><text x="400" y="485" font-family="sans-serif" font-size="22" font-weight="700" fill="#ea580c" text-anchor="middle">Add Scenic Image URL in Studio</text></svg>`
    ),
];

export function compileBlogHtml(options: CompileBlogOptions): string {
  const { parsed, heroImageUrl, galleryImages, settings, forPreview = false } = options;

  const categoryLabel = CATEGORY_LABELS[parsed.category] || "Mountains";
  const encodedMap = encodeURIComponent(parsed.mapQuery);
  const safeHeroUrl = escapeAttrUrl(heroImageUrl);
  const heroBgStyle = safeHeroUrl
    ? ` style="background-image:url('${safeHeroUrl}')"`
    : "";

  const now = new Date();
  const initialDateText = `Updated ${now.toLocaleString("en-US", { month: "long" })} ${now.getFullYear()}`;

  const galleryItemsHtml = galleryImages
    .map((slot, idx) => {
      const safeSrc = escapeAttrUrl(slot.url);
      const src = safeSrc || (forPreview ? PLACEHOLDER_GALLERY_SVGS[0] : "");
      if (!src && !forPreview) {
        return `          <figure class="bp-gallery-item"><img src="" alt="${escapeHtml(slot.alt || `Scenic spot ${idx + 1}`)}" loading="lazy"></figure>`;
      }
      return `          <figure class="bp-gallery-item"><img src="${src}" alt="${escapeHtml(slot.alt || `Scenic spot ${idx + 1}`)}" loading="lazy"></figure>`;
    })
    .join("\n");

  const overviewHtml = parsed.overviewParagraphs
    .map((p) => `          <p>${escapeHtml(p)}</p>`)
    .join("\n");

  const attractionsBulletsHtml = parsed.attractionsBullets
    .map((b) => `            <li>${escapeHtml(b)}</li>`)
    .join("\n");

  const itineraryHtml = parsed.itineraryDays
    .map(
      (d) => `          <div class="bp-blog-day">
            <div class="bp-blog-day-head">
              <span class="bp-blog-day-num">${escapeHtml(d.dayLabel)}</span>
              <strong>${escapeHtml(d.title)}</strong>
            </div>
            <p>${escapeHtml(d.description)}</p>
          </div>`
    )
    .join("\n");

  const faqHtml = parsed.faqs
    .map(
      (f, idx) => `          <div class="bp-faq-item${idx === 0 ? " is-open" : ""}">
            <button type="button" class="bp-faq-q" aria-expanded="${idx === 0 ? "true" : "false"}">
              <span>${escapeHtml(f.question)}</span>
              <span class="bp-faq-icon">${SVG_CHEVRON_DOWN}</span>
            </button>
            <div class="bp-faq-a">${escapeHtml(f.answer)}</div>
          </div>`
    )
    .join("\n");

  const waBase = escapeAttrUrl(settings.share_and_social.whatsapp_share_base) || "https://api.whatsapp.com/send?text=";
  const fbBase = escapeAttrUrl(settings.share_and_social.facebook_share_base) || "https://www.facebook.com/sharer/sharer.php?u=";
  const igUrl = escapeAttrUrl(settings.share_and_social.instagram_url) || "https://www.instagram.com/";
  const ytUrl = escapeAttrUrl(settings.share_and_social.youtube_url) || "https://www.youtube.com/";
  const plannerUrl = escapeAttrUrl(settings.planner_cta.button_url) || "#";
  const poweredUrl = escapeAttrUrl(settings.footer_brand.powered_by_url) || "https://creaspace.in";
  const viewAllUrl = escapeAttrUrl(settings.more_guides_links.view_all_guides_url) || "https://bagpacker.in/travel-guides/";
  const exploreCatUrl = escapeAttrUrl(settings.more_guides_links.explore_category_url) || "https://bagpacker.in/travel-guides/";

  const fragment = `<!-- Google Fonts: Plus Jakarta Sans -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">

${REFERENCE_STYLE_CSS}

<article class="bp-post-wrap" id="bpBlogArticle" data-post-id="${escapeHtml(parsed.postId)}" data-post-category="${escapeHtml(parsed.category)}" data-map-query="${escapeHtml(parsed.mapQuery)}">

  <!-- ================= 1. HERO COVER BANNER ================= -->
  <header class="bp-post-hero" id="bpPostHero"${heroBgStyle}>
    <div class="bp-post-hero-inner">
      <div class="bp-post-top-row">
        <span class="bp-post-cat" id="bpPostCategory">${escapeHtml(categoryLabel)}</span>
        <button type="button" class="bp-post-save-btn" id="bpPostSaveBtn" aria-pressed="false">
          ${SVG_HEART}
          <span id="bpPostSaveText">Save Guide</span>
        </button>
      </div>
      <h1 class="bp-post-title bp-p-anim1" id="bpPostTitle">${escapeHtml(parsed.title)}</h1>
      <p class="bp-post-lead bp-p-anim2" id="bpPostExcerpt">${escapeHtml(parsed.excerpt)}</p>
      <div class="bp-post-meta-bar bp-p-anim3">
        <span class="bp-post-brand-pill" id="bpPostAuthor">
          ${SVG_COMPASS}
          BagPacker
        </span>
        <span class="bp-post-meta-item" id="bpPostAutoDate">
          ${SVG_CALENDAR}
          <span>${escapeHtml(initialDateText)}</span>
        </span>
      </div>
    </div>
  </header>

  <!-- ================= 2. QUICK TRIP SNAPSHOT STRIP ================= -->
  <section class="bp-post-snap-sec" aria-label="Quick Trip Snapshot">
    <div class="bp-post-snap-grid">
      <div class="bp-snap-box">
        <span>Best Time to Visit</span>
        <strong>${escapeHtml(parsed.snapshot.bestTime)}</strong>
      </div>
      <div class="bp-snap-box">
        <span>Nearest Transit Hub</span>
        <strong>${escapeHtml(parsed.snapshot.nearestHub)}</strong>
      </div>
      <div class="bp-snap-box">
        <span>Ideal Duration</span>
        <strong>${escapeHtml(parsed.snapshot.idealDuration)}</strong>
      </div>
      <div class="bp-snap-box">
        <span>Est. Daily Budget</span>
        <strong>${escapeHtml(parsed.snapshot.dailyBudget)}</strong>
      </div>
    </div>
  </section>

  <!-- ================= 3. MAIN ARTICLE LAYOUT ================= -->
  <div class="bp-post-body-sec">
    <div class="bp-post-layout">

      <!-- Sticky Left Sidebar -->
      <aside class="bp-post-sidebar" id="bpPostSidebar">
        <nav class="bp-toc-card" aria-label="In This Guide">
          <div class="bp-side-heading">In This Guide</div>
          <ul class="bp-toc-list" id="bpTocList">
            <li><a href="#sec-overview" class="is-active">1. Destination Overview</a></li>
            <li><a href="#sec-reach">2. How to Reach</a></li>
            <li><a href="#sec-views">3. Scenic Views &amp; Spots</a></li>
            <li><a href="#sec-itinerary">4. Day-by-Day Itinerary</a></li>
            <li><a href="#sec-map">5. Location &amp; Route Map</a></li>
            <li><a href="#sec-tips">6. Essential Travel Tips</a></li>
            <li><a href="#sec-faq">7. Frequently Asked Questions</a></li>
          </ul>
        </nav>

        <div class="bp-share-card">
          <div class="bp-side-heading">${escapeHtml(settings.share_and_social.sidebar_heading)}</div>
          <div class="bp-share-row">
            <a href="#" class="bp-share-btn" data-bp-share="whatsapp" title="Share on WhatsApp" aria-label="Share on WhatsApp">${SVG_WHATSAPP}</a>
            <a href="#" class="bp-share-btn" data-bp-share="facebook" title="Share on Facebook" aria-label="Share on Facebook">${SVG_FACEBOOK}</a>
            <a href="${igUrl}" class="bp-share-btn" target="_blank" rel="noopener noreferrer" title="BagPacker on Instagram" aria-label="Instagram">${SVG_INSTAGRAM}</a>
            <button type="button" class="bp-share-btn" data-bp-share="copy" title="Copy Guide Link" aria-label="Copy Guide Link">${SVG_LINK}</button>
          </div>
        </div>
      </aside>

      <!-- Main Article Content -->
      <div class="bp-article">

        <section id="sec-overview">
          <h2>Destination Overview</h2>
${overviewHtml}
        </section>

        <section id="sec-reach">
          <h2>How to Reach</h2>
          <p>${escapeHtml(parsed.reachIntro)}</p>
          <div class="bp-reach-grid">
            <div class="bp-reach-card">
              <div class="bp-reach-mode">${SVG_AIR} By Air</div>
              <p>${escapeHtml(parsed.reachCards.air)}</p>
            </div>
            <div class="bp-reach-card">
              <div class="bp-reach-mode">${SVG_TRAIN} By Train</div>
              <p>${escapeHtml(parsed.reachCards.train)}</p>
            </div>
            <div class="bp-reach-card">
              <div class="bp-reach-mode">${SVG_ROAD} By Road / Bus</div>
              <p>${escapeHtml(parsed.reachCards.road)}</p>
            </div>
          </div>
        </section>

        <section id="sec-views">
          <h2>Top Attractions &amp; Scenic Views</h2>
          <p>${escapeHtml(parsed.viewsIntro)}</p>
          <div class="bp-place-gallery">
${galleryItemsHtml}
          </div>
          <ul>
${attractionsBulletsHtml}
          </ul>
        </section>

        <section id="sec-itinerary">
          <h2>Suggested Route Itinerary</h2>
          <div class="bp-blog-days">
${itineraryHtml}
          </div>
        </section>

        <section id="sec-map">
          <h2>Location &amp; Route Map</h2>
          <div class="bp-map-card">
            <div class="bp-map-topbar">
              <div class="bp-map-loc">
                ${SVG_MAP_PIN}
                <span id="bpMapLabel">${escapeHtml(parsed.mapQuery)}</span>
              </div>
              <a class="bp-map-dir-btn" id="bpMapExtLink" href="https://www.google.com/maps/search/?api=1&amp;query=${encodedMap}" target="_blank" rel="noopener noreferrer">
                Open in Google Maps ${SVG_EXTERNAL}
              </a>
            </div>
            <div class="bp-map-frame-wrap">
              <iframe id="bpPlaceMapFrame" src="https://maps.google.com/maps?q=${encodedMap}&amp;t=&amp;z=10&amp;ie=UTF8&amp;iwloc=&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen title="Map of ${escapeHtml(parsed.mapQuery)}"></iframe>
            </div>
          </div>
        </section>

        <section id="sec-tips">
          <h2>Essential Travel Tips</h2>
          <div class="bp-tip-callout">
            <strong>${escapeHtml(parsed.tipTitle)}</strong>
            <p>${escapeHtml(parsed.tipBody)}</p>
          </div>
        </section>

        <div class="bp-post-planner-cta">
          <div>
            <h3>${escapeHtml(settings.planner_cta.heading)}</h3>
            <p>${escapeHtml(settings.planner_cta.subtext)}</p>
          </div>
          <a href="${plannerUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(settings.planner_cta.button_text)}</a>
        </div>

        <div class="bp-exp-note">
          <div class="bp-exp-icon">${SVG_SHIELD}</div>
          <div class="bp-exp-content">
            <h4>${escapeHtml(settings.authenticity_note.heading)}</h4>
            <p>${escapeHtml(settings.authenticity_note.body)}</p>
          </div>
        </div>

        <section id="sec-faq">
          <h2>Frequently Asked Questions</h2>
          <div class="bp-faq-list" id="bpFaqList">
${faqHtml}
          </div>
        </section>

        <footer class="bp-post-footer">
          <div class="bp-author-box">
            <div class="bp-author-avatar">${SVG_COMPASS}</div>
            <div class="bp-author-meta">
              <strong>${escapeHtml(settings.footer_brand.team_name)}</strong>
              <span>${escapeHtml(settings.footer_brand.powered_by_prefix)}<a href="${poweredUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(settings.footer_brand.powered_by_name)}</a></span>
            </div>
          </div>
          <div class="bp-footer-share-wrap">
            <a href="${igUrl}" class="bp-share-btn" target="_blank" rel="noopener noreferrer" title="Instagram" aria-label="Instagram">${SVG_INSTAGRAM}</a>
            <a href="#" class="bp-share-btn" data-bp-share="facebook" title="Share on Facebook" aria-label="Facebook">${SVG_FACEBOOK}</a>
            <a href="${ytUrl}" class="bp-share-btn" target="_blank" rel="noopener noreferrer" title="YouTube" aria-label="YouTube">${SVG_YOUTUBE}</a>
            <button type="button" class="bp-share-btn" data-bp-share="copy" title="Copy Guide Link" aria-label="Copy Guide Link">${SVG_LINK}</button>
          </div>
        </footer>

      </div>
    </div>
  </div>

  <!-- ================= 4. BOTTOM DISCOVERY GRIDS ================= -->
  <section class="bp-more-guides-sec" aria-label="More Travel Guides">
    <div class="bp-more-container">

      <div class="bp-more-block">
        <div class="bp-more-head">
          <div>
            <span class="bp-more-kicker">Curated Travel Guides</span>
            <h2>Top Guides by BagPacker</h2>
          </div>
          <a href="${viewAllUrl}" class="bp-more-all-link">View All Guides &rarr;</a>
        </div>
        <div class="bp-more-track" id="bpTopGuidesTrack"></div>
      </div>

      <div class="bp-more-block">
        <div class="bp-more-head">
          <div>
            <span class="bp-more-kicker" id="bpRelatedKicker">More in ${escapeHtml(categoryLabel)}</span>
            <h2>Related Destinations</h2>
          </div>
          <a href="${exploreCatUrl}" class="bp-more-all-link">Explore Category &rarr;</a>
        </div>
        <div class="bp-more-track" id="bpRelatedPlacesTrack"></div>
      </div>

    </div>
  </section>

</article>

<div class="bp-post-toast" id="bpPostToast" role="status" aria-live="polite"></div>

<script>
(function(){
  var article = document.getElementById('bpBlogArticle');
  if(!article) return;

  var postId = article.getAttribute('data-post-id') || 'guide-post';
  var postCat = article.getAttribute('data-post-category') || 'mountains';
  var mapQuery = article.getAttribute('data-map-query') || '';

  /* 1. Toast Helper */
  var toastEl = document.getElementById('bpPostToast');
  var toastTimer = null;
  function showToast(msg){
    if(!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toastEl.classList.remove('is-shown'); }, 2600);
  }

  /* 2. Dynamic Updated Month & Year */
  var dateEl = document.getElementById('bpPostAutoDate');
  if(dateEl){
    var d = new Date();
    var months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    var span = dateEl.querySelector('span');
    var label = 'Updated ' + months[d.getMonth()] + ' ' + d.getFullYear();
    if(span){ span.textContent = label; }
  }

  /* 3. Save / Bookmark Toggle (Synced with bp_saved_guides_v1) */
  var SAVE_KEY = 'bp_saved_guides_v1';
  function getSavedList(){
    try {
      var parsed = JSON.parse(localStorage.getItem(SAVE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch(e){ return []; }
  }
  function findSavedIndex(list, id){
    for(var i = 0; i < list.length; i++){
      var item = list[i];
      if(typeof item === 'string' && item === id) return i;
      if(item && typeof item === 'object' && item.id === id) return i;
    }
    return -1;
  }
  function setSavedList(list){
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(list)); } catch(e){}
    try { window.dispatchEvent(new Event('bp-saved-updated')); } catch(e){}
    if(typeof window.bpUpdateSavedBadge === 'function'){
      try { window.bpUpdateSavedBadge(); } catch(e){}
    }
  }
  function getHeroImgUrl(){
    var heroEl = document.getElementById('bpPostHero');
    var heroBg = (heroEl && (heroEl.style.backgroundImage || window.getComputedStyle(heroEl).backgroundImage)) || '';
    var imgMatch = heroBg.match(/url\\((['"]?)(.*?)\\1\\)/i);
    var heroImgUrl = (imgMatch && imgMatch[2] && imgMatch[2] !== 'none') ? imgMatch[2] : '';
    if(!heroImgUrl){
      var firstGalImg = document.querySelector('.bp-gallery-item img');
      if(firstGalImg && firstGalImg.getAttribute('src')){
        heroImgUrl = firstGalImg.getAttribute('src');
      }
    }
    return heroImgUrl;
  }

  var saveBtn = document.getElementById('bpPostSaveBtn');
  var saveText = document.getElementById('bpPostSaveText');
  function syncMainSaveBtn(){
    if(!saveBtn) return;
    var saved = findSavedIndex(getSavedList(), postId) !== -1;
    saveBtn.classList.toggle('is-liked', saved);
    saveBtn.setAttribute('aria-pressed', saved ? 'true' : 'false');
    if(saveText){ saveText.textContent = saved ? 'Saved' : 'Save Guide'; }
  }
  syncMainSaveBtn();

  if(saveBtn){
    saveBtn.addEventListener('click', function(){
      var list = getSavedList();
      var idx = findSavedIndex(list, postId);
      if(idx === -1){
        var catEl = document.getElementById('bpPostCategory');
        var dateSpanEl = document.getElementById('bpPostAutoDate');
        var titleEl = document.getElementById('bpPostTitle');
        var excerptEl = document.getElementById('bpPostExcerpt');
        list.push({
          id: postId,
          url: window.location.href.split('#')[0],
          img: getHeroImgUrl(),
          badge: catEl ? catEl.textContent.trim() : 'Travel Guide',
          author: 'BagPacker',
          readTime: dateSpanEl ? dateSpanEl.textContent.trim() : 'Travel Guide',
          title: titleEl ? titleEl.textContent.trim() : document.title,
          excerpt: excerptEl ? excerptEl.textContent.trim() : ''
        });
        showToast('Guide saved to your bookmarks');
      } else {
        list.splice(idx, 1);
        showToast('Removed from saved guides');
      }
      setSavedList(list);
      syncMainSaveBtn();
    });
  }

  /* 4. Map Query Sync */
  if(mapQuery){
    var mapLabel = document.getElementById('bpMapLabel');
    var mapExt = document.getElementById('bpMapExtLink');
    var mapFrame = document.getElementById('bpPlaceMapFrame');
    var enc = encodeURIComponent(mapQuery);
    if(mapLabel) mapLabel.textContent = mapQuery;
    if(mapExt) mapExt.href = 'https://www.google.com/maps/search/?api=1&query=' + enc;
    if(mapFrame) mapFrame.src = 'https://maps.google.com/maps?q=' + enc + '&t=&z=10&ie=UTF8&iwloc=&output=embed';
  }

  /* 5. Sticky TOC Scroll-Spy */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('#bpTocList a'));
  var trackedSections = tocLinks.map(function(a){
    var href = a.getAttribute('href') || '';
    return href.charAt(0) === '#' ? document.getElementById(href.slice(1)) : null;
  });

  tocLinks.forEach(function(link){
    link.addEventListener('click', function(e){
      var href = link.getAttribute('href') || '';
      if(href.charAt(0) === '#'){
        var target = document.getElementById(href.slice(1));
        if(target){
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });
  });

  function updateTocActive(){
    var activeIdx = 0;
    var offset = 150;
    for(var i = 0; i < trackedSections.length; i++){
      var sec = trackedSections[i];
      if(!sec) continue;
      if(sec.getBoundingClientRect().top <= offset){
        activeIdx = i;
      }
    }
    tocLinks.forEach(function(a, i){
      a.classList.toggle('is-active', i === activeIdx);
    });
  }
  window.addEventListener('scroll', updateTocActive, { passive: true });
  updateTocActive();

  /* 6. FAQ Accordion */
  var faqButtons = document.querySelectorAll('#bpFaqList .bp-faq-q');
  faqButtons.forEach(function(btn){
    btn.addEventListener('click', function(){
      var item = btn.closest('.bp-faq-item');
      if(!item) return;
      var isOpen = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  });

  /* 7. Share Buttons */
  var WA_BASE = ${JSON.stringify(waBase)};
  var FB_BASE = ${JSON.stringify(fbBase)};
  var shareBtns = document.querySelectorAll('[data-bp-share]');
  shareBtns.forEach(function(btn){
    btn.addEventListener('click', function(e){
      e.preventDefault();
      var mode = btn.getAttribute('data-bp-share');
      var pageUrl = window.location.href;
      var titleEl = document.getElementById('bpPostTitle');
      var titleTxt = titleEl ? titleEl.textContent : 'BagPacker Travel Guide';
      if(mode === 'whatsapp'){
        window.open(WA_BASE + encodeURIComponent(titleTxt + ' - ' + pageUrl), '_blank', 'noopener,noreferrer');
      } else if(mode === 'facebook'){
        window.open(FB_BASE + encodeURIComponent(pageUrl), '_blank', 'noopener,noreferrer');
      } else if(mode === 'copy'){
        if(navigator.clipboard && navigator.clipboard.writeText){
          navigator.clipboard.writeText(pageUrl).then(function(){
            showToast('Guide link copied to clipboard');
          }).catch(function(){
            showToast('Copy link: ' + pageUrl);
          });
        } else {
          var tmp = document.createElement('input');
          tmp.value = pageUrl;
          document.body.appendChild(tmp);
          tmp.select();
          try { document.execCommand('copy'); showToast('Guide link copied to clipboard'); }
          catch(err){ showToast('Copy link ready'); }
          document.body.removeChild(tmp);
        }
      }
    });
  });

  /* 8. Bottom Discovery Grids (Live WordPress REST API from https://bagpacker.in) */
  var WP_SITE_URL = 'https://bagpacker.in';

  var catBadgeEl = document.getElementById('bpPostCategory');
  var relKickerEl = document.getElementById('bpRelatedKicker');
  if(catBadgeEl && relKickerEl && catBadgeEl.textContent && catBadgeEl.textContent.trim()){
    relKickerEl.textContent = 'More in ' + catBadgeEl.textContent.trim();
  }

  function decodeHtmlText(raw){
    if(!raw) return '';
    var tmp = document.createElement('div');
    tmp.innerHTML = String(raw);
    return (tmp.textContent || tmp.innerText || '').replace(/\\s+/g, ' ').trim();
  }

  function escHtmlAttr(str){
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isCurrentWpPost(wpPost){
    if(!wpPost) return false;
    var pSlug = String(wpPost.slug || '').toLowerCase();
    var curSlug = String(postId || '').replace(/^guide-/i, '').toLowerCase();
    if(pSlug && curSlug){
      if(pSlug === curSlug) return true;
      var escapedCur = curSlug.replace(/[.*+?^$()|[\\]\\\\]/g, '\\\\$&');
      if(new RegExp('^' + escapedCur + '-\\\\d+$').test(pSlug)) return true;
    }
    if(wpPost.link){
      try {
        var curPath = window.location.pathname.replace(/\\/+$/, '').toLowerCase();
        var postPath = new URL(wpPost.link).pathname.replace(/\\/+$/, '').toLowerCase();
        if(curPath && curPath !== '/' && postPath && curPath === postPath) return true;
      } catch(e){}
    }
    return false;
  }

  function mapWpPost(wpPost){
    var slug = String(wpPost.slug || wpPost.id || '');
    var titleText = decodeHtmlText(wpPost.title && wpPost.title.rendered);
    var excerptText = decodeHtmlText(wpPost.excerpt && wpPost.excerpt.rendered);
    var mediaArr = wpPost._embedded && wpPost._embedded['wp:featuredmedia'];
    var imgUrl = (mediaArr && mediaArr[0] && mediaArr[0].source_url) ? String(mediaArr[0].source_url) : '';
    var termsGroups = wpPost._embedded && wpPost._embedded['wp:term'];
    var catTerms = (termsGroups && Array.isArray(termsGroups[0])) ? termsGroups[0] : [];
    var primaryCatName = (catTerms[0] && catTerms[0].name) ? decodeHtmlText(catTerms[0].name) : 'Travel Guide';
    var termSlugs = catTerms.map(function(t){ return String(t.slug || '').toLowerCase(); }).filter(Boolean);
    return {
      id: 'guide-' + slug,
      url: String(wpPost.link || (WP_SITE_URL + '/travel-guides/')),
      title: titleText,
      excerpt: excerptText,
      image: imgUrl,
      categoryLabel: primaryCatName,
      termSlugs: termSlugs,
      readTime: 'BagPacker Guide'
    };
  }

  function buildMiniCard(post){
    var card = document.createElement('div');
    card.className = 'bp-mini-card';
    var saved = findSavedIndex(getSavedList(), post.id) !== -1;
    var safeTitleAttr = escHtmlAttr(post.title);
    var safeUrl = escHtmlAttr(post.url);
    var safeImg = escHtmlAttr(post.image);
    var safeBadge = escHtmlAttr(post.categoryLabel);
    var safeMeta = escHtmlAttr(post.readTime || 'BagPacker Guide');
    var safeTitleHtml = escHtmlAttr(post.title);
    var safeExcerptHtml = escHtmlAttr(post.excerpt);

    card.innerHTML =
      '<button type="button" class="bp-mini-like' + (saved ? ' is-liked' : '') + '" aria-label="Save ' + safeTitleAttr + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>' +
      '</button>' +
      '<a href="' + safeUrl + '" class="bp-mini-link">' +
        '<div class="bp-mini-thumb">' +
          (safeImg ? '<img src="' + safeImg + '" alt="' + safeTitleAttr + '" loading="lazy">' : '') +
          '<span class="bp-mini-badge">' + safeBadge + '</span>' +
        '</div>' +
        '<div class="bp-mini-meta">' + safeMeta + '</div>' +
        '<div class="bp-mini-title">' + safeTitleHtml + '</div>' +
        '<div class="bp-mini-excerpt">' + safeExcerptHtml + '</div>' +
      '</a>';

    var likeBtn = card.querySelector('.bp-mini-like');
    if(likeBtn){
      likeBtn.addEventListener('click', function(ev){
        ev.preventDefault();
        ev.stopPropagation();
        var list = getSavedList();
        var i = findSavedIndex(list, post.id);
        if(i === -1){
          list.push({
            id: post.id,
            url: post.url,
            img: post.image,
            badge: post.categoryLabel || 'Travel Guide',
            author: 'BagPacker',
            readTime: post.readTime || 'BagPacker Guide',
            title: post.title,
            excerpt: post.excerpt
          });
          likeBtn.classList.add('is-liked');
          showToast('Saved to your travel list');
        } else {
          list.splice(i, 1);
          likeBtn.classList.remove('is-liked');
          showToast('Removed from saved guides');
        }
        setSavedList(list);
      });
    }
    return card;
  }

  function renderTrackPosts(trackEl, posts){
    if(!trackEl) return;
    trackEl.innerHTML = '';
    var block = trackEl.closest('.bp-more-block');
    if(!posts || posts.length === 0){
      if(block) block.style.display = 'none';
      return;
    }
    if(block) block.style.display = '';
    posts.slice(0, 4).forEach(function(p){ trackEl.appendChild(buildMiniCard(p)); });
  }

  var topTrack = document.getElementById('bpTopGuidesTrack');
  var relTrack = document.getElementById('bpRelatedPlacesTrack');

  if(typeof window.fetch === 'function' && (topTrack || relTrack)){
    var allPostsUrl = WP_SITE_URL + '/wp-json/wp/v2/posts?per_page=12&orderby=date&order=desc&_embed=wp:featuredmedia,wp:term';
    var catLookupUrl = WP_SITE_URL + '/wp-json/wp/v2/categories?slug=' + encodeURIComponent(postCat);

    fetch(allPostsUrl)
      .then(function(r){ return r.ok ? r.json() : []; })
      .then(function(rawAll){
        var listAll = Array.isArray(rawAll) ? rawAll.filter(function(p){ return !isCurrentWpPost(p); }).map(mapWpPost) : [];
        if(topTrack){
          renderTrackPosts(topTrack, listAll.slice(0, 4));
        }

        if(relTrack){
          var targetCat = String(postCat || '').toLowerCase();
          return fetch(catLookupUrl)
            .then(function(cr){ return cr.ok ? cr.json() : []; })
            .then(function(cats){
              var catId = (Array.isArray(cats) && cats[0] && cats[0].id) ? cats[0].id : null;
              if(catId){
                var catPostsUrl = WP_SITE_URL + '/wp-json/wp/v2/posts?categories=' + encodeURIComponent(catId) + '&per_page=6&orderby=date&order=desc&_embed=wp:featuredmedia,wp:term';
                return fetch(catPostsUrl)
                  .then(function(pr){ return pr.ok ? pr.json() : []; })
                  .then(function(rawCatPosts){
                    var catList = Array.isArray(rawCatPosts)
                      ? rawCatPosts.filter(function(p){ return !isCurrentWpPost(p); }).map(mapWpPost)
                      : [];
                    renderTrackPosts(relTrack, catList.slice(0, 4));
                  });
              }
              var filteredByTerm = listAll.filter(function(p){
                return p.termSlugs.indexOf(targetCat) !== -1;
              });
              renderTrackPosts(relTrack, filteredByTerm.slice(0, 4));
            })
            .catch(function(){
              var filteredByTerm = listAll.filter(function(p){
                return p.termSlugs.indexOf(targetCat) !== -1;
              });
              renderTrackPosts(relTrack, filteredByTerm.slice(0, 4));
            });
        }
      })
      .catch(function(){
        renderTrackPosts(topTrack, []);
        renderTrackPosts(relTrack, []);
      });
  }
})();
</script>`;

  if (forPreview) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(parsed.title)}</title>
<style>html,body{margin:0;padding:0;background:#ffffff;}</style>
</head>
<body>
${fragment}
</body>
</html>`;
  }

  return fragment;
}
