import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY, supabaseConfigured } from "./supabase-config.js";
const $ = (id) => document.getElementById(id);
const db = supabaseConfigured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const modules = [
  ["history","Sejarah Sekolah","◷","historyGrid"],["structure","Struktur Organisasi","♙","structureGrid"],["accreditation","Akreditasi","✓","accreditationGrid"],["programs","Program Keahlian","▦","programGrid"],["facilities","Fasilitas Sekolah","⌂","facilityGrid"],["staff","Guru & Staf","♙","staffGrid"],["news","Berita & Pengumuman","▤","newsGrid"],
  ["events","Agenda Sekolah","◷","eventsGrid"],["achievements","Prestasi Siswa","★","achievementGrid"],
  ["extracurriculars","Ekstrakurikuler & Organisasi","◎","extraGrid"],["student_affairs","Kesiswaan, OSIS & Tata Tertib","♧","studentAffairsGrid"],["gallery","Galeri","▧","galleryGrid"],
  ["downloads","Dokumen & Unduhan","⇩","downloadsList"],["internships","PKL","▣","internshipList"],
  ["careers","BKK & Karier","↗","careerList"]
];
const escapeHtml = (v="") => String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function card(item, icon) {
  const c=item.content||{}, image=item.image_url||c.image_url||"";
  const article=document.createElement("article");article.className="content-card";
  const visual=document.createElement("div");visual.className="content-image";
  if(image){const img=document.createElement("img");img.src=image;img.alt=item.title||"Dokumentasi sekolah";img.loading="lazy";visual.append(img)}
  else visual.textContent=icon||"MS";
  const body=document.createElement("div");body.className="content-body";
  const meta=document.createElement("div");meta.className="content-meta";meta.textContent=c.category||item.collection||"INFORMASI";
  const title=document.createElement("h3");title.textContent=item.title||"Informasi sekolah";
  const desc=document.createElement("p");desc.textContent=item.summary||c.body||"";
  body.append(meta,title,desc);
  const safeUrl=safeContentUrl(c.url);if(safeUrl){const a=document.createElement("a");a.href=safeUrl;if(/^https?:/.test(safeUrl)){a.target="_blank";a.rel="noopener"}a.textContent="Lihat informasi ↗";body.append(a)}
  const detail=document.createElement("button");detail.type="button";detail.textContent="Baca selengkapnya ↗";detail.addEventListener("click",()=>openDetail(item));body.append(detail);
  article.append(visual,body);return article;
}
function openDetail(item){
 const dialog=$("contentDialog"),host=$("dialogContent");if(!dialog||!host)return;
 host.replaceChildren();const c=item.content||{};
 const meta=document.createElement("div");meta.className="dialog-content-meta";meta.textContent=c.category||item.collection||"Informasi sekolah";
 const title=document.createElement("h2");title.className="dialog-content-title";title.textContent=item.title||"Informasi sekolah";
 host.append(meta,title);
 const image=item.image_url||c.image_url;if(image){const img=document.createElement("img");img.className="dialog-content-image";img.src=image;img.alt=item.title||"Dokumentasi sekolah";host.append(img)}
 const body=document.createElement("div");body.className="dialog-content-body";body.textContent=c.body||item.summary||"Informasi lengkap belum tersedia.";host.append(body);
 const safeUrl=safeContentUrl(c.url);if(safeUrl){const a=document.createElement("a");a.className="text-arrow";a.href=safeUrl;if(/^https?:/.test(safeUrl)){a.target="_blank";a.rel="noopener"}a.textContent="Buka tautan terkait ↗";host.append(a)}
 dialog.showModal();
}
function renderNewsCards(items,icon){
 const search=$("newsSearch"),category=$("newsCategory");
 if(category&&!category.dataset.ready){
  const cats=[...new Set(items.map(i=>i.content?.category||i.type).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"id"));
  cats.forEach(name=>{const option=document.createElement("option");option.value=name;option.textContent=name;category.append(option)});
  category.dataset.ready="true";
 }
 const apply=()=>{
  const q=(search?.value||"").trim().toLocaleLowerCase("id");
  const selected=category?.value||"all";
  const filtered=items.filter(item=>{
   const cat=item.content?.category||item.type||"";
   const text=[item.title,item.summary,item.content?.body,cat].join(" ").toLocaleLowerCase("id");
   return (selected==="all"||cat===selected)&&(!q||text.includes(q));
  });
  renderCards("newsGrid",filtered,icon);
 };
 if(search&&!search.dataset.bound){search.addEventListener("input",apply);search.dataset.bound="true"}
 if(category&&!category.dataset.bound){category.addEventListener("change",apply);category.dataset.bound="true"}
 apply();
}
function renderCards(target,items,icon){
 const el=$(target);if(!el)return;el.replaceChildren();
 if(!items.length){const empty=document.createElement("div");empty.className="empty-state";empty.textContent="Belum ada konten yang diterbitkan.";el.append(empty);return}
 items.forEach(i=>el.append(card(i,icon)));
}
function renderEvents(items){
 const el=$("eventsGrid");if(!el)return;el.replaceChildren();
 if(!items.length){el.innerHTML='<div class="empty-state">Belum ada agenda yang diterbitkan.</div>';return}
 items.forEach(i=>{const row=document.createElement("article");row.className="agenda-item";const date=document.createElement("div");date.className="agenda-date";date.textContent=i.event_date||i.content?.date||"Agenda";const main=document.createElement("div");const h=document.createElement("h3");h.textContent=i.title;const p=document.createElement("p");p.textContent=i.summary||i.content?.body||"";main.append(h,p);const meta=document.createElement("small");meta.textContent=i.content?.time||i.content?.location||"";row.append(date,main,meta);el.append(row)});
}
function renderCompact(target,items){
 const el=$(target);if(!el)return;el.replaceChildren();
 if(!items.length){el.textContent="Belum ada informasi yang diterbitkan.";return}
 items.forEach(i=>{const a=document.createElement("a");const url=safeContentUrl(i.content?.url);a.href=url||"#";a.textContent=i.title+(i.summary?" — "+i.summary:"");if(url&&/^https?:/.test(url)){a.target="_blank";a.rel="noopener"}el.append(a)});
}
async function loadSite(){
 if(!db)return;
 try{
  const [{data:settings},{data:items}] = await Promise.all([
   db.from("site_settings").select("*").eq("id","site").maybeSingle(),
   db.from("cms_items").select("*").eq("status","published").order("sort_order").order("created_at",{ascending:false})
  ]);
  if(settings){
   const set=(id,v)=>{if($(id)&&v)$(id).textContent=v};
   set("brandName",(settings.school_name||"SMK Moch Sroedji").toUpperCase());set("heroTitle",settings.hero_title);set("heroSubtitle",settings.hero_subtitle);set("aboutTitle",settings.about_title);set("aboutText",settings.about_text);set("schoolVision",settings.vision);set("schoolMission",settings.mission);set("schoolAddress",settings.address);set("mapAddress",settings.address);set("schoolPhone",settings.phone);set("schoolEmail",settings.email);set("schoolHours",settings.hours);set("topContact",settings.phone||"Portal Informasi Resmi Sekolah");
   if(settings.logo_url){const logo=$("brandLogo");logo.textContent="";const img=document.createElement("img");img.src=settings.logo_url;img.alt="Logo sekolah";img.style.cssText="width:100%;height:100%;object-fit:contain";logo.append(img)}
   const phone=(settings.phone||"").replace(/\D/g,"");if(phone.length>=9&&$("waLink")){$("waLink").href="https://wa.me/"+(phone.startsWith("0")?"62"+phone.slice(1):phone);$("waLink").target="_blank";$("waLink").rel="noopener"}
   if(settings.address&&$("mapLink"))$("mapLink").href="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent((settings.school_name||"SMK Moch Sroedji")+" "+settings.address);
  }
  const all=items||[];
  const announcement=all.filter(x=>x.collection==="announcements"||x.collection==="news").slice(0,4);
  if(announcement.length&&$("announcementTickerText")){$("announcementTickerText").textContent=announcement.map(x=>x.title).join("  •  ")}
  const searchItems=all;
  const searchInput=$("siteSearchInput"),searchResults=$("searchResults");
  const runSearch=()=>{const q=(searchInput?.value||"").trim().toLowerCase();if(!q){searchResults?.classList.add("hidden");return}const matches=searchItems.filter(x=>(x.title+" "+(x.summary||"")+" "+(x.content?.body||"")+" "+(x.content?.category||"")+" "+x.collection).toLowerCase().includes(q)).slice(0,8);if(!searchResults)return;searchResults.replaceChildren();if(!matches.length){const empty=document.createElement("div");empty.className="empty-state";empty.textContent="Tidak ada informasi yang cocok. Coba kata kunci lain.";searchResults.append(empty)}else matches.forEach(item=>{const b=document.createElement("button");b.type="button";b.className="search-result";const title=document.createElement("b");title.textContent=item.title;const sub=document.createElement("small");sub.textContent=item.collection+" · "+(item.summary||"Informasi sekolah").slice(0,120);b.append(title,sub);b.addEventListener("click",()=>{openDetail(item);searchResults.classList.add("hidden")});searchResults.append(b)});searchResults.classList.remove("hidden")};
  searchInput?.addEventListener("input",runSearch);$("siteSearchForm")?.addEventListener("submit",e=>{e.preventDefault();runSearch()});
  document.addEventListener("click",e=>{if(!e.target.closest(".portal-tools-inner"))searchResults?.classList.add("hidden")});
  const isHomePage=location.pathname.endsWith("/")||location.pathname.endsWith("/index.html");
  const featured=settings?.home_featured||{};
  modules.forEach(([key,label,icon,target])=>{
   let data=all.filter(x=>key==="news"?(x.collection==="news"||x.collection==="announcements"):x.collection===key);
   if(isHomePage&&["programs","news","events"].includes(key)){
    const ids=featured[key]||[];
    if(ids.length){const byId=new Map(data.map(item=>[item.id,item]));data=ids.map(id=>byId.get(id)).filter(Boolean);}
    const limits={programs:3,news:4,events:3};data=data.slice(0,limits[key]);
   }
   if(key==="events")renderEvents(data);
   else if(key==="downloads")renderCompact(target,data);
   else if(key==="internships")renderCompact(target,data);
   else if(key==="careers")renderCompact(target,data);
   else if(key==="gallery"){
    const el=$(target);if(!el)return;el.replaceChildren();
    const photos=data.filter(x=>x.image_url||x.content?.image_url);
    if(!photos.length){el.innerHTML='<div class="empty-state">Belum ada foto yang diterbitkan.</div>';return}
    photos.forEach(i=>{const tile=document.createElement("button");tile.type="button";tile.className="gallery-item";tile.setAttribute("aria-label","Lihat foto: "+i.title);const img=document.createElement("img");img.src=i.image_url||i.content.image_url;img.alt=i.title;img.loading="lazy";const label=document.createElement("span");label.textContent=i.title;tile.append(img,label);tile.addEventListener("click",()=>openDetail(i));el.append(tile)});
   }else if(key==="news"){
    renderNewsCards(data.sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0)),icon);
   }else renderCards(target,data,icon);
  });
 }catch(e){console.warn("Portal sekolah belum dapat memuat seluruh konten:",e)}
}
$("closeContentDialog")?.addEventListener("click",()=>$("contentDialog")?.close());
$("contentDialog")?.addEventListener("click",e=>{if(e.target===$("contentDialog"))$("contentDialog").close()});
$("menuToggle")?.addEventListener("click",()=>{const nav=$("mainNav");const open=nav.classList.toggle("open");$("menuToggle").setAttribute("aria-expanded",String(open));$("menuToggle").textContent=open?"×":"☰"});
$("mainNav")?.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{$("mainNav").classList.remove("open");$("menuToggle")?.setAttribute("aria-expanded","false")}));
if($("year"))$("year").textContent=new Date().getFullYear();
$("publicForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const feedback=$("formFeedback"),button=e.submitter;button.disabled=true;button.textContent="Mengirim…";
 try{
  if(!db)throw new Error("Layanan database belum dikonfigurasi.");
  const payload={submission_type:$("formType").value,name:$("formName").value.trim(),contact:$("formContact").value.trim(),subject:$("formSubject").value.trim(),message:$("formMessage").value.trim()};
  const {error}=await db.from("school_submissions").insert(payload);if(error)throw error;
  feedback.textContent="Pesan berhasil dikirim. Terima kasih telah menghubungi sekolah.";e.target.reset();
 }catch(err){feedback.textContent="Pesan belum terkirim: "+(err.message||"Periksa koneksi dan coba kembali.");}
 finally{button.disabled=false;button.textContent="Kirim ke sekolah ↗"}
});
if(db){loadSite();db.from("site_visits").insert({path:location.pathname+location.hash}).then(()=>{}).catch(()=>{})}

const currentPage=location.pathname.split("/").pop()||"index.html";
document.querySelectorAll("#mainNav a").forEach(link=>{
 const target=new URL(link.href,location.href).pathname.split("/").pop();
 if(target===currentPage){link.setAttribute("aria-current","page");}
});


// UX tahap lanjutan: navigasi dalam halaman, jalur eksplorasi, dan galeri aksesibel.
const pageJourneys = {
 "profil.html":[["Akademik","akademik.html","Kenali program keahlian dan fasilitas."],["Kesiswaan","kesiswaan.html","Lihat kegiatan dan pengembangan siswa."],["Kontak","kontak.html","Temukan alamat dan kanal komunikasi."]],
 "akademik.html":[["Profil Sekolah","profil.html","Kenali identitas dan arah pendidikan."],["Berita","berita.html","Ikuti kabar kegiatan pembelajaran."],["Industri & Karier","industri.html","Pelajari hubungan pembelajaran dengan dunia kerja."]],
 "kesiswaan.html":[["Akademik","akademik.html","Lihat program dan lingkungan belajar."],["Galeri","galeri.html","Jelajahi dokumentasi kegiatan sekolah."],["Berita","berita.html","Ikuti kabar dan cerita terbaru sekolah."]],
 "industri.html":[["Akademik","akademik.html","Kenali kompetensi pembelajaran."],["Berita","berita.html","Ikuti kabar dunia kerja dan kegiatan sekolah."],["Kontak","kontak.html","Hubungi pihak sekolah."]],
 "informasi.html":[["Berita","berita.html","Baca kabar dan pengumuman sekolah."],["Galeri","galeri.html","Lihat dokumentasi kegiatan."],["Layanan","layanan.html","Akses layanan informasi sekolah."]],
 "layanan.html":[["Kontak","kontak.html","Lihat kanal komunikasi resmi."],["Berita","berita.html","Baca berita dan pengumuman sekolah."],["Profil","profil.html","Kenali sekolah lebih dekat."]],
 "galeri.html":[["Kesiswaan","kesiswaan.html","Lihat kegiatan dan pengembangan siswa."],["Berita","berita.html","Baca cerita di balik kegiatan sekolah."],["Akademik","akademik.html","Kenali program pembelajaran."]],
 "kontak.html":[["Profil","profil.html","Kenali identitas sekolah."],["Layanan","layanan.html","Kirim pertanyaan atau aspirasi."],["Berita","berita.html","Ikuti kabar resmi sekolah."]]
};
const slugify = value => (value||"bagian").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const headingWrap = document.querySelector(".page-heading .wrap");
if (headingWrap) {
 const sections = [...document.querySelectorAll("main section")].filter(section=>section.querySelector("h2"));
 const localNav = document.createElement("nav");
 localNav.className = "page-local-nav";
 localNav.setAttribute("aria-label","Navigasi bagian halaman");
 const label = document.createElement("span");
 label.textContent = "JELAJAHI HALAMAN";
 localNav.append(label);
 const links = document.createElement("div");
 links.className = "page-local-links";
 sections.forEach((section,index)=>{
   const heading=section.querySelector("h2");
   if(!section.id) section.id=slugify(heading.textContent)+"-"+(index+1);
   const a=document.createElement("a");a.href="#"+section.id;a.textContent=heading.textContent;links.append(a);
 });
 localNav.append(links);
 if(sections.length) headingWrap.append(localNav);
 const journeys=pageJourneys[currentPage]||[];
 if(journeys.length){
   const section=document.createElement("section");section.className="section page-journeys";
   const wrap=document.createElement("div");wrap.className="wrap";
   const heading=document.createElement("div");heading.className="section-heading";
   const title=document.createElement("div");title.innerHTML='<span class="kicker">LANJUTKAN EKSPLORASI</span><h2>Jelajahi Bagian Lain</h2>';
   const intro=document.createElement("p");intro.textContent="Temukan informasi lain melalui halaman terkait di portal sekolah.";
   heading.append(title,intro);
   const grid=document.createElement("div");grid.className="journey-grid";
   journeys.forEach(([name,url,description])=>{
     const a=document.createElement("a");a.className="journey-card";a.href=url;
     const strong=document.createElement("b");strong.textContent=name;
     const p=document.createElement("span");p.textContent=description;
     const arrow=document.createElement("i");arrow.textContent="↗";
     a.append(strong,p,arrow);grid.append(a);
   });
   wrap.append(heading,grid);section.append(wrap);document.querySelector("main")?.append(section);
 }
}


// Aksesibilitas dan kenyamanan navigasi lintas halaman.
const mainNav = document.getElementById("mainNav");
if (mainNav) mainNav.setAttribute("aria-label", "Navigasi utama");

const skipLink = document.createElement("a");
skipLink.className = "skip-link";
skipLink.href = "#main-content";
skipLink.textContent = "Lewati ke konten utama";
document.body.prepend(skipLink);
const mainContent = document.querySelector("main");
if (mainContent) {
  mainContent.id = "main-content";
  mainContent.setAttribute("tabindex", "-1");
}

const readingProgress = document.createElement("div");
readingProgress.className = "reading-progress";
readingProgress.setAttribute("aria-hidden", "true");
const readingProgressBar = document.createElement("span");
readingProgress.append(readingProgressBar);
document.body.append(readingProgress);

const backToTop = document.createElement("button");
backToTop.className = "back-to-top";
backToTop.type = "button";
backToTop.textContent = "↑";
backToTop.setAttribute("aria-label", "Kembali ke bagian atas");
backToTop.hidden = true;
backToTop.addEventListener("click", () => window.scrollTo({top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"}));
document.body.append(backToTop);

let scrollTicking = false;
const updateScrollUI = () => {
  if (scrollTicking) return;
  scrollTicking = true;
  window.requestAnimationFrame(() => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? Math.min(100, Math.max(0, window.scrollY / scrollable * 100)) : 0;
    readingProgressBar.style.width = progress + "%";
    backToTop.hidden = window.scrollY < 520;
    scrollTicking = false;
  });
};
window.addEventListener("scroll", updateScrollUI, {passive: true});
window.addEventListener("resize", updateScrollUI);
updateScrollUI();

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && mainNav?.classList.contains("open")) {
    mainNav.classList.remove("open");
    document.getElementById("menuToggle")?.setAttribute("aria-expanded", "false");
    const toggle = document.getElementById("menuToggle");
    if (toggle) { toggle.textContent = "☰"; toggle.focus(); }
  }
});
